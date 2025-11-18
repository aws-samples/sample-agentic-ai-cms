/**
 * ダウンロードURL管理のためのZustandベースフック
 */

import { create } from 'zustand';
import { getDownloadSignedUrl } from '../api/apiClient';

export interface DownloadUrlCache {
  [s3Key: string]: {
    url: string;
    expiresAt: number;
  };
}

export interface DownloadUrlState {
  // 状態
  urlCache: DownloadUrlCache;
  loading: boolean;
  error: string | null;

  // アクション
  getSignedUrl: (s3Key: string) => Promise<string>;
  downloadFile: (s3Key: string, fileName: string) => Promise<void>;
  getFileAsBase64: (s3Key: string) => Promise<string>;
  clearCache: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useDownloadUrl = create<DownloadUrlState>((set, get) => ({
  // 初期状態
  urlCache: {},
  loading: false,
  error: null,

  // 署名付きURL取得
  getSignedUrl: async (s3Key: string) => {
    const { urlCache } = get();
    const now = Date.now();

    // キャッシュチェック
    const cached = urlCache[s3Key];
    if (cached && cached.expiresAt > now) {
      return cached.url;
    }

    set({ loading: true, error: null });

    try {
      console.log('Getting download signed URL for:', s3Key);
      const response = await getDownloadSignedUrl(s3Key);
      const { signedUrl } = response;
      const expiresAt = now + 3600000; // 1時間後

      // キャッシュに保存
      set((state) => ({
        urlCache: {
          ...state.urlCache,
          [s3Key]: { url: signedUrl, expiresAt },
        },
        loading: false,
      }));

      console.log('Successfully got signed URL for:', s3Key);
      return signedUrl;
    } catch (error) {
      console.error('Error getting signed URL:', error);
      const errorMessage =
        error instanceof Error ? error.message : 'URL取得に失敗しました';
      set({ error: errorMessage, loading: false });
      throw new Error(errorMessage);
    }
  },

  // ファイルダウンロード
  downloadFile: async (s3Key: string, fileName: string) => {
    try {
      const url = await get().getSignedUrl(s3Key);

      // ブラウザ環境でのみダウンロード実行
      if (typeof window !== 'undefined' && window.document) {
        const link = window.document.createElement('a');
        link.href = url;
        link.download = fileName;
        window.document.body.appendChild(link);
        link.click();
        window.document.body.removeChild(link);
      } else {
        throw new Error('ブラウザ環境でのみダウンロード可能です');
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'ダウンロードに失敗しました';
      set({ error: errorMessage });
      throw new Error(errorMessage);
    }
  },

  // Base64形式でファイル取得
  getFileAsBase64: async (s3Key: string) => {
    try {
      console.log('Getting file as Base64 for:', s3Key);
      const url = await get().getSignedUrl(s3Key);

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const blob = await response.blob();
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          const base64Data = result.split(',')[1]; // data:... プレフィックスを除去
          console.log(
            'Successfully converted to Base64, length:',
            base64Data.length
          );
          resolve(base64Data);
        };
        reader.onerror = (error) => {
          console.error('FileReader error:', error);
          reject(error);
        };
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('Error getting file as Base64:', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Base64変換に失敗しました';
      set({ error: errorMessage });
      throw new Error(errorMessage);
    }
  },

  // キャッシュ管理
  clearCache: () => set({ urlCache: {} }),

  // ユーティリティ
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
}));
