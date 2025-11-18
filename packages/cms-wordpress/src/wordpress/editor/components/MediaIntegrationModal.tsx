import { useState, useCallback } from '@wordpress/element';
import { Button, TextareaControl } from '@wordpress/components';
import { PiFileArrowUp, PiTrash } from 'react-icons/pi';
import { useAssetGroup } from '@agentic-ai-cms/cms-core/hooks/useAssetGroup';
import { useAsset } from '@agentic-ai-cms/cms-core/hooks/useAsset';
import { useFileUpload } from '@agentic-ai-cms/cms-core/hooks/useFileUpload';
import { AssetGroup, Asset } from '@agentic-ai-cms/types';
import { useTranslation } from 'react-i18next';

export const MediaIntegrationModal = () => {
  const { t } = useTranslation();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [currentAssetGroup, setCurrentAssetGroup] = useState<AssetGroup | null>(
    null
  );
  const [currentAsset] = useState<Asset | null>(null);
  const [customPrompt, setCustomPrompt] = useState('');

  const createAssetGroup = useAssetGroup((state) => state.createAssetGroup);
  const assetGroupLoading = useAssetGroup((state) => state.loading);
  const assetLoading = useAsset((state) => state.isLoading);
  const { uploadFiles, isUploading, addFiles, uploadSpecificFiles } =
    useFileUpload(currentAssetGroup?.id || '');

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setSelectedFiles((prev) => [...prev, ...files]);
    setUploadError(null);
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = useCallback(async () => {
    if (!selectedFiles.length) {
      return;
    }

    setUploadError(null);

    try {
      // 1. アセットグループの作成
      const assetGroup = await createAssetGroup(
        t('editor.media_integration_.media_asset_group'),
        t('editor.media_integration_.media_file_generated_asset_group')
      );
      if (!assetGroup) {
        return;
      }
      setCurrentAssetGroup(assetGroup);

      // 2. ファイルをアップロード用に追加
      addFiles(selectedFiles);

      // 3. ファイルをアップロード
      try {
        await uploadSpecificFiles(uploadFiles);
        // アップロード完了後、最新のアセットを設定
        // TODO: アップロード完了後のアセット取得ロジックを実装
      } catch (error) {
        console.error('File upload error:', error);
      }

      // 4. クリーンアップ
      setSelectedFiles([]);
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : '予期せぬエラーが発生しました'
      );
    }
  }, [
    selectedFiles,
    createAssetGroup,
    addFiles,
    uploadSpecificFiles,
    uploadFiles,
    t,
  ]);

  const handleRegenerate = useCallback(async () => {
    if (!currentAsset) {
      return;
    }
    // TODO: 記事再生成機能の実装
    console.log('Regenerate article for asset:', currentAsset);
  }, [currentAsset]);

  const isLoading = assetGroupLoading || assetLoading || isUploading;

  return (
    <div className="agentic-ai-cms-media-integration">
      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
        <input
          type="file"
          id="file-upload"
          className="hidden"
          multiple
          accept="audio/*,video/*,.pdf,.doc,.docx,.txt"
          onChange={handleFileChange}
          disabled={isLoading}
        />
        <label
          htmlFor="file-upload"
          className={`cursor-pointer hover:text-blue-500 ${
            isLoading ? 'opacity-50' : ''
          }`}
        >
          <PiFileArrowUp className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <span className="text-sm text-gray-600">
            {t('editor.media_integration_.file_select_or_drag_drop')}
          </span>
          <p className="text-xs text-gray-500 mt-2">
            {t('editor.media_integration_.supported_formats')}
          </p>
        </label>
      </div>

      {selectedFiles.length > 0 && (
        <div className="mt-4 space-y-2">
          {selectedFiles.map((file, index) => (
            <div
              key={index}
              className="flex items-center justify-between bg-gray-50 p-2 rounded"
            >
              <span className="text-sm truncate flex-1 mr-2">{file.name}</span>
              <Button
                variant="tertiary"
                onClick={() => handleRemoveFile(index)}
                icon={<PiTrash />}
                disabled={isLoading}
              />
            </div>
          ))}
          <div className="flex justify-end mt-4">
            <Button
              variant="primary"
              onClick={handleUpload}
              disabled={isLoading}
              isBusy={isLoading}
            >
              {isLoading
                ? t('editor.media_integration_.uploading')
                : t('editor.media_integration_.upload')}
            </Button>
          </div>
        </div>
      )}

      {/* 処理状態の表示 */}
      {currentAsset && (
        <div className="mt-6 space-y-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-medium mb-2">
              {t('editor.media_integration_.processing_status')}
            </h3>
            <div className="space-y-2">
              {currentAsset.type === 'audio' &&
                currentAsset.metadata?.transcription && (
                  <div>
                    <h4 className="font-medium">
                      {t('editor.media_integration_.transcription')}
                    </h4>
                    <pre className="bg-white p-2 rounded text-sm">
                      {String(currentAsset.metadata.transcription)}
                    </pre>
                  </div>
                )}
              {currentAsset.metadata?.analysis && (
                <div>
                  <h4 className="font-medium">
                    {t('editor.media_integration_.analysis_results')}
                  </h4>
                  <pre className="bg-white p-2 rounded text-sm">
                    {String(currentAsset.metadata.analysis)}
                  </pre>
                </div>
              )}
              {currentAsset.content && (
                <div>
                  <h4 className="font-medium">
                    {t('editor.media_integration_.generated_article')}
                  </h4>
                  <div className="bg-white p-2 rounded">
                    <h5 className="font-medium">{currentAsset.name}</h5>
                    <p className="text-sm whitespace-pre-wrap">
                      {currentAsset.content}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 記事再生成フォーム */}
          {currentAsset.content && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-lg font-medium mb-2">
                {t('editor.media_integration_.regenerate_article')}
              </h3>
              <TextareaControl
                label={t('editor.media_integration_.custom_prompt')}
                help={t('editor.media_integration_.default_prompt_placeholder')}
                value={customPrompt}
                onChange={setCustomPrompt}
              />
              <Button
                variant="primary"
                onClick={handleRegenerate}
                disabled={isLoading}
                isBusy={isLoading}
              >
                {t('editor.media_integration_.regenerate_article_action')}
              </Button>
            </div>
          )}
        </div>
      )}

      {uploadError && (
        <div className="mt-4 p-3 bg-red-100 text-red-700 rounded-md text-sm">
          {uploadError}
        </div>
      )}
    </div>
  );
};
