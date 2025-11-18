import { AIModel } from '@agentic-ai-cms/types';

export const AVAILABLE_MODELS: Record<string, AIModel[]> = {
  bedrock: [
    {
      id: 'global.anthropic.claude-haiku-4-5-20251001-v1:0',
      region: 'us-east-1',
      name: 'Claude Haiku 4.5',
      provider: 'bedrock',
      description: '高性能で高速なレスポンスが特徴の言語モデル',
      maxTokens: 8192,
    },
    {
      id: 'global.anthropic.claude-sonnet-4-5-20250929-v1:0',
      region: 'us-east-1',
      name: 'Claude Sonnet 4.5',
      provider: 'bedrock',
      description: 'より高性能なレスポンスが特徴の言語モデル',
      maxTokens: 8192,
    },
    {
      id: 'us.anthropic.claude-sonnet-4-20250514-v1:0',
      region: 'us-east-1',
      name: 'Claude Sonnet 4',
      provider: 'bedrock',
      description: 'より高性能なレスポンスが特徴の言語モデル',
      maxTokens: 8192,
    },
  ],
};
