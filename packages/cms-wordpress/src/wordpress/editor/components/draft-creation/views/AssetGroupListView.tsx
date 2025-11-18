import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, CardBody, Spinner } from '@wordpress/components';
import { PiArrowRight } from 'react-icons/pi';
import { AssetGroupListViewProps } from '../types';

const AssetGroupListView: React.FC<AssetGroupListViewProps> = ({
  assetGroups,
  loading,
  onSelectAssetGroup,
  onCreateNew,
}) => {
  const { t } = useTranslation();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Spinner />
        <span className="ml-2">
          {t('editor.asset_group_list_view.loading_message')}
        </span>
      </div>
    );
  }

  if (assetGroups.length === 0) {
    return (
      <Card>
        <CardBody>
          <div className="text-center py-8">
            <div className="text-gray-500 mb-4">
              {t('editor.asset_group_list_view.no_asset_groups')}
            </div>
            <Button
              variant="primary"
              onClick={onCreateNew}
              className="bg-orange-500 hover:bg-orange-600 border-orange-500"
            >
              {t('editor.asset_group_list_view.create_new')}
            </Button>
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900">
          {t('editor.asset_group_list_view.asset_group_label')}
        </h2>
        <Button
          variant="primary"
          onClick={onCreateNew}
          className="bg-orange-500 hover:bg-orange-600 border-orange-500"
        >
          {t('editor.asset_group_list_view.create_new')}
        </Button>
      </div>

      <div className="grid gap-4">
        {assetGroups.map((assetGroup) => (
          <Card
            key={assetGroup.id}
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => onSelectAssetGroup(assetGroup)}
          >
            <CardBody>
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">
                    {assetGroup.title}
                  </h3>
                  {assetGroup.description && (
                    <p className="text-sm text-gray-600 mt-1">
                      {assetGroup.description}
                    </p>
                  )}
                  <div className="flex items-center space-x-4 text-xs text-gray-500 mt-2">
                    <span>
                      {new Date(assetGroup.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="text-gray-400">
                    <PiArrowRight className="w-5 h-5" />
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default AssetGroupListView;
