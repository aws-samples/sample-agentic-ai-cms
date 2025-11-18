import { create } from 'zustand';
import { analyzeAsset, createApiClient } from '../api/apiClient';
import { useAsset } from './useAsset';
import { Asset } from '@agentic-ai-cms/types';

export interface UploadFile {
  file: File;
  id: string;
  name: string;
  size: number;
  type: string;
  status:
    | 'pending'
    | 'uploading'
    | 'uploaded'
    | 'processing'
    | 'completed'
    | 'error';
  progress?: number;
  error?: string;
  assetId?: string;
}

interface FileUploadState {
  uploadFiles: UploadFile[];
  isUploading: boolean;

  // Actions
  addFiles: (files: File[]) => UploadFile[];
  updateFileStatus: (
    id: string,
    status: UploadFile['status'],
    progress?: number,
    error?: string
  ) => void;
  clearCompletedFiles: () => void;
  validateFile: (file: File) => string | null;
  formatFileSize: (bytes: number) => string;
  setUploading: (uploading: boolean) => void;
}

const useFileUploadStore = create<FileUploadState>((set) => ({
  uploadFiles: [],
  isUploading: false,

  addFiles: (files: File[]) => {
    const newUploadFiles: UploadFile[] = files.map((file) => ({
      file,
      id: `${Date.now()}-${Math.random()}`,
      name: file.name,
      size: file.size,
      type: file.type,
      status: 'pending',
    }));

    set((state) => ({
      uploadFiles: [...state.uploadFiles, ...newUploadFiles],
    }));

    return newUploadFiles;
  },

  updateFileStatus: (
    id: string,
    status: UploadFile['status'],
    progress?: number,
    error?: string
  ) => {
    set((state) => ({
      uploadFiles: state.uploadFiles.map((file) =>
        file.id === id ? { ...file, status, progress, error } : file
      ),
    }));
  },

  clearCompletedFiles: () => {
    set((state) => ({
      uploadFiles: state.uploadFiles.filter(
        (file) => file.status !== 'completed'
      ),
    }));
  },

  validateFile: (file: File) => {
    const maxSize = 100 * 1024 * 1024; // 100MB
    const allowedTypes = [
      'audio/mpeg',
      'audio/wav',
      'audio/mp3',
      'video/mp4',
      'video/mov',
      'video/avi',
      'application/pdf',
      'text/plain',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];

    if (file.size > maxSize) {
      return 'ファイルサイズが100MBを超えています';
    }

    if (!allowedTypes.includes(file.type)) {
      return 'サポートされていないファイル形式です';
    }

    return null;
  },

  formatFileSize: (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  },

  setUploading: (uploading: boolean) => {
    set({ isUploading: uploading });
  },
}));

// 外部から使用するためのファクトリー関数
export const useFileUpload = (assetGroupId: string) => {
  const store = useFileUploadStore();
  const createAsset = useAsset((state) => state.createAsset);

  // assetGroupIdを含むアップロード関数
  const uploadSpecificFiles = async (files: UploadFile[]) => {
    if (files.length === 0) return;

    store.setUploading(true);

    try {
      for (const uploadFile of files) {
        await uploadToS3WithAssetGroup(
          uploadFile,
          store.updateFileStatus,
          createAsset,
          assetGroupId
        );
      }
    } finally {
      store.setUploading(false);
    }
  };

  return {
    ...store,
    uploadSpecificFiles,
  };
};

// assetGroupIdを含むS3アップロード処理
const uploadToS3WithAssetGroup = async (
  uploadFile: UploadFile,
  updateFileStatus: (
    id: string,
    status: UploadFile['status'],
    progress?: number,
    error?: string
  ) => void,
  createAsset: (
    assetGroupId: string,
    assetData: Omit<Asset, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<Asset>,
  assetGroupId: string
) => {
  const { file } = uploadFile;

  try {
    updateFileStatus(uploadFile.id, 'uploading', 0);

    const normalizedFileType =
      file.type === 'pdf' ? 'application/pdf' : file.type;

    console.log('Starting upload process:', {
      fileName: file.name,
      fileType: normalizedFileType,
      assetGroupId,
    });

    const client = await createApiClient();
    const response = (await client.request('/signed-url', 'post', {
      body: {
        fileName: file.name,
        fileType: normalizedFileType,
        assetGroupId,
      },
    })) as { signedUrl: string; s3Key: string };

    const { signedUrl, s3Key } = response;
    console.log('Got signed URL and S3 key:', { s3Key });

    const uploadResponse = await fetch(signedUrl, {
      method: 'PUT',
      body: file,
      headers: {
        'Content-Type': normalizedFileType,
      },
    });

    if (!uploadResponse.ok) {
      throw new Error(
        `Upload failed: ${uploadResponse.status} ${uploadResponse.statusText}`
      );
    }

    console.log('File uploaded to S3 successfully');
    updateFileStatus(uploadFile.id, 'uploaded', 100);

    const normalizedMimeType =
      uploadFile.type === 'pdf' ? 'application/pdf' : uploadFile.type;

    console.log('Creating asset with S3 key:', { s3Key, assetGroupId });
    const asset = await createAsset(assetGroupId, {
      assetGroupId,
      type: 'source',
      name: uploadFile.name,
      mimeType: normalizedMimeType,
      s3Key, // S3キーを追加
      status: 'pending', // ステータスをuploadedに変更
      metadata: {
        fileInfo: {
          fileSize: uploadFile.size,
        },
      },
    });

    if (!asset) {
      throw new Error('アセットの作成に失敗しました');
    }

    console.log('Asset created successfully:', {
      assetId: asset.id,
      s3Key: asset.s3Key,
    });
    updateFileStatus(uploadFile.id, 'processing');

    console.log('Starting asset analysis...');
    await analyzeAsset(assetGroupId, asset.id);
    updateFileStatus(uploadFile.id, 'completed');
    console.log('Upload and analysis completed successfully');
  } catch (error) {
    console.error('useFileUpload: Upload error:', error);
    updateFileStatus(
      uploadFile.id,
      'error',
      undefined,
      error instanceof Error
        ? error.message
        : 'アップロードエラーが発生しました'
    );
  }
};
