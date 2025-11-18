import {
  BedrockAgentCoreClient,
  InvokeAgentRuntimeCommand,
  InvokeAgentRuntimeCommandInput,
} from '@aws-sdk/client-bedrock-agentcore';
import { fromCognitoIdentityPool } from '@aws-sdk/credential-providers';
import { fetchAuthSession } from 'aws-amplify/auth';
import { useSettings } from '../hooks/useSettings';
import { initializeAuth, waitForAuthInitialization } from '../auth/authHelpers';
import type {
  AgentCoreRuntimeRequest,
  AgentCoreRequest,
  StrandsContentBlock,
  StrandsStreamEvent,
} from '@agentic-ai-cms/types';

export class AgentCoreClient {
  private client: BedrockAgentCoreClient | null = null;

  private async initializeClient(): Promise<BedrockAgentCoreClient> {
    if (this.client) {
      return this.client;
    }

    await initializeAuth();
    await waitForAuthInitialization();

    const session = await fetchAuthSession();
    const token = session.tokens?.idToken?.toString();

    if (!token) {
      throw new Error('認証が必要です。ログインしてください。');
    }

    const { settings } = useSettings.getState();
    const cognitoSettings = settings.cognitoSettings;

    if (
      !cognitoSettings?.region ||
      !cognitoSettings?.userPoolId ||
      !cognitoSettings?.identityPoolId
    ) {
      throw new Error(
        'Cognito設定が不完全です。管理者設定を確認してください。'
      );
    }

    const providerName = `cognito-idp.${cognitoSettings.region}.amazonaws.com/${cognitoSettings.userPoolId}`;

    this.client = new BedrockAgentCoreClient({
      region:
        this.getRegionFromArn(settings.agentCoreRuntimeArn) ||
        cognitoSettings.region,
      credentials: fromCognitoIdentityPool({
        identityPoolId: cognitoSettings.identityPoolId,
        logins: {
          [providerName]: token,
        },
      }),
    });

    return this.client;
  }

  private getRegionFromArn(arn?: string): string | null {
    if (!arn) return null;
    const parts = arn.split(':');
    return parts.length >= 4 ? parts[3] : null;
  }

  private async convertFilesToStrandsContentBlocks(
    files: File[]
  ): Promise<StrandsContentBlock[]> {
    const blocks: StrandsContentBlock[] = [];

    for (const file of files) {
      const bytes = await this.fileToBase64(file);

      if (file.type.startsWith('image/')) {
        blocks.push({
          image: {
            format: this.getImageFormat(file.type),
            source: { bytes },
          },
        });
      } else if (file.type === 'application/pdf') {
        blocks.push({
          document: {
            format: 'pdf',
            name: file.name,
            source: { bytes },
          },
        });
      }
    }

    return blocks;
  }

  private async fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(',')[1]);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  private getImageFormat(mimeType: string): 'png' | 'jpeg' | 'gif' | 'webp' {
    switch (mimeType) {
      case 'image/png':
        return 'png';
      case 'image/jpeg':
        return 'jpeg';
      case 'image/gif':
        return 'gif';
      case 'image/webp':
        return 'webp';
      default:
        return 'jpeg';
    }
  }

  async *invoke(
    req: AgentCoreRuntimeRequest
  ): AsyncGenerator<StrandsStreamEvent, void, unknown> {
    const client = await this.initializeClient();
    const { settings } = useSettings.getState();

    const strandsMessages = req.previousMessages;

    const promptMessages = req.prompt;

    if (req.files && req.files.length > 0) {
      const fileContentBlocks = await this.convertFilesToStrandsContentBlocks(
        req.files
      );
      // Add files to the last message's content
      if (promptMessages.length > 0) {
        const lastMessage = promptMessages[promptMessages.length - 1];
        lastMessage.content.push(...fileContentBlocks);
      }
    }

    const agentCoreRequest: AgentCoreRequest = {
      messages: strandsMessages || [],
      system_prompt: req.system_prompt || '',
      prompt: promptMessages.flatMap(msg => msg.content),
      model: {
        type: 'bedrock',
        modelId:
          req.model.modelId || 'us.anthropic.claude-3-5-sonnet-20241022-v2:0',
        region:
          req.model.region || settings.cognitoSettings?.region || 'us-east-1',
      },
      ...(req.userId && { user_id: req.userId }),
      ...(req.mcpServers && { mcp_servers: req.mcpServers }),
      ...(req.agentId && { agent_id: req.agentId }),
      ...(req.sessionId && { session_id: req.sessionId }),
      ...(req.codeExecutionEnabled !== undefined && {
        code_execution_enabled: req.codeExecutionEnabled,
      }),
    };

    const commandInput: InvokeAgentRuntimeCommandInput = {
      agentRuntimeArn: req.agentRuntimeArn || settings.agentCoreRuntimeArn,
      ...(req.sessionId ? { runtimeSessionId: req.sessionId } : {}),
      qualifier: req.qualifier || 'DEFAULT',
      payload: JSON.stringify(agentCoreRequest),
    };

    const command = new InvokeAgentRuntimeCommand(commandInput);
    const response = await client.send(command);

    const responseWithStream = response as unknown as {
      response?: ReadableStream<Uint8Array> | AsyncIterable<Uint8Array>;
    };

    if (responseWithStream.response) {
      const stream = responseWithStream.response;
      let buffer = '';

      if (Symbol.asyncIterator in stream) {
        for await (const chunk of stream as AsyncIterable<Uint8Array>) {
          const chunkText = new TextDecoder('utf-8').decode(chunk);
          buffer += chunkText;

          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.trim()) {
              let processedText = line;
              if (line.startsWith('data: ')) {
                processedText = line.substring(6);
              }

              if (processedText.trim()) {
                try {
                  const parsedEvent = JSON.parse(processedText);
                  const streamEvent = parsedEvent.event as StrandsStreamEvent;
                  yield streamEvent;
                } catch (e) {
                  console.warn('Failed to parse stream event:', processedText);
                }
              }
            }
          }
        }

        if (buffer.trim()) {
          let processedText = buffer;
          if (buffer.startsWith('data: ')) {
            processedText = buffer.substring(6);
          }

          if (processedText.trim()) {
            try {
              const parsedEvent = JSON.parse(processedText);
              const streamEvent = parsedEvent.event as StrandsStreamEvent;
              yield streamEvent;
            } catch (e) {
              console.warn(
                'Failed to parse final stream event:',
                processedText
              );
            }
          }
        }
      }
    }
  }
}

export const agentCoreClient = new AgentCoreClient();
