import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardBody, CardHeader } from '@wordpress/components';
import AssetListItem from './AssetListItem';
import { AssetListSectionProps } from '../types';

const AssetListSection: React.FC<AssetListSectionProps> = ({
  artifacts,
  onSelectArtifact,
  onDeleteAsset,
  onRetryAnalysis,
}) => {
  const { t } = useTranslation();

  // デバッグ用ログ
  useEffect(() => {
    console.log('=== AssetListSection DEBUG ===');
    console.log('Artifacts received:', {
      type: typeof artifacts,
      isArray: Array.isArray(artifacts),
      value: artifacts,
      length: Array.isArray(artifacts) ? artifacts.length : 'N/A',
    });
    console.log('=== END DEBUG ===');
  }, [artifacts]);

  if (artifacts.length === 0) {
    return (
      <Card>
        <CardHeader>
          <h3 className="text-lg font-medium">
            {t('editor.asset_list_section.asset')}
          </h3>
        </CardHeader>
        <CardBody>
          <div className="text-center py-8 text-gray-500">
            {t('editor.asset_list_section.no_assets')}
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <h3 className="text-lg font-medium">
          {t('editor.asset_list_section.asset')} ({artifacts.length})
        </h3>
      </CardHeader>
      <CardBody>
        <div className="space-y-3">
          {artifacts.map((artifact) => (
            <AssetListItem
              key={artifact.id}
              asset={artifact}
              onSelect={onSelectArtifact}
              onDelete={onDeleteAsset}
              onRetryAnalysis={onRetryAnalysis}
            />
          ))}
        </div>
      </CardBody>
    </Card>
  );
};

export default AssetListSection;
