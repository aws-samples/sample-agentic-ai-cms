import { AssetMetadata, AssetProcessingResult } from './media';

export interface AssetGroup {
  id: string;
  title: string;
  description?: string;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Asset {
  id: string;
  assetGroupId: string;
  type: 'image' | 'video' | 'audio' | 'document' | 'source';
  name: string;
  mimeType?: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  s3Key: string;
  content?: string;
  metadata?: Record<string, AssetMetadata>;
  error?: string;
  processingResult?: AssetProcessingResult;
  createdAt: string;
  updatedAt: string;
}

// Configuration Types
export interface AIContentSettings {
  styles?: StyleSetting[];
  prompts?: PromptSetting[];
  defaultStyles?: StyleSetting[];
  defaultPrompts?: PromptSetting[];
}

export interface StyleSetting {
  id: string;
  name: string;
  language?: Language;
  description?: string;

  systemPrompt: string;
  isDefault?: boolean;
  enabled?: boolean;

  createdAt: string;
  updatedAt: string;
}

export type Language = 'ja' | 'en';

export interface PromptSetting {
  id: string;
  name: string;
  description?: string;

  category: PromptCategory;
  promptText: string;
  modelId?: string;
  styleId?: string;
  useAgent?: boolean;

  isDefault?: boolean;
  enabled?: boolean;
  order: number;

  createdAt: string;
  updatedAt: string;
}

export type PromptCategory =
  | 'editor'
  | 'toolbar'
  | 'workflow'
  | 'media'
  | 'custom';
