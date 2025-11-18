import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Card,
  CardBody,
  Spinner,
  DropdownMenu,
  MenuGroup,
  MenuItem,
} from '@wordpress/components';
import { Asset } from '@agentic-ai-cms/types';
import { getStatusClass, useStatusText } from '../utils';
import { useDownloadUrl } from '@agentic-ai-cms/cms-core/hooks/useDownloadUrl';
import {
  PiFile,
  PiFileAudio,
  PiFileVideo,
  PiFilePdf,
  PiFileText,
  PiFileImage,
  PiArrowClockwise,
  PiArrowRight,
  PiTrash,
  PiDownload,
  PiDotsThreeVertical,
} from 'react-icons/pi';

interface AssetListItemProps {
  asset: Asset;
  onSelect: (asset: Asset) => void;
  onDelete: (assetId: string) => void;
  onRetryAnalysis: (assetId: string) => void;
}

const renderArtifactIcon = (type: string) => {
  const iconClass = 'w-8 h-8 text-gray-400';
  switch (type) {
    case 'audio':
      return <PiFileAudio className={iconClass} />;
    case 'video':
      return <PiFileVideo className={iconClass} />;
    case 'pdf':
      return <PiFilePdf className={iconClass} />;
    case 'text':
      return <PiFileText className={iconClass} />;
    case 'image':
      return <PiFileImage className={iconClass} />;
    default:
      return <PiFile className={iconClass} />;
  }
};

const AssetListItem: React.FC<AssetListItemProps> = ({
  asset,
  onSelect,
  onDelete,
  onRetryAnalysis,
}) => {
  const { t } = useTranslation();
  const getStatusText = useStatusText();
  const { downloadFile } = useDownloadUrl();

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!asset.s3Key) {
      return;
    }

    try {
      await downloadFile(asset.s3Key, asset.name);
    } catch (error) {
      console.error('ダウンロードエラー:', error);
    }
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardBody>
        <div className="flex items-center justify-between">
          <button
            className="flex items-center space-x-3 flex-1 text-left"
            onClick={() => onSelect(asset)}
          >
            <div className="flex-shrink-0">
              {renderArtifactIcon(asset.type)}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-gray-900 truncate">
                {asset.name}
              </h4>
              <div className="flex items-center space-x-4 text-xs text-gray-500 mt-1">
                <span className="capitalize">{asset.type}</span>
                <span>{asset.mimeType}</span>
                <span
                  className={`px-2 py-1 rounded-full ${getStatusClass(
                    asset.status
                  )}`}
                >
                  {getStatusText(asset.status)}
                </span>
                {/* Base64データの有無を表示 */}
                {asset.status === 'completed' &&
                  (asset.mimeType === 'application/pdf' ||
                    asset.mimeType?.startsWith('image/')) && (
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        asset.processingResult?.originalFile?.base64Data
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                      title={
                        asset.processingResult?.originalFile?.base64Data
                          ? 'ファイル内容をAIが直接分析可能'
                          : 'テキスト抽出結果のみ利用可能'
                      }
                    >
                      {asset.processingResult?.originalFile?.base64Data
                        ? '📄 直接分析可能'
                        : '📝 テキストのみ'}
                    </span>
                  )}
                {/* 処理時間の表示 */}
                {asset.status === 'processing' && (
                  <span className="text-orange-600">
                    {t('editor.asset_list_item.processing_started')}{' '}
                    {new Date(asset.updatedAt).toLocaleTimeString()}
                  </span>
                )}
              </div>
              {asset.status === 'error' && asset.error && (
                <div className="text-xs text-red-600 mt-1">{asset.error}</div>
              )}
            </div>
          </button>
          <div className="flex items-center space-x-2">
            {/* 処理中の場合はスピナーを表示 */}
            {asset.status === 'processing' && (
              <div className="flex items-center text-orange-600 text-sm">
                <Spinner className="w-4 h-4 mr-1" />
                {t('editor.asset_list_item.analyzing')}
              </div>
            )}

            {/* ドロップダウンメニュー */}
            {asset.status !== 'processing' && (
              <DropdownMenu
                icon={<PiDotsThreeVertical className="w-4 h-4" />}
                label={t('editor.asset_list_item.action')}
                className="asset-actions-dropdown"
              >
                {() => (
                  <MenuGroup>
                    {/* ダウンロード */}
                    {asset.status === 'completed' && asset.s3Key && (
                      <MenuItem
                        icon={<PiDownload className="w-4 h-4" />}
                        onClick={handleDownload}
                      >
                        {t('editor.asset_list_item.download')}
                      </MenuItem>
                    )}

                    {/* 再分析 */}
                    {(asset.status === 'error' ||
                      asset.status === 'completed' ||
                      asset.status === 'pending') && (
                      <MenuItem
                        icon={<PiArrowClockwise className="w-4 h-4" />}
                        onClick={(e: React.MouseEvent) => {
                          e.stopPropagation();
                          onRetryAnalysis(asset.id);
                        }}
                      >
                        {asset.status === 'error'
                          ? t('editor.asset_list_item.retry_analysis')
                          : t('editor.asset_list_item.rerun_analysis')}
                      </MenuItem>
                    )}

                    {/* 削除 */}
                    <MenuItem
                      icon={<PiTrash className="w-4 h-4" />}
                      onClick={(e: React.MouseEvent) => {
                        e.stopPropagation();
                        onDelete(asset.id);
                      }}
                      className="text-red-600"
                    >
                      {t('editor.asset_list_item.delete')}
                    </MenuItem>
                  </MenuGroup>
                )}
              </DropdownMenu>
            )}

            <div className="text-gray-400">
              <PiArrowRight className="w-5 h-5" />
            </div>
          </div>
        </div>
      </CardBody>
    </Card>
  );
};

export default AssetListItem;
