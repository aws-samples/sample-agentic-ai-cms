import React, { useRef, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, CardBody, Spinner, Notice } from '@wordpress/components';
import { useFileUpload } from '@agentic-ai-cms/cms-core/hooks/useFileUpload';
import { useSettings } from '@agentic-ai-cms/cms-core/hooks/useSettings';
import { AssetUploadSectionProps } from '../types';

const AssetUploadSection: React.FC<AssetUploadSectionProps> = ({
  assetGroupId,
}) => {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const { settings } = useSettings();
  const {
    addFiles,
    isUploading,
    uploadSpecificFiles,
    uploadFiles,
    validateFile,
    formatFileSize,
    clearCompletedFiles,
  } = useFileUpload(assetGroupId);

  // API設定の確認
  useEffect(() => {
    console.log('AssetUploadSection: Checking API settings:', {
      apiUrl: settings.apiUrl,
      assetGroupId,
      assetGroupIdType: typeof assetGroupId,
      assetGroupIdValue: JSON.stringify(assetGroupId),
    });

    if (!settings.apiUrl) {
      console.error('AssetUploadSection: API URL is not configured');
      setUploadError(
        'API URLが設定されていません。設定ページでAPIの設定を確認してください。'
      );
    } else if (!assetGroupId || assetGroupId.trim() === '') {
      console.error(
        'AssetUploadSection: Asset Group ID is not provided or empty:',
        assetGroupId
      );
      setUploadError('アセットグループが選択されていません。');
    } else {
      setUploadError(null);
    }
  }, [settings.apiUrl, assetGroupId]);

  // uploadFiles状態の変化を監視
  useEffect(() => {
    console.log('AssetUploadSection: uploadFiles state changed:', {
      count: uploadFiles.length,
      files: uploadFiles.map((f: any) => ({ name: f.name, status: f.status })),
    });
  }, [uploadFiles]);

  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  // ステータスに応じたクラス名を取得する関数
  const getStatusClassName = (status: string): string => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'error':
        return 'bg-red-100 text-red-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    console.log('AssetUploadSection: handleFileChange called');

    // 最初にイベントの処理を停止
    event.preventDefault();
    event.stopPropagation();

    const files = event.target.files;
    if (!files || files.length === 0) {
      console.log('AssetUploadSection: No files selected');
      return;
    }

    console.log('AssetUploadSection: Files selected:', files.length);
    console.log('AssetUploadSection: AssetGroupId:', assetGroupId);

    // API設定の再確認
    if (!settings.apiUrl || !assetGroupId || assetGroupId.trim() === '') {
      console.error('AssetUploadSection: Missing required settings for upload');
      setUploadError(
        'アップロードに必要な設定が不足しています。設定を確認してください。'
      );
      return;
    }

    // アップロードエラーをクリア
    setUploadError(null);

    try {
      // ファイルバリデーション
      const invalidFiles: string[] = [];
      const validFiles: File[] = [];

      Array.from(files).forEach((file: File) => {
        console.log(
          'AssetUploadSection: Validating file:',
          file.name,
          file.type,
          file.size
        );
        const validationError = validateFile(file);
        if (validationError) {
          invalidFiles.push(`${file.name}: ${validationError}`);
        } else {
          validFiles.push(file);
        }
      });

      if (invalidFiles.length > 0) {
        console.error('AssetUploadSection: Invalid files:', invalidFiles);
        setUploadError(`無効なファイル: ${invalidFiles.join(', ')}`);
        return;
      }

      if (validFiles.length > 0) {
        console.log(
          'AssetUploadSection: Valid files:',
          validFiles.map((f) => f.name)
        );

        // ファイルを追加
        console.log('AssetUploadSection: Adding files...');
        const uploadFileItems = addFiles(validFiles);
        console.log('AssetUploadSection: Files added:', uploadFileItems.length);
        console.log(
          'AssetUploadSection: Current uploadFiles state:',
          uploadFiles.length
        );

        // 少し待ってから状態を確認（React状態更新の非同期性対応）
        setTimeout(() => {
          console.log(
            'AssetUploadSection: uploadFiles after addFiles:',
            uploadFiles.length
          );
        }, 100);

        // addFilesの戻り値を使用してアップロードを開始
        console.log(
          'AssetUploadSection: Starting upload with specific files...'
        );
        setTimeout(async () => {
          try {
            await uploadSpecificFiles(uploadFileItems);
            console.log('AssetUploadSection: Upload completed');

            // アップロード完了後、完了したファイルをクリア（5秒後）
            setTimeout(() => {
              clearCompletedFiles();
              console.log('AssetUploadSection: Completed files cleared');
            }, 5000);
          } catch (error) {
            console.error('AssetUploadSection: Upload failed:', error);
            setUploadError(
              error instanceof Error
                ? error.message
                : 'アップロードに失敗しました'
            );
          }
        }, 200); // 状態更新後にアップロード開始
      }
    } catch (error) {
      console.error('AssetUploadSection: Upload error:', error);
      setUploadError(
        error instanceof Error
          ? error.message
          : 'アップロードエラーが発生しました'
      );
    }

    // ファイル入力をリセット
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // ボタンクリックイベントのハンドラー
  const handleButtonClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    console.log('AssetUploadSection: Button clicked');
    event.preventDefault();
    event.stopPropagation();
    handleFileSelect();
  };

  const canUpload =
    settings.apiUrl && assetGroupId && assetGroupId.trim() !== '';

  // コンテナのイベントハンドリング（フォーム送信防止）
  const handleContainerSubmit = (event: React.FormEvent) => {
    console.log('AssetUploadSection: Container form submit prevented');
    event.preventDefault();
    event.stopPropagation();
    return false;
  };

  return (
    <Card>
      <CardBody>
        <form className="text-center py-6" onSubmit={handleContainerSubmit}>
          <div className="mb-4">
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {t('editor.asset_upload_section.upload_file')}
            </h3>
            <p className="text-sm text-gray-600">
              {t('editor.asset_upload_section.supported_file_types')}
            </p>
          </div>

          {/* エラー表示 */}
          {uploadError && (
            <Notice
              status="error"
              isDismissible
              onDismiss={() => setUploadError(null)}
              className="mb-4"
            >
              {uploadError}
            </Notice>
          )}

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".mp3,.wav,.mp4,.mov,.avi,.pdf,.txt,.doc,.docx"
            onChange={handleFileChange}
            className="hidden"
          />

          <Button
            variant="primary"
            onClick={handleButtonClick}
            disabled={isUploading || !canUpload}
            className="bg-orange-500 hover:bg-orange-600 border-orange-500"
            type="button"
          >
            {isUploading ? (
              <>
                <Spinner />
                {t('editor.asset_upload_section.uploading')}
              </>
            ) : (
              t('editor.asset_upload_section.select_file')
            )}
          </Button>

          {!canUpload && (
            <div className="mt-2 text-xs text-red-600">
              {!settings.apiUrl &&
                t('editor.asset_upload_section.error_no_api_url')}
              {(!assetGroupId || assetGroupId.trim() === '') &&
                t('editor.asset_upload_section.error_no_asset_group')}
            </div>
          )}

          <div className="mt-4 text-xs text-gray-500">
            {t('editor.asset_upload_section.supported_formats')}
          </div>

          {/* アップロード状況の表示 */}
          {uploadFiles.length > 0 && (
            <div className="mt-4 space-y-2">
              <h4 className="text-sm font-medium text-gray-700">
                {t('editor.asset_upload_section.upload_status')} (
                {uploadFiles.length}件)
              </h4>

              {uploadFiles.map((uploadFile: any) => (
                <div
                  key={uploadFile.id}
                  className="bg-gray-50 p-2 rounded text-left"
                >
                  <div className="flex justify-between items-center text-sm">
                    <span className="truncate flex-1">
                      {uploadFile.name} ({formatFileSize(uploadFile.size)})
                    </span>
                    <span
                      className={`px-2 py-1 rounded text-xs ${getStatusClassName(uploadFile.status)}`}
                    >
                      {uploadFile.status === 'pending' &&
                        t('editor.asset_upload_section.status_pending')}
                      {uploadFile.status === 'uploading' &&
                        t('editor.asset_upload_section.status_uploading')}
                      {uploadFile.status === 'uploaded' &&
                        t('editor.asset_upload_section.status_complete')}
                      {uploadFile.status === 'processing' &&
                        t('editor.asset_upload_section.status_processing')}
                      {uploadFile.status === 'completed' &&
                        t('editor.asset_upload_section.status_success')}
                      {uploadFile.status === 'error' &&
                        t('editor.asset_upload_section.status_error')}
                    </span>
                  </div>
                  {uploadFile.error && (
                    <div className="text-xs text-red-600 mt-1">
                      {uploadFile.error}
                    </div>
                  )}
                  {uploadFile.progress !== undefined &&
                    uploadFile.status === 'uploading' && (
                      <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                        <div
                          className="bg-orange-500 h-2 rounded-full transition-all duration-300"
                          style={{
                            width: `${uploadFile.progress}%`,
                          }}
                        />
                      </div>
                    )}
                </div>
              ))}
            </div>
          )}
        </form>
      </CardBody>
    </Card>
  );
};

export default AssetUploadSection;
