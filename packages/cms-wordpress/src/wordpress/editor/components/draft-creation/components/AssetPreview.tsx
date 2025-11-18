import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Spinner } from '@wordpress/components';
import { Asset, VideoFrame } from '@agentic-ai-cms/types';
import { useDownloadUrl } from '@agentic-ai-cms/cms-core/hooks/useDownloadUrl';
import { PiEye, PiDownload } from 'react-icons/pi';

interface AssetPreviewProps {
  asset: Asset;
}

const AssetPreview: React.FC<AssetPreviewProps> = ({ asset }) => {
  const { t } = useTranslation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [frameUrl, setFrameUrl] = useState<string>('');
  const [frameUrls, setFrameUrls] = useState<Record<string, string>>({});
  const {
    getSignedUrl,
    downloadFile,
    loading: downloadLoading,
  } = useDownloadUrl();

  const loading = downloadLoading;

  const handlePreview = async () => {
    if (!asset.s3Key) {
      return;
    }

    try {
      // デバッグ: 受け取ったassetデータの構造をログ出力
      console.log('=== ASSET PREVIEW DEBUG ===');
      console.log('Asset data:', asset);
      console.log('Processing result:', asset.processingResult);
      if (asset.processingResult?.video_frames) {
        console.log('Video frames data:', asset.processingResult.video_frames);
        console.log(
          'Best thumbnails:',
          asset.processingResult.video_frames.best_thumbnails
        );
        console.log(
          'Frames array:',
          asset.processingResult.video_frames.frames
        );
      }
      console.log('=== END DEBUG ===');

      // S3 signed URLを使用
      const mediaUrl = await getSignedUrl(asset.s3Key);
      setPreviewUrl(mediaUrl);

      // 動画の場合はフレーム画像も取得
      if (
        asset.mimeType &&
        getFileTypeFromMimeType(asset.mimeType) === 'video'
      ) {
        // 新形式の複数フレーム対応
        if (asset.processingResult?.video_frames?.frames) {
          console.log('Processing multiple frames...');
          const newFrameUrls: Record<string, string> = {};

          // 各フレームのsigned URLを取得
          for (const frame of asset.processingResult.video_frames.frames) {
            if (frame.s3_key) {
              try {
                const frameSignedUrl = await getSignedUrl(frame.s3_key);
                newFrameUrls[frame.s3_key] = frameSignedUrl;
                console.log(`Frame signed URL generated for: ${frame.s3_key}`);
              } catch (error) {
                console.error(
                  `フレーム画像の取得エラー: ${frame.s3_key}`,
                  error
                );
              }
            }
          }

          // タイル画像のURLも取得
          if (asset.processingResult.video_frames.tile_image_s3_key) {
            try {
              const tileImageUrl = await getSignedUrl(
                asset.processingResult.video_frames.tile_image_s3_key
              );
              newFrameUrls[
                asset.processingResult.video_frames.tile_image_s3_key
              ] = tileImageUrl;
              console.log(`Tile image URL generated: ${tileImageUrl}`);
            } catch (error) {
              console.error(
                `タイル画像の取得エラー: ${asset.processingResult.video_frames.tile_image_s3_key}`,
                error
              );
            }
          }

          setFrameUrls(newFrameUrls);
          console.log('Frame URLs set:', newFrameUrls);

          // ベストサムネイル（複数）のURLも設定
          if (
            asset.processingResult.video_frames?.best_thumbnails &&
            asset.processingResult.video_frames.best_thumbnails.length > 0
          ) {
            const bestFrameUrl = await getSignedUrl(
              asset.processingResult.video_frames.best_thumbnails[0].s3_key
            );
            setFrameUrl(bestFrameUrl);
            console.log(`Best thumbnail URL set: ${bestFrameUrl}`);
          }
        }
        // 旧形式の単一フレーム対応（後方互換性）
        else if (asset.processingResult?.video_frame?.s3_key) {
          console.log('Processing legacy single frame...');
          const frameMediaUrl = await getSignedUrl(
            asset.processingResult.video_frame.s3_key
          );
          setFrameUrl(frameMediaUrl);
        } else {
          console.log('No video frames found in processing result');
        }
      }

      setIsModalOpen(true);
    } catch (error) {
      console.error('プレビュー表示エラー:', error);
    }
  };

  const handleDownload = async () => {
    if (!asset.s3Key) {
      return;
    }

    try {
      await downloadFile(asset.s3Key, asset.name);
    } catch (error) {
      console.error('ダウンロードエラー:', error);
    }
  };

  const getFileTypeFromMimeType = (mimeType: string): string => {
    if (mimeType.startsWith('video/')) {
      return 'video';
    }
    if (mimeType.startsWith('audio/')) {
      return 'audio';
    }
    if (mimeType.startsWith('image/')) {
      return 'image';
    }
    if (mimeType === 'application/pdf') {
      return 'pdf';
    }
    if (mimeType.startsWith('text/')) {
      return 'text';
    }
    return 'unknown';
  };

  const renderPreviewContent = () => {
    const fileType = asset.mimeType
      ? getFileTypeFromMimeType(asset.mimeType)
      : 'unknown';

    switch (fileType) {
      case 'video':
        return (
          <div className="space-y-4">
            {/* 動画プレビュー */}
            <div>
              <h4 className="font-medium mb-2">
                {t('editor.asset_preview.video')}
              </h4>
              <video
                controls
                className="w-full max-w-lg max-h-96 mx-auto object-contain"
                src={previewUrl}
              >
                {t('editor.asset_preview.browser_not_support_video')}
              </video>
            </div>

            {/* 複数抽出フレーム（新形式） */}
            {asset.processingResult?.video_frames && (
              <div>
                <h4 className="font-medium mb-2">
                  {t('editor.asset_preview.extracted_frames')}
                  <span className="text-sm text-gray-500 ml-2">
                    ({asset.processingResult.video_frames.total_frames}
                    件)
                  </span>
                </h4>

                {/* ベストサムネイル */}
                {asset.processingResult.video_frames?.best_thumbnails &&
                  asset.processingResult.video_frames.best_thumbnails.length >
                    0 && (
                    <div className="mb-4 p-3 border border-blue-200 rounded-lg bg-blue-50">
                      <h5 className="text-sm font-medium text-blue-800 mb-2">
                        {t('editor.asset_preview.optimized_thumbnail')}
                        <span className="text-xs ml-2">
                          (
                          {asset.processingResult.video_frames?.best_thumbnails
                            ?.length || 0}
                          件選出)
                        </span>
                      </h5>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {asset.processingResult.video_frames?.best_thumbnails?.map(
                          (bestFrame, index) => (
                            <div
                              key={`best-${bestFrame.s3_key || index}`}
                              className="border rounded-lg overflow-hidden bg-white"
                            >
                              <img
                                src={frameUrls[bestFrame.s3_key] || '#'}
                                alt={
                                  bestFrame.caption ||
                                  `ベストサムネイル ${index + 1}`
                                }
                                className="w-full h-24 object-cover"
                              />
                              <div className="p-2">
                                <div className="text-xs text-gray-600">
                                  シーン {bestFrame.scene_index} (
                                  {bestFrame.time}
                                  秒)
                                </div>
                                <div className="text-xs text-blue-600 mt-1">
                                  スコア: {bestFrame.thumbnail_score}
                                </div>
                                {bestFrame.caption && (
                                  <div className="text-xs text-gray-800 mt-1 line-clamp-2">
                                    {bestFrame.caption}
                                  </div>
                                )}
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}

                {/* 全フレーム一覧 */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {asset.processingResult.video_frames.frames?.map(
                    (frame: VideoFrame, index: number) => (
                      <div
                        key={`frame-${frame.s3_key || index}`}
                        className="border rounded-lg overflow-hidden bg-white"
                      >
                        <img
                          src={frameUrls[frame.s3_key] || '#'}
                          alt={frame.caption || `シーン ${frame.scene_index}`}
                          className="w-full h-24 object-cover"
                        />
                        <div className="p-2">
                          <div className="text-xs text-gray-600">
                            シーン {frame.scene_index} ({frame.time}秒)
                          </div>
                          {frame.caption && (
                            <div className="text-xs text-gray-800 mt-1 line-clamp-2">
                              {frame.caption}
                            </div>
                          )}
                          <div className="text-xs text-blue-600 mt-1">
                            スコア: {frame.thumbnail_score} | {frame.category}
                          </div>
                        </div>
                      </div>
                    )
                  )}
                </div>

                {/* タイル画像（AI分析用） */}
                {asset.processingResult.video_frames.tile_image_s3_key && (
                  <div className="mb-4">
                    <h5 className="text-sm font-medium text-gray-800 mb-2">
                      {t('editor.asset_preview.analysis_tiles')}
                    </h5>
                    <img
                      src={
                        frameUrls[
                          asset.processingResult.video_frames.tile_image_s3_key
                        ] || '#'
                      }
                      alt="AI分析用タイル画像"
                      className="max-w-full max-h-48 mx-auto border rounded object-contain"
                    />
                  </div>
                )}

                {/* 分析情報 */}
                <div className="text-xs text-gray-500 mt-3 space-y-1">
                  <div>
                    分析方法:{' '}
                    {asset.processingResult.video_frames.analysis_method}
                  </div>
                  <div>
                    平均スコア:{' '}
                    {asset.processingResult.video_frames.average_score}
                  </div>
                  {asset.processingResult.video_frames
                    .scene_detection_method && (
                    <div>
                      シーン検出:{' '}
                      {
                        asset.processingResult.video_frames
                          .scene_detection_method
                      }
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 旧形式の単一フレーム（後方互換性のため残す） */}
            {asset.processingResult?.video_frame &&
              !asset.processingResult?.video_frames && (
                <div>
                  <h4 className="font-medium mb-2">
                    {t('editor.asset_preview.capture_frame')}
                    {asset.processingResult?.video_frame?.time && (
                      <span className="text-sm text-gray-500 ml-2">
                        ({asset.processingResult.video_frame.time}
                        秒)
                      </span>
                    )}
                  </h4>
                  <img
                    src={frameUrl}
                    alt={
                      asset.processingResult?.video_frame?.caption ||
                      t('editor.asset_preview.video_frame')
                    }
                    className="max-w-lg max-h-64 mx-auto border rounded object-contain"
                  />
                  {asset.processingResult?.video_frame?.caption && (
                    <p className="text-sm text-gray-600 mt-2 text-center">
                      {asset.processingResult.video_frame.caption}
                    </p>
                  )}
                </div>
              )}
          </div>
        );

      case 'audio':
        return (
          <div>
            <h4 className="font-medium mb-2">
              {t('editor.asset_preview.audio')}
            </h4>
            <audio controls className="w-full">
              <source src={previewUrl} type={asset.mimeType || 'audio/mpeg'} />
              {t('editor.asset_preview.browser_not_support_audio')}
            </audio>
          </div>
        );

      case 'image':
        return (
          <div>
            <h4 className="font-medium mb-2">
              {t('editor.asset_preview.image')}
            </h4>
            <img
              src={previewUrl}
              alt={asset.name}
              className="max-w-full max-h-96 mx-auto object-contain"
            />
          </div>
        );

      case 'pdf':
        return (
          <div>
            <h4 className="font-medium mb-2">
              {t('editor.asset_preview.pdf_document')}
            </h4>
            <div className="text-center">
              <p className="text-gray-600 mb-4">
                {t('editor.asset_preview.open_pdf_in_new_tab')}
              </p>
              <Button
                variant="primary"
                onClick={() => window.open(previewUrl, '_blank')}
                className="bg-blue-500 hover:bg-blue-600"
              >
                <PiEye className="w-4 h-4 mr-2" />
                {t('editor.asset_preview.open_pdf')}
              </Button>
            </div>
          </div>
        );

      default:
        return (
          <div className="text-center">
            <p className="text-gray-600">
              {t('editor.asset_preview.unsupported_file_format')}
            </p>
          </div>
        );
    }
  };

  return (
    <>
      <div className="flex items-center space-x-2">
        <Button
          variant="tertiary"
          onClick={(e: React.MouseEvent) => {
            e.stopPropagation();
            handlePreview();
          }}
          disabled={loading || !asset.s3Key}
          size="small"
          className="text-blue-600 hover:text-blue-800"
          title={t('editor.asset_preview.preview')}
        >
          {loading ? (
            <Spinner className="w-4 h-4 mr-1" />
          ) : (
            <PiEye className="w-4 h-4 mr-1" />
          )}
          {t('editor.asset_preview.preview')}
        </Button>

        <Button
          variant="tertiary"
          onClick={(e: React.MouseEvent) => {
            e.stopPropagation();
            handleDownload();
          }}
          disabled={!asset.s3Key}
          size="small"
          className="text-green-600 hover:text-green-800"
          title={t('editor.asset_preview.download')}
        >
          <PiDownload className="w-4 h-4 mr-1" />
          {t('editor.asset_preview.download')}
        </Button>
      </div>

      {/* プレビューモーダル */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg w-full max-h-full overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">{asset.name}</h3>
                <Button
                  variant="tertiary"
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-600 hover:text-gray-800"
                >
                  ✕
                </Button>
              </div>
              <div>{renderPreviewContent()}</div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AssetPreview;
