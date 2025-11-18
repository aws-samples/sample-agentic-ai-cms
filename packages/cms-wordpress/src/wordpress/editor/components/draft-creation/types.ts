import { AssetGroup, Asset } from '@agentic-ai-cms/types';

export type ViewMode = 'list' | 'detail' | 'create' | 'artifact-detail';

export interface AssetGroupListViewProps {
  assetGroups: AssetGroup[];
  loading: boolean;
  onSelectAssetGroup: (assetGroup: AssetGroup) => void;
  onCreateNew: () => void;
  onDeleteAssetGroup?: (assetGroupId: string) => void;
}

export interface AssetGroupDetailViewProps {
  assetGroup: AssetGroup;
  artifacts: Asset[];
  loading: boolean;
  onBack: () => void;
  onSelectArtifact: (artifact: Asset) => void;
  onReload: () => void;
  onDeleteAssetGroup?: (assetGroupId: string) => void;
}

export interface AssetGroupCreateViewProps {
  loading: boolean;
  onBack: () => void;
  onSubmit: (title: string, description: string) => void;
}

export interface ArtifactDetailViewProps {
  artifact: Asset;
  onBack: () => void;
}

export interface AssetUploadSectionProps {
  assetGroupId: string;
}

export interface AssetListSectionProps {
  artifacts: Asset[];
  onSelectArtifact: (artifact: Asset) => void;
  onDeleteAsset: (assetId: string) => void;
  onRetryAnalysis: (assetId: string) => void;
}

export interface ArticleGenerationSectionProps {
  artifacts: Asset[];
  onArticleGenerated: (article: string) => void;
}

export interface TitleEditSectionProps {
  title: string;
  isEditing: boolean;
  onStartEdit: () => void;
  onSave: (newTitle: string) => void;
  onCancel: () => void;
}
