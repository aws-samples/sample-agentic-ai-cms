import React, { useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, TabPanel, Spinner } from '@wordpress/components';
import { PiArrowLeft, PiArrowClockwise, PiTrash } from 'react-icons/pi';
import { useAsset } from '@agentic-ai-cms/cms-core/hooks/useAsset';
import { useAssetGroup } from '@agentic-ai-cms/cms-core/hooks/useAssetGroup';
import { useEditorUpdate } from '../../../../hooks/useEditor';
import TitleEditSection from '../components/TitleEditSection';
import AssetUploadSection from '../components/AssetUploadSection';
import AssetListSection from '../components/AssetListSection';
import ArticleGenerationSection from '../components/ArticleGenerationSection';
import { AssetGroupDetailViewProps } from '../types';

const AssetGroupDetailView: React.FC<AssetGroupDetailViewProps> = ({
  assetGroup,
  artifacts: artifactsProp,
  loading,
  onBack,
  onSelectArtifact,
  onReload,
  onDeleteAssetGroup,
}) => {
  const { t } = useTranslation();

  // artifactsが配列でない場合は空配列にフォールバック
  const artifacts = useMemo(
    () => (Array.isArray(artifactsProp) ? artifactsProp : []),
    [artifactsProp]
  );

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const deleteAsset = useAsset((state: any) => state.deleteAssetAPI);
  const analyzeAsset = useAsset((state: any) => state.analyzeAssetAPI);
  const updateAssetGroup = useAssetGroup((state) => state.updateAssetGroup);
  const { updateContent } = useEditorUpdate();

  // タイトル編集の保存
  const handleTitleSave = async (newTitle: string) => {
    try {
      await updateAssetGroup(assetGroup.id, {
        title: newTitle,
      });
      setIsEditingTitle(false);
    } catch (error) {
      console.error('Failed to update asset group title:', error);
    }
  };

  // タイトル編集のキャンセル
  const handleTitleCancel = () => {
    setIsEditingTitle(false);
  };

  // アセットグループ削除ハンドラー
  const handleDeleteAssetGroup = useCallback(() => {
    // eslint-disable-next-line no-alert, no-restricted-globals
    if (
      // eslint-disable-next-line no-alert
      window.confirm(
        `"${assetGroup.title}" ${t('editor.asset_group_detail_view.delete_confirmation_message')}`
      )
    ) {
      onDeleteAssetGroup?.(assetGroup.id);
    }
  }, [assetGroup.id, assetGroup.title, onDeleteAssetGroup, t]);

  // 一括分析再実行ハンドラー
  const handleBulkReanalyze = useCallback(async () => {
    const reanalyzableAssets = artifacts.filter(
      (asset) => asset.status === 'completed' || asset.status === 'error'
    );

    if (reanalyzableAssets.length === 0) {
      return;
    }

    // eslint-disable-next-line no-alert, no-restricted-globals
    if (
      // eslint-disable-next-line no-alert
      window.confirm(
        t('editor.asset_group_detail_view.reanalyze_selected_assets')
      )
    ) {
      try {
        // 並列で分析を実行
        await Promise.all(
          reanalyzableAssets.map((asset) =>
            analyzeAsset(assetGroup.id, asset.id)
          )
        );
      } catch (error) {
        console.error('Error in bulk reanalysis:', error);
      }
    }
  }, [artifacts, analyzeAsset, assetGroup.id, t]);

  // アセット削除ハンドラー
  const handleDeleteAsset = useCallback(
    async (assetId: string) => {
      // eslint-disable-next-line no-alert, no-restricted-globals
      if (
        // eslint-disable-next-line no-alert
        window.confirm(t('editor.asset_group_detail_view.delete_asset'))
      ) {
        try {
          await deleteAsset(assetGroup.id, assetId);
        } catch (error) {
          console.error('Error deleting asset:', error);
        }
      }
    },
    [deleteAsset, assetGroup.id, t]
  );

  // アセット分析リトライハンドラー
  const handleRetryAnalysis = useCallback(
    async (assetId: string) => {
      try {
        await analyzeAsset(assetGroup.id, assetId);
      } catch (error) {
        console.error('Error retrying asset analysis:', error);
      }
    },
    [analyzeAsset, assetGroup.id]
  );

  // 記事生成ハンドラー
  const handleArticleGenerated = (article: string) => {
    updateContent(article);
  };

  const renderArtifactsTab = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-8">
          <Spinner />
          <span className="ml-2">
            {t('editor.asset_group_detail_view.loading')}
          </span>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <AssetUploadSection assetGroupId={assetGroup.id} />
        <AssetListSection
          artifacts={artifacts}
          onSelectArtifact={onSelectArtifact}
          onDeleteAsset={handleDeleteAsset}
          onRetryAnalysis={handleRetryAnalysis}
        />
      </div>
    );
  };

  const renderArticlesTab = () => {
    return (
      <ArticleGenerationSection
        artifacts={artifacts}
        onArticleGenerated={handleArticleGenerated}
      />
    );
  };

  return (
    <div className="space-y-6">
      {/* ヘッダー */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4 flex-1">
          <Button
            variant="tertiary"
            onClick={onBack}
            className="text-gray-600 hover:text-gray-800"
          >
            <PiArrowLeft className="w-4 h-4 mr-1" />
            {t('editor.asset_group_detail_view.back')}
          </Button>
          <TitleEditSection
            title={assetGroup.title}
            isEditing={isEditingTitle}
            onStartEdit={() => setIsEditingTitle(true)}
            onSave={handleTitleSave}
            onCancel={handleTitleCancel}
          />
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="tertiary"
            onClick={handleBulkReanalyze}
            disabled={
              !artifacts.some(
                (asset) =>
                  asset.status === 'completed' || asset.status === 'error'
              )
            }
            className="text-gray-600 hover:text-gray-800"
          >
            <PiArrowClockwise className="w-4 h-4 mr-1" />
            {t('editor.asset_group_detail_view.batch_reanalyze')}
          </Button>
          <Button
            variant="tertiary"
            onClick={onReload}
            className="text-gray-600 hover:text-gray-800"
          >
            <PiArrowClockwise className="w-4 h-4 mr-1" />
            {t('editor.asset_group_detail_view.update')}
          </Button>
          {onDeleteAssetGroup && (
            <Button
              variant="tertiary"
              onClick={handleDeleteAssetGroup}
              className="text-red-600 hover:text-red-800"
            >
              <PiTrash className="w-4 h-4 mr-1" />
              {t('editor.asset_group_detail_view.delete')}
            </Button>
          )}
        </div>
      </div>

      {/* 説明 */}
      {assetGroup.description && (
        <div className="text-sm text-gray-600">{assetGroup.description}</div>
      )}

      {/* タブパネル */}
      <TabPanel
        className="agentic-ai-cms-tab-panel"
        activeClass="is-active"
        tabs={[
          {
            name: 'artifacts',
            title: t('editor.asset_group_detail_view.asset'),
            className: 'tab-artifacts',
          },
          {
            name: 'articles',
            title: t('editor.asset_group_detail_view.generate_article'),
            className: 'tab-articles',
          },
        ]}
      >
        {(tab) => (
          <div className="tab-content">
            {tab.name === 'artifacts' && renderArtifactsTab()}
            {tab.name === 'articles' && renderArticlesTab()}
          </div>
        )}
      </TabPanel>
    </div>
  );
};

export default AssetGroupDetailView;
