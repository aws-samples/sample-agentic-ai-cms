import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from 'react';
import {
  Button,
  SelectControl,
  TextareaControl,
  Card,
  CardBody,
  CardHeader,
  Spinner,
  Notice,
  CheckboxControl,
} from '@wordpress/components';
import { useTranslation } from 'react-i18next';
import { useAI } from '@agentic-ai-cms/cms-core/hooks/useAI';
import { useAIContentSettings } from '@agentic-ai-cms/cms-core/hooks/useAIContentSettings';
import { useDownloadUrl } from '@agentic-ai-cms/cms-core/hooks/useDownloadUrl';
import { Asset, VideoFrame } from '@agentic-ai-cms/types';
import { AVAILABLE_MODELS } from '@agentic-ai-cms/cms-core';

interface ArticleGeneratorComponentProps {
  assets: Asset[];
  onArticleGenerated: (article: string) => void;
}

export const ArticleGeneratorComponent: React.FC<
  ArticleGeneratorComponentProps
> = ({ assets, onArticleGenerated }) => {
  const { t } = useTranslation();
  const {
    generateArticle,
    getArticlePresets,
    isLoading,
    error,
    setSelectedStyle,
    selectedModel,
    setSelectedModel,
  } = useAI();

  // aiContentSettingsを一度だけ取得してメモ化
  const aiContentSettings = useAIContentSettings(
    (state) => state.aiContentSettings
  );
  const loadAIContentSettings = useAIContentSettings(
    (state) => state.loadAIContentSettings
  );

  const [selectedPreset, setSelectedPreset] = useState('news');
  const [customInstructions, setCustomInstructions] = useState('');
  const [selectedStyleId, setSelectedStyleId] = useState<string>('');
  const [generatedArticle, setGeneratedArticle] = useState<string>('');
  const [showPreview, setShowPreview] = useState(false);
  const [selectedAssets, setSelectedAssets] = useState<Asset[]>([]);
  const [selectedThumbnails, setSelectedThumbnails] = useState<
    Record<string, VideoFrame[]>
  >({});
  const [thumbnailUrls, setThumbnailUrls] = useState<Record<string, string>>(
    {}
  );
  const [thumbnailBase64, setThumbnailBase64] = useState<
    Record<string, string>
  >({});
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const thumbnailBase64Ref = useRef<Record<string, string>>({});
  const fileBase64CacheRef = useRef<Record<string, string>>({});
  const { getSignedUrl, getFileAsBase64 } = useDownloadUrl();

  const presets = getArticlePresets();

  // 分析結果があるアセットのみをフィルタリング（メモ化）
  const processedAssets = useMemo(
    () =>
      assets.filter(
        (asset) => asset.processingResult && asset.status === 'completed'
      ),
    [assets]
  );

  // availableStylesをメモ化して無限レンダリングを防ぐ
  const availableStyles = useMemo(
    () => [
      ...(aiContentSettings.defaultStyles || []),
      ...(aiContentSettings.styles || []),
    ],
    [aiContentSettings.defaultStyles, aiContentSettings.styles]
  );

  // 設定を一度だけ読み込む
  useEffect(() => {
    if (!settingsLoaded) {
      loadAIContentSettings().finally(() => {
        setSettingsLoaded(true);
      });
    }
  }, [loadAIContentSettings, settingsLoaded]);

  // 画像をBase64に変換する関数（S3 Signed URL使用）
  const convertImageToBase64 = useCallback(
    async (imageUrl: string): Promise<string> => {
      return new Promise((resolve, reject) => {
        console.log('Base64変換開始:', imageUrl);

        const img = new Image();
        img.crossOrigin = 'anonymous';

        // タイムアウト設定（5秒）
        const timeout = setTimeout(() => {
          console.error('Image load timeout:', imageUrl);
          reject(new Error('Image load timeout'));
        }, 5000);

        img.onload = () => {
          clearTimeout(timeout);
          console.log('Image loaded successfully:', imageUrl);

          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            console.error('Canvas context not available');
            reject(new Error('Canvas context not available'));
            return;
          }

          // 画像サイズを制限（メモリ使用量削減）
          const maxSize = 800;
          let { width, height } = img;

          if (width > maxSize || height > maxSize) {
            const ratio = Math.min(maxSize / width, maxSize / height);
            width *= ratio;
            height *= ratio;
          }

          canvas.width = width;
          canvas.height = height;
          ctx.drawImage(img, 0, 0, width, height);

          try {
            // 品質を下げて軽量化
            const base64 = canvas.toDataURL('image/jpeg', 0.6);
            console.log('Base64変換完了:', imageUrl, 'サイズ:', base64.length);
            resolve(base64);
          } catch (canvasError) {
            console.error('Canvas toDataURL error:', canvasError);
            reject(canvasError);
          }
        };

        img.onerror = (imageError) => {
          clearTimeout(timeout);
          console.error('Image load error:', imageError, 'URL:', imageUrl);
          reject(new Error('Failed to load image'));
        };

        img.src = imageUrl;
      });
    },
    []
  );

  // Signed URL読み込み（軽量化版）
  useEffect(() => {
    const loadSignedUrls = async () => {
      // 表示される全てのサムネイルを収集（選択状態に関係なく）
      const allThumbnails: VideoFrame[] = [];

      processedAssets.forEach((asset) => {
        // ベストサムネイルのみ（負荷軽減）
        if (asset.processingResult?.video_frames?.best_thumbnails) {
          allThumbnails.push(
            ...asset.processingResult.video_frames.best_thumbnails
          );
        }
        // その他のフレーム（最大4個に制限）
        if (asset.processingResult?.video_frames?.frames) {
          const otherFrames = asset.processingResult.video_frames.frames
            .filter(
              (frame: VideoFrame) =>
                !asset.processingResult?.video_frames?.best_thumbnails?.some(
                  (best: VideoFrame) => best.s3_key === frame.s3_key
                )
            )
            .slice(0, 4); // 6個から4個に削減
          allThumbnails.push(...otherFrames);
        }
      });

      // 新しいURLのみ取得
      const newThumbnails = allThumbnails.filter(
        (thumbnail) => thumbnail.s3_key && !thumbnailUrls[thumbnail.s3_key]
      );

      if (newThumbnails.length === 0) {
        return;
      }

      // バッチサイズを制限（一度に5個まで）
      const batchSize = 5;
      for (let i = 0; i < newThumbnails.length; i += batchSize) {
        const batch = newThumbnails.slice(i, i + batchSize);

        try {
          const urls = await Promise.allSettled(
            batch.map(async (thumbnail) => ({
              key: thumbnail.s3_key!,
              url: await getSignedUrl(thumbnail.s3_key!),
            }))
          );

          const newUrls: Record<string, string> = {};
          urls.forEach((result) => {
            if (result.status === 'fulfilled') {
              newUrls[result.value.key] = result.value.url;
            }
          });

          setThumbnailUrls((prev) => ({ ...prev, ...newUrls }));

          // バッチ間に少し待機（ブラウザの負荷軽減）
          if (i + batchSize < newThumbnails.length) {
            await new Promise((resolve) => setTimeout(resolve, 100));
          }
        } catch (urlError) {
          console.error('Signed URL取得エラー:', urlError);
        }
      }
    };

    if (processedAssets.length > 0) {
      loadSignedUrls();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [processedAssets, getSignedUrl]); // thumbnailUrlsを依存配列から除外（無限ループ防止）

  // Base64変換関数（記事生成時に呼び出し）
  const loadBase64ForSelectedImages = useCallback(
    async (selectedImages: VideoFrame[]) => {
      const needBase64 = selectedImages.filter(
        (img) =>
          img.s3_key &&
          thumbnailUrls[img.s3_key] &&
          !thumbnailBase64[img.s3_key]
      );

      if (needBase64.length === 0) {
        return;
      }

      console.log(`Base64変換開始: ${needBase64.length}個の画像`);

      // 最大5個まで制限（記事生成時なので少し多めに）
      const limitedImages = needBase64.slice(0, 5);

      // 並列処理で高速化（最大3個同時）
      const batchSize = 3;
      for (let i = 0; i < limitedImages.length; i += batchSize) {
        const batch = limitedImages.slice(i, i + batchSize);

        await Promise.allSettled(
          batch.map(async (img) => {
            try {
              // Signed URLを使用してBase64変換
              const base64 = await convertImageToBase64(
                thumbnailUrls[img.s3_key!]
              );
              // Refも更新
              thumbnailBase64Ref.current[img.s3_key!] = base64;
              setThumbnailBase64((prev) => ({
                ...prev,
                [img.s3_key!]: base64,
              }));
            } catch (base64Error) {
              console.error(`Base64変換エラー (${img.s3_key}):`, base64Error);
            }
          })
        );

        // バッチ間に少し待機
        if (i + batchSize < limitedImages.length) {
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
      }

      console.log(`Base64変換完了: ${limitedImages.length}個の画像`);
    },
    [thumbnailUrls, thumbnailBase64, convertImageToBase64]
  );

  // PDF/画像ファイルのBase64データを取得
  const loadFileBase64 = useCallback(
    async (asset: Asset): Promise<string | null> => {
      // キャッシュチェック
      if (fileBase64CacheRef.current[asset.id]) {
        console.log('Using cached Base64 for asset:', asset.name);
        return fileBase64CacheRef.current[asset.id];
      }

      // S3キーを確認
      if (!asset.s3Key) {
        console.warn('No S3 key for asset:', asset.name);
        return null;
      }

      try {
        console.log('Loading Base64 for file:', asset.name, asset.mimeType);
        const base64Data = await getFileAsBase64(asset.s3Key);

        // キャッシュに保存
        fileBase64CacheRef.current[asset.id] = base64Data;

        return base64Data;
      } catch (err) {
        console.error('Failed to load Base64 for file:', asset.name, err);
        return null;
      }
    },
    [getFileAsBase64]
  );

  // コンポーネントアンマウント時のクリーンアップ
  useEffect(() => {
    return () => {
      // メモリリークを防ぐため、大きなオブジェクトをクリア
      setThumbnailUrls({});
      setThumbnailBase64({});
    };
  }, []);

  // アセット選択の処理（メモ化）
  const handleSelectAsset = useCallback((asset: Asset) => {
    setSelectedAssets((prev) => {
      if (prev.find((a) => a.id === asset.id)) {
        return prev.filter((a) => a.id !== asset.id);
      }
      return [...prev, asset];
    });
  }, []);

  // サムネイル選択の処理（メモ化）
  const handleSelectThumbnail = useCallback(
    (assetId: string, thumbnail: VideoFrame) => {
      setSelectedThumbnails((prev) => {
        const current = prev[assetId] || [];
        const exists = current.find(
          (frame) => frame.s3_key === thumbnail.s3_key
        );

        if (exists) {
          return {
            ...prev,
            [assetId]: current.filter(
              (frame) => frame.s3_key !== thumbnail.s3_key
            ),
          };
        }
        return {
          ...prev,
          [assetId]: [...current, thumbnail],
        };
      });
    },
    []
  );

  // スタイル選択の変更を処理
  const handleStyleChange = (styleId: string) => {
    setSelectedStyleId(styleId);
    setSelectedStyle(styleId || null);
  };

  const handleGenerateArticle = async () => {
    if (selectedAssets.length === 0) {
      return;
    }

    try {
      // 選択された画像のBase64変換を実行
      const allSelectedImages = Object.values(selectedThumbnails).flat();
      if (allSelectedImages.length > 0) {
        await loadBase64ForSelectedImages(allSelectedImages);
      }

      // 選択されたアセットと画像を含めて記事生成
      const assetsWithImages = selectedAssets.map((asset) => {
        const thumbnails = selectedThumbnails[asset.id] || [];

        const imagesWithBase64 = thumbnails
          .map((thumbnail) => ({
            ...thumbnail,
            base64Data:
              thumbnailBase64Ref.current[thumbnail.s3_key] ||
              thumbnailBase64[thumbnail.s3_key],
            signedUrl: thumbnailUrls[thumbnail.s3_key],
          }))
          .filter((img) => img.base64Data);

        return {
          ...asset,
          selectedThumbnails: thumbnails,
          selectedImages: imagesWithBase64,
        };
      });

      // PDF/画像ファイルのBase64データを並列で読み込み
      const assetsWithBase64 = await Promise.all(
        assetsWithImages.map(async (asset) => {
          // PDFまたは画像ファイルの場合、Base64データを取得
          if (
            asset.mimeType === 'application/pdf' ||
            asset.mimeType?.startsWith('image/')
          ) {
            console.log('Loading Base64 for asset:', asset.name);
            const base64Data = await loadFileBase64(asset);

            if (base64Data) {
              // processingResultが存在しない場合は作成
              if (!asset.processingResult) {
                asset.processingResult = {};
              }

              // originalFileオブジェクトを作成または更新
              asset.processingResult.originalFile = {
                base64Data,
                mimeType: asset.mimeType,
                name: asset.name,
              };
            }
          }
          return asset;
        })
      );

      // 引数の検証
      if (!assetsWithBase64 || !Array.isArray(assetsWithBase64)) {
        console.error(
          'assetsWithBase64が配列ではありません:',
          assetsWithBase64
        );
        return;
      }

      const article = await generateArticle(
        assetsWithBase64.map((asset) => ({
          ...asset,
          mediaType: asset.mimeType || 'unknown',
          timestamp: new Date().toISOString(),
        })),
        selectedPreset,
        customInstructions
      );

      if (article) {
        setGeneratedArticle(article);
        setShowPreview(true);
      }
    } catch (err) {
      console.error('記事生成エラー:', err);
    }
  };

  const handleApplyArticle = () => {
    if (generatedArticle) {
      onArticleGenerated(generatedArticle);
      setShowPreview(false);
      setGeneratedArticle('');
    }
  };

  const handleClosePreview = () => {
    setShowPreview(false);
  };

  const canGenerate = selectedAssets.length > 0 && !isLoading;

  return (
    <Card>
      <CardHeader>
        <h3>{t('editor.article_generator_.title')}</h3>
      </CardHeader>
      <CardBody>
        {error && (
          <Notice status="error" isDismissible={false}>
            {error}
          </Notice>
        )}

        {processedAssets.length === 0 && (
          <Notice status="warning" isDismissible={false}>
            {t('editor.article_generator_.asset_required_message')}
          </Notice>
        )}

        {selectedAssets.length === 0 && processedAssets.length > 0 && (
          <Notice status="info" isDismissible={false}>
            {t('editor.article_generator_.asset_selection_prompt')}
          </Notice>
        )}

        {/* 記事プレビュー */}
        {showPreview && generatedArticle && (
          <div className="mb-6 p-4 border border-gray-200 rounded-lg bg-gray-50">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-lg font-medium text-gray-900">
                {t('editor.article_generator_.generated_article')}
              </h4>
              <div className="flex space-x-2">
                <Button
                  variant="primary"
                  onClick={handleApplyArticle}
                  className="bg-orange-500 hover:bg-orange-600 border-orange-500"
                >
                  {t('editor.article_generator_.insert_to_editor')}
                </Button>
                <Button variant="secondary" onClick={handleClosePreview}>
                  {t('editor.article_generator_.close')}
                </Button>
              </div>
            </div>
            <div className="max-h-96 overflow-y-auto bg-white p-4 rounded border">
              <pre className="whitespace-pre-wrap text-sm text-gray-800 font-sans">
                {generatedArticle}
              </pre>
            </div>
            <div className="mt-2 text-sm text-gray-600">
              {t('editor.article_generator_.character_count')}:{' '}
              {generatedArticle.length}
            </div>
          </div>
        )}

        <div className="space-y-4">
          {/* プリセット選択 */}
          <SelectControl
            label={t('editor.article_generator_.article_type')}
            value={selectedPreset}
            options={Object.entries(presets).map(([key, preset]) => ({
              label: preset.name,
              value: key,
            }))}
            onChange={(value) => setSelectedPreset(value || 'news')}
            help={presets[selectedPreset as keyof typeof presets]?.description}
          />

          {/* モデル選択 */}
          <SelectControl
            label={t('editor.article_generator_.ai_model')}
            value={selectedModel}
            options={AVAILABLE_MODELS.bedrock.map((model) => ({
              label: model.name,
              value: model.id,
            }))}
            onChange={(value) =>
              setSelectedModel(value || AVAILABLE_MODELS.bedrock[0].id)
            }
            help={
              AVAILABLE_MODELS.bedrock.find((m) => m.id === selectedModel)
                ?.description || t('editor.article_generator_.select_ai_model')
            }
          />

          {/* スタイル選択 */}
          {availableStyles.length > 0 && (
            <SelectControl
              label={t('editor.article_generator_.style')}
              value={selectedStyleId}
              options={[
                {
                  label: t('editor.article_generator_.default'),
                  value: '',
                },
                ...availableStyles.map((style) => ({
                  label: style.name,
                  value: style.id,
                })),
              ]}
              onChange={(value) => handleStyleChange(value || '')}
              help={
                selectedStyleId
                  ? availableStyles.find((s) => s.id === selectedStyleId)
                      ?.description
                  : t('editor.article_generator_.use_default_style')
              }
            />
          )}

          {/* カスタム指示 */}
          <TextareaControl
            label={t('editor.article_generator_.additional_instructions')}
            value={customInstructions}
            onChange={(value) => setCustomInstructions(value)}
            placeholder={t(
              'editor.article_generator_.additional_instructions_placeholder'
            )}
            rows={4}
            help={t(
              'editor.article_generator_.additional_instructions_description'
            )}
          />

          {/* アセット選択セクション */}
          {processedAssets.length > 0 && (
            <div className="border border-gray-200 rounded p-4">
              <h4 className="text-sm font-medium mb-4">
                {t('editor.article_generator_.select_assets')} (
                {processedAssets.length}件利用可能)
              </h4>
              <div className="space-y-4">
                {processedAssets.map((asset) => {
                  const isSelected = selectedAssets.find(
                    (a) => a.id === asset.id
                  );
                  const videoFrames =
                    asset.processingResult?.video_frames?.frames || [];
                  const bestThumbnails =
                    asset.processingResult?.video_frames?.best_thumbnails || [];

                  return (
                    <div
                      key={asset.id}
                      className={`border rounded-lg p-3 ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200'
                      }`}
                    >
                      <div className="flex items-center mb-2">
                        <CheckboxControl
                          checked={!!isSelected}
                          onChange={(checked) => {
                            // 即座にUIフィードバック
                            console.log(
                              `アセット選択: ${asset.name} - ${checked ? '選択' : '選択解除'}`
                            );
                            handleSelectAsset(asset);
                          }}
                          label=""
                          className="mr-2"
                        />
                        <div className="flex-1">
                          <span className="font-medium text-sm">
                            {asset.name}
                          </span>
                          <span className="text-xs text-gray-500 ml-2">
                            ({asset.type})
                          </span>
                          {/* 文字起こしの文字数を表示 */}
                          {asset.processingResult?.transcript && (
                            <span className="text-xs text-gray-600 ml-2">
                              📝 {asset.processingResult.transcript.length}
                              文字
                            </span>
                          )}
                          {isSelected && (
                            <span className="text-xs text-blue-600 ml-2">
                              ✓ {t('editor.article_generator_.selecting')}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* サムネイル選択（動画アセットの場合） */}
                      {(bestThumbnails.length > 0 ||
                        videoFrames.length > 0) && (
                        <div className="mt-3 pl-6">
                          <h5 className="text-xs font-medium text-gray-700 mb-2">
                            {t('editor.article_generator_.select_images')}
                            {!isSelected && (
                              <span className="text-red-500 ml-1">
                                (
                                {t(
                                  'editor.article_generator_.select_assets_first'
                                )}
                                )
                              </span>
                            )}
                          </h5>

                          {/* ベストサムネイル */}
                          {bestThumbnails.length > 0 && (
                            <div className="mb-3">
                              <h6 className="text-xs text-blue-700 mb-2 font-medium">
                                {t(
                                  'editor.article_generator_.recommended_thumbnail'
                                )}{' '}
                                ({bestThumbnails.length}
                                件)
                              </h6>
                              <div className="grid grid-cols-4 gap-3">
                                {bestThumbnails.map((thumbnail, index) => {
                                  const isThumbSelected = selectedThumbnails[
                                    asset.id
                                  ]?.find(
                                    (frame) => frame.s3_key === thumbnail.s3_key
                                  );
                                  return (
                                    <button
                                      key={`best-${index}`}
                                      type="button"
                                      disabled={!isSelected}
                                      className={`relative border-2 rounded-lg overflow-hidden transition-all duration-200 ${
                                        !isSelected
                                          ? 'opacity-50 cursor-not-allowed border-gray-200'
                                          : `cursor-pointer hover:scale-105 ${
                                              isThumbSelected
                                                ? 'border-blue-500 shadow-lg ring-2 ring-blue-200'
                                                : 'border-gray-200 hover:border-gray-300'
                                            }`
                                      }`}
                                      onClick={() =>
                                        isSelected &&
                                        handleSelectThumbnail(
                                          asset.id,
                                          thumbnail
                                        )
                                      }
                                      aria-label={`${t('editor.article_generator_.thumbnail_selection')}: ${thumbnail.time}秒`}
                                    >
                                      <div className="aspect-video bg-gray-100 relative">
                                        {thumbnailUrls[thumbnail.s3_key] ? (
                                          <img
                                            src={
                                              thumbnailUrls[thumbnail.s3_key]
                                            }
                                            alt={
                                              thumbnail.caption ||
                                              `サムネイル ${thumbnail.time}秒`
                                            }
                                            className="w-full h-full object-cover"
                                            loading="lazy"
                                          />
                                        ) : (
                                          <div className="flex items-center justify-center h-full">
                                            <Spinner className="w-4 h-4 mr-1" />
                                            <span className="text-xs">
                                              📷 {thumbnail.time}s
                                            </span>
                                          </div>
                                        )}
                                        {/* 時間表示 */}
                                        <div className="absolute bottom-1 right-1 bg-black bg-opacity-70 text-white text-xs px-1.5 py-0.5 rounded">
                                          {thumbnail.time}s
                                        </div>
                                        {/* 画像データ準備完了インジケーター */}
                                        {thumbnailBase64[thumbnail.s3_key] && (
                                          <div
                                            className="absolute bottom-1 left-1 w-2 h-2 bg-green-500 rounded-full border border-white"
                                            title="画像データ準備完了"
                                          />
                                        )}
                                      </div>
                                      {/* 選択チェックマーク */}
                                      {isThumbSelected && (
                                        <div className="absolute top-2 right-2 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center shadow-sm">
                                          <span className="text-white text-xs font-bold">
                                            ✓
                                          </span>
                                        </div>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* 全フレーム（最大4個まで表示） */}
                          {videoFrames.length > 0 && (
                            <div>
                              <h6 className="text-xs text-gray-700 mb-2 font-medium">
                                {t('editor.article_generator_.other_frames')} (
                                {Math.min(videoFrames.length, 4)}
                                件表示)
                              </h6>
                              <div className="grid grid-cols-4 gap-2">
                                {videoFrames.slice(0, 4).map((frame, index) => {
                                  const isFrameSelected = selectedThumbnails[
                                    asset.id
                                  ]?.find((f) => f.s3_key === frame.s3_key);
                                  return (
                                    <button
                                      key={`frame-${index}`}
                                      type="button"
                                      disabled={!isSelected}
                                      className={`relative border rounded-md overflow-hidden transition-all duration-200 ${
                                        !isSelected
                                          ? 'opacity-50 cursor-not-allowed border-gray-200'
                                          : `cursor-pointer hover:scale-110 ${
                                              isFrameSelected
                                                ? 'border-blue-500 shadow-md ring-1 ring-blue-200'
                                                : 'border-gray-200 hover:border-gray-300'
                                            }`
                                      }`}
                                      onClick={() =>
                                        isSelected &&
                                        handleSelectThumbnail(asset.id, frame)
                                      }
                                      aria-label={`${t('editor.article_generator_.frame_selection')}: ${frame.time}秒`}
                                    >
                                      <div className="aspect-video bg-gray-100 relative">
                                        {thumbnailUrls[frame.s3_key] ? (
                                          <img
                                            src={thumbnailUrls[frame.s3_key]}
                                            alt={
                                              frame.caption ||
                                              `フレーム ${frame.time}秒`
                                            }
                                            className="w-full h-full object-cover"
                                            loading="lazy"
                                          />
                                        ) : (
                                          <div className="flex items-center justify-center h-full">
                                            <Spinner className="w-2 h-2" />
                                          </div>
                                        )}
                                        {/* 時間表示（小さく） */}
                                        <div className="absolute bottom-0 right-0 bg-black bg-opacity-60 text-white text-xs px-1 py-0.5 rounded-tl text-xs leading-none">
                                          {frame.time}s
                                        </div>
                                        {/* 画像データ準備完了インジケーター（小さく） */}
                                        {thumbnailBase64[frame.s3_key] && (
                                          <div
                                            className="absolute bottom-0 left-0 w-1.5 h-1.5 bg-green-500 rounded-full border border-white"
                                            title="画像データ準備完了"
                                          />
                                        )}
                                      </div>
                                      {/* 選択チェックマーク（小さく） */}
                                      {isFrameSelected && (
                                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full flex items-center justify-center shadow-sm">
                                          <span className="text-white text-xs font-bold">
                                            ✓
                                          </span>
                                        </div>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 選択サマリー */}
              {selectedAssets.length > 0 && (
                <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
                  <div className="text-sm text-blue-700">
                    {t('editor.article_generator_.assets_selected', { number: selectedAssets.length })}
                    {Object.values(selectedThumbnails).flat().length > 0 && (
                      <span className="ml-2">
                        |{' '}
                        <strong>
                          {Object.values(selectedThumbnails).flat().length}
                        </strong>{' '}
                        {t('editor.article_generator_.images_selected')}
                      </span>
                    )}
                    {Object.keys(thumbnailBase64).length > 0 && (
                      <span className="ml-2">
                        | <strong>{Object.keys(thumbnailBase64).length}</strong>{' '}
                        {t('editor.article_generator_.images_ready')}
                      </span>
                    )}
                  </div>
                  {Object.values(selectedThumbnails).flat().length >
                    Object.keys(thumbnailBase64).length && (
                    <div className="text-xs text-blue-600 mt-1 flex items-center">
                      <Spinner className="w-3 h-3 mr-1" />
                      {t('editor.article_generator_.images_preparing')}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 生成ボタン */}
          <div className="flex justify-end">
            <Button
              variant="primary"
              onClick={handleGenerateArticle}
              disabled={!canGenerate}
              className="flex items-center"
            >
              {isLoading && <Spinner className="mr-2" />}
              {isLoading
                ? t('editor.article_generator_.generating')
                : t('editor.article_generator_.generate_with_assets')}
            </Button>
          </div>
        </div>
      </CardBody>
    </Card>
  );
};

export default ArticleGeneratorComponent;
