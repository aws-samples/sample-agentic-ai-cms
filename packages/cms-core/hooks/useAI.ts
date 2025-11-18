/**
 * AI機能を統合したカスタムフック
 */

import { create } from 'zustand';
import { useSettings } from './useSettings';
import { agentCoreClient } from '../api/agentCoreClient';
import type {
  AIRequest,
  AIResponse,
  StyleSetting,
  ProcessingJob,
  AgentCoreRuntimeRequest,
  Asset,
} from '@agentic-ai-cms/types';
import {
  generateArticleMessages,
  ARTICLE_GENERATION_PRESETS,
} from '../prompts/contentPrompts';
import { useAIContentSettings } from './useAIContentSettings';

// AIストアの状態の型定義
interface AIState {
  isLoading: boolean;
  error: string | null;
  selectedModel: string;
  selectedStyle: string | null;
  currentStyle: StyleSetting | null;
  temperature: number;
  maxTokens: number;
  // 処理中ジョブ管理
  processingJobs: ProcessingJob[];
  addProcessingJob: (job: ProcessingJob) => void;
  updateProcessingJob: (jobId: string, updates: Partial<ProcessingJob>) => void;
  removeProcessingJob: (jobId: string) => void;
  getProcessingJobsByAssetGroup: (assetGroupId?: string) => ProcessingJob[];
  updateSettings: () => void;
  setSelectedModel: (modelId: string) => void;
  setSelectedStyle: (styleId: string | null) => void;
  validateCredentials: () => Promise<boolean>;
  callAI: (request: AIRequest) => Promise<AIResponse>;
  callAgent: (request: AIRequest) => Promise<AIResponse>;
  generateArticle: (
    assets: Asset[],
    preset: string,
    customInstructions?: string
  ) => Promise<string>;
  getArticlePresets: () => typeof ARTICLE_GENERATION_PRESETS;
}

// ローカル設定の型
interface LocalAISettings {
  selectedModel: string;
  selectedStyle: string | null;
}

// デフォルト設定を取得
const getDefaultLocalAISettings = (): LocalAISettings => ({
  selectedModel: 'global.anthropic.claude-haiku-4-5-20251001-v1:0',
  selectedStyle: null,
});

// <output>タグを除去する共通関数
const cleanOutputTags = (text: string): string => {
  return text.replace(/<output>/g, '').replace(/<\/output>/g, '');
};

/**
 * AI機能の主要フック - すべてのAI機能を提供する中央フック
 */
export const useAI = create<AIState>((set, get) => {
  // 初期化時に設定を読み込む
  useSettings
    .getState()
    .loadSettings()
    .catch((error) => {
      console.error('Agentic AI CMS: 初期設定の読み込みに失敗', error);
    });

  // デフォルト設定を使用
  const localSettings = getDefaultLocalAISettings();

  return {
    isLoading: false,
    error: null,
    selectedModel: localSettings.selectedModel,
    selectedStyle: localSettings.selectedStyle,
    currentStyle: null,
    temperature: 0.7,
    maxTokens: 8192,
    // 処理中ジョブ管理
    processingJobs: [],
    addProcessingJob: (job: ProcessingJob) => {
      set((state) => ({
        processingJobs: [...state.processingJobs, job],
      }));
    },
    updateProcessingJob: (jobId: string, updates: Partial<ProcessingJob>) => {
      set((state) => ({
        processingJobs: state.processingJobs.map((job) =>
          job.id === jobId ? { ...job, ...updates } : job
        ),
      }));
    },
    removeProcessingJob: (jobId: string) => {
      set((state) => ({
        processingJobs: state.processingJobs.filter((job) => job.id !== jobId),
      }));
    },
    getProcessingJobsByAssetGroup: (assetGroupId?: string) => {
      const state = get();
      return state.processingJobs.filter((job) =>
        assetGroupId ? job.assetGroupId === assetGroupId : !job.assetGroupId
      );
    },

    // モデル選択の更新
    setSelectedModel: (modelId: string) => {
      console.log('setSelectedModel called with:', modelId);
      set({ selectedModel: modelId });
    },

    // スタイル選択の更新
    setSelectedStyle: (styleId: string | null) => {
      console.log('setSelectedStyle called with:', styleId);
      const { aiContentSettings } = useAIContentSettings.getState();
      console.log('Current AI Content Settings:', aiContentSettings);

      const style = styleId
        ? [
            ...(aiContentSettings.defaultStyles || []),
            ...(aiContentSettings.styles || []),
          ].find((s) => s.id === styleId)
        : null;

      console.log('Found style:', style);
      set({ selectedStyle: styleId, currentStyle: style });
    },

    // 設定更新関数
    updateSettings: () => {
      const currentSettings = useSettings.getState().settings;
      if (currentSettings?.apiKey) {
        set({});
      }
    },

    validateCredentials: async () => {
      try {
        set({ isLoading: true, error: null });

        const { settings } = useSettings.getState();
        const region = settings.cognitoSettings?.region || 'us-east-1';

        // Agent直接呼び出しでテスト用のリクエストを送信
        const testRequest: AgentCoreRuntimeRequest = {
          agentRuntimeArn: settings.agentCoreRuntimeArn || '',
          prompt: [
            {
              role: 'user',
              content: [{ text: 'Hello' }],
            },
          ],
          model: {
            type: 'bedrock',
            modelId: get().selectedModel,
            region,
          },
        };

        for await (const event of agentCoreClient.invoke(testRequest)) {
          if (event.contentBlockDelta) break;
        }
        return true;
      } catch (error) {
        set({
          error:
            error instanceof Error
              ? error.message
              : '予期せぬエラーが発生しました。',
        });
        return false;
      } finally {
        set({ isLoading: false });
      }
    },

    callAI: async (request: AIRequest) => {
      try {
        set({ isLoading: true, error: null });
        const modelId = request.modelId || get().selectedModel;
        const { settings } = useSettings.getState();
        const region = settings.cognitoSettings?.region || 'us-east-1';

        console.log('Agentic AI CMS: AIリクエスト', { modelId });

        // systemメッセージとその他のメッセージを分離
        const systemMessages = request.messages.filter(
          (m) => m.role === 'system'
        );
        const nonSystemMessages = request.messages.filter(
          (m) => m.role !== 'system'
        );

        const lastMessage = nonSystemMessages[nonSystemMessages.length - 1];

        // systemメッセージからsystem_promptを作成
        const systemPrompt =
          systemMessages.length > 0
            ? systemMessages
                .map((m) =>
                  typeof m.content === 'string'
                    ? m.content
                    : JSON.stringify(m.content)
                )
                .join('\n\n')
            : '';

        const agentRequest: AgentCoreRuntimeRequest = {
          agentRuntimeArn: settings.agentCoreRuntimeArn || '',
          prompt: [
            {
              role: lastMessage.role as 'user' | 'assistant',
              content: lastMessage.content,
            },
          ],
          system_prompt: systemPrompt,
          model: {
            type: 'bedrock',
            modelId,
            region,
          },
          previousMessages: nonSystemMessages.slice(0, -1).map((m) => ({
            role: m.role as 'user' | 'assistant',
            content: m.content,
          })),
        };

        let fullText = '';
        for await (const event of agentCoreClient.invoke(agentRequest)) {
          if (event.contentBlockDelta?.delta?.text) {
            const deltaText = event.contentBlockDelta.delta.text;
            fullText += deltaText;
          }
        }
        return { text: fullText };
      } catch (error) {
        console.error('Agentic AI CMS: AI呼び出しエラー', error);
        set({
          error:
            error instanceof Error
              ? error.message
              : '予期せぬエラーが発生しました。',
        });
        throw error;
      } finally {
        set({ isLoading: false });
      }
    },

    // AI Agentの呼び出し
    callAgent: async (request: AIRequest) => {
      try {
        set({ isLoading: true, error: null });
        const modelId = request.modelId || get().selectedModel;
        const { settings } = useSettings.getState();
        const region = settings.cognitoSettings?.region || 'us-east-1';

        console.log('Agentic AI CMS: AI Agentリクエスト', {
          modelId,
          temperature: request.temperature || get().temperature,
          maxTokens: request.maxTokens || get().maxTokens,
          messageCount: request.messages.length,
        });

        // systemメッセージとその他のメッセージを分離
        const systemMessages = request.messages.filter(
          (m) => m.role === 'system'
        );
        const nonSystemMessages = request.messages.filter(
          (m) => m.role !== 'system'
        );

        const lastMessage = nonSystemMessages[nonSystemMessages.length - 1];

        // systemメッセージからsystem_promptを作成
        const systemPrompt =
          systemMessages.length > 0
            ? systemMessages
                .map((m) =>
                  typeof m.content === 'string'
                    ? m.content
                    : JSON.stringify(m.content)
                )
                .join('\n\n')
            : '';

        const agentRequest: AgentCoreRuntimeRequest = {
          agentRuntimeArn: settings.agentCoreRuntimeArn || '',
          prompt: [
            {
              role: lastMessage.role as 'user' | 'assistant',
              content: lastMessage.content
            },
          ],
          system_prompt: systemPrompt,
          model: {
            type: 'bedrock',
            modelId,
            region,
          },
          previousMessages: nonSystemMessages.slice(0, -1).map((m) => ({
            role: m.role as 'user' | 'assistant',
            content: m.content
          })),
          mcpServers: ['tavily-search'],
        };

        let fullText = '';
        for await (const event of agentCoreClient.invoke(agentRequest)) {
          if (event.contentBlockDelta?.delta?.text) {
            fullText += event.contentBlockDelta.delta.text;
          }
        }

        console.log('Agentic AI CMS: Agent実行完了', {
          modelId,
          hasError: false,
          fullText,
        });

        return { text: fullText };
      } catch (error) {
        console.error('Agentic AI CMS: AI Agent呼び出しエラー', {
          error,
          message: error instanceof Error ? error.message : '不明なエラー',
          timestamp: new Date().toISOString(),
        });
        set({
          error:
            error instanceof Error
              ? error.message
              : '予期せぬエラーが発生しました。',
        });
        throw error;
      } finally {
        set({ isLoading: false });
      }
    },

    // 記事生成
    generateArticle: async (
      assets: Asset[],
      preset: string,
      customInstructions?: string
    ): Promise<string> => {
      try {
        set({ isLoading: true, error: null });

        // 引数の検証
        if (!assets || !Array.isArray(assets)) {
          console.error('Agentic AI CMS: assets is not an array:', assets);
          throw new Error('assets must be an array');
        }

        const { settings } = useSettings.getState();
        const region = settings.cognitoSettings?.region || 'us-east-1';

        console.log('Agentic AI CMS: 記事生成開始', {
          assetsCount: assets.length,
          preset,
          customInstructions,
        });

        // 記事生成プロンプトを生成
        const messages = generateArticleMessages(
          assets as Array<
            Asset & {
              selectedImages?: Array<{
                base64Data?: string;
                time?: number;
                caption?: string;
              }>;
            }
          >,
          preset,
          customInstructions,
          get().currentStyle
        );

        console.log('Agentic AI CMS: 記事生成プロンプト', {
          messagesCount: messages.length,
        });

        // systemメッセージとその他のメッセージを分離
        const systemMessages = messages.filter((m) => m.role === 'system');
        const nonSystemMessages = messages.filter((m) => m.role !== 'system');

        const lastMessage = nonSystemMessages[nonSystemMessages.length - 1];

        // systemメッセージからsystem_promptを作成
        const systemPrompt =
          systemMessages.length > 0
            ? systemMessages
                .map((m) =>
                  typeof m.content === 'string'
                    ? m.content
                    : JSON.stringify(m.content)
                )
                .join('\n\n')
            : '';

        const agentRequest: AgentCoreRuntimeRequest = {
          agentRuntimeArn: settings.agentCoreRuntimeArn || '',
          prompt: [
            {
              role: lastMessage.role as 'user' | 'assistant',
              content: lastMessage.content,
            },
          ],
          system_prompt: systemPrompt,
          model: {
            type: 'bedrock',
            modelId: get().selectedModel,
            region,
          },
          previousMessages: nonSystemMessages.slice(0, -1).map((m) => ({
            role: m.role as 'user' | 'assistant',
            content: m.content
          })),
        };

        let fullText = '';
        for await (const event of agentCoreClient.invoke(agentRequest)) {
          if (event.contentBlockDelta?.delta?.text) {
            fullText += event.contentBlockDelta.delta.text;
          }
        }

        console.log('Agentic AI CMS: 記事生成完了', {
          resultLength: fullText.length,
          resultPreview: fullText.substring(0, 200) + '...',
        });

        // <output>タグを除去して結果を返す
        return cleanOutputTags(fullText);
      } catch (error) {
        console.error('Error generating article:', error);
        set({
          error:
            error instanceof Error
              ? error.message
              : '記事生成中にエラーが発生しました。',
        });
        return '';
      } finally {
        set({ isLoading: false });
      }
    },

    // 記事生成プレセットの取得
    getArticlePresets: () => {
      return ARTICLE_GENERATION_PRESETS;
    },
  };
});

// 設定変更を監視するエフェクト
useSettings.subscribe((state) => {
  if (state.settings?.apiKey) {
    useAI.getState().updateSettings();
  }
});

export default useAI;
