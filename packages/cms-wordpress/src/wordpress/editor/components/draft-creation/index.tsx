import React, { useState, useCallback, useEffect } from 'react';
import { useAssetGroup } from '@agentic-ai-cms/cms-core/hooks/useAssetGroup';
import { useAsset } from '@agentic-ai-cms/cms-core/hooks/useAsset';
import { AssetGroup, Asset } from '@agentic-ai-cms/types';
import AssetGroupListView from './views/AssetGroupListView';
import AssetGroupCreateView from './views/AssetGroupCreateView';
import AssetGroupDetailView from './views/AssetGroupDetailView';
import ArtifactDetailView from './views/ArtifactDetailView';
import { ViewMode } from './types';

const DraftCreationModal = () => {
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedAssetGroup, setSelectedAssetGroup] =
    useState<AssetGroup | null>(null);
  const [selectedArtifact, setSelectedArtifact] = useState<Asset | null>(null);

  // Zustandストアから必要な状態とアクションを取得
  const assetGroups = useAssetGroup((state) => state.assetGroups);
  const assetGroupLoading = useAssetGroup((state) => state.loading);
  const createAssetGroup = useAssetGroup((state) => state.createAssetGroup);
  const deleteAssetGroup = useAssetGroup((state) => state.deleteAssetGroup);
  const loadAssetGroups = useAssetGroup((state) => state.loadAssetGroups);

  const assets = useAsset((state: any) => state.assets);
  const artifactLoading = useAsset((state: any) => state.isLoading);
  const loadAssets = useAsset((state: any) => state.loadAssets);

  // アセットグループ一覧の取得
  useEffect(() => {
    const loadAssetGroupsData = async () => {
      try {
        await loadAssetGroups();
      } catch (error) {
        console.error('Error fetching asset groups:', error);
      }
    };
    loadAssetGroupsData();
  }, [loadAssetGroups]);

  // 選択されたアセットグループのアセットを取得
  useEffect(() => {
    if (selectedAssetGroup?.id) {
      console.log(
        'DraftCreationModal - Fetching assets for group:',
        selectedAssetGroup.id
      );
      loadAssets(selectedAssetGroup.id);
    }
  }, [selectedAssetGroup?.id, loadAssets]);

  const handleSelectAssetGroup = useCallback((assetGroup: AssetGroup) => {
    setSelectedAssetGroup(assetGroup);
    setViewMode('detail');
  }, []);

  const handleCreateAssetGroup = useCallback(
    async (title: string, description: string) => {
      try {
        const newAssetGroup = await createAssetGroup(title, description);
        if (newAssetGroup) {
          setSelectedAssetGroup(newAssetGroup);
          setViewMode('detail');
        }
      } catch (error) {
        console.error('Error creating asset group:', error);
      }
    },
    [createAssetGroup]
  );

  const handleDeleteAssetGroup = useCallback(
    async (assetGroupId: string) => {
      try {
        await deleteAssetGroup(assetGroupId);
        // 削除が成功したらリストビューに戻る
        if (selectedAssetGroup?.id === assetGroupId) {
          setSelectedAssetGroup(null);
          setViewMode('list');
        }
        // アセットグループ一覧を再取得
        await loadAssetGroups();
      } catch (error) {
        console.error('Error deleting asset group:', error);
      }
    },
    [deleteAssetGroup, selectedAssetGroup?.id, loadAssetGroups]
  );

  const handleSelectAsset = useCallback((asset: Asset) => {
    setSelectedArtifact(asset);
    setViewMode('artifact-detail');
  }, []);

  const handleBackToList = useCallback(() => {
    setSelectedAssetGroup(null);
    setSelectedArtifact(null);
    setViewMode('list');
  }, []);

  const handleBackToDetail = useCallback(() => {
    setSelectedArtifact(null);
    setViewMode('detail');
  }, []);

  // アセットの再読み込み関数
  const reloadAssets = useCallback(() => {
    if (selectedAssetGroup?.id) {
      loadAssets(selectedAssetGroup.id);
    }
  }, [selectedAssetGroup?.id, loadAssets]);

  // ビューの描画
  switch (viewMode) {
    case 'list':
      return (
        <AssetGroupListView
          assetGroups={assetGroups}
          loading={assetGroupLoading}
          onSelectAssetGroup={handleSelectAssetGroup}
          onCreateNew={() => setViewMode('create')}
          onDeleteAssetGroup={handleDeleteAssetGroup}
        />
      );

    case 'create':
      return (
        <AssetGroupCreateView
          loading={assetGroupLoading}
          onBack={handleBackToList}
          onSubmit={handleCreateAssetGroup}
        />
      );

    case 'detail':
      if (!selectedAssetGroup) {
        setViewMode('list');
        return null;
      }
      return (
        <AssetGroupDetailView
          assetGroup={selectedAssetGroup}
          artifacts={assets}
          loading={artifactLoading}
          onBack={handleBackToList}
          onSelectArtifact={handleSelectAsset}
          onReload={reloadAssets}
          onDeleteAssetGroup={handleDeleteAssetGroup}
        />
      );

    case 'artifact-detail':
      if (!selectedArtifact) {
        setViewMode('detail');
        return null;
      }
      return (
        <ArtifactDetailView
          artifact={selectedArtifact}
          onBack={handleBackToDetail}
        />
      );

    default:
      return null;
  }
};

export default DraftCreationModal;
