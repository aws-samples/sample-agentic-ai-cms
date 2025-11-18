/**
 * アセット管理のためのZustandベースフック
 */

import { create } from 'zustand';
import {
  deleteAsset as deleteAssetAPI,
  analyzeAsset as analyzeAssetAPI,
  listAssets,
  createAsset as createAssetAPI,
  updateAsset as updateAssetAPI,
} from '../api/apiClient';
import type { Asset, AssetGroup } from '@agentic-ai-cms/types';

export interface AssetState {
  // 状態
  assets: Asset[];
  assetGroups: AssetGroup[];
  selectedAsset: Asset | null;
  currentAssetGroupId: string | null;
  isLoading: boolean;
  error: string | null;

  // API連携アクション
  loadAssets: (assetGroupId: string) => Promise<Asset[]>;
  createAsset: (
    assetGroupId: string,
    assetData: Omit<Asset, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<Asset>;
  updateAssetAPI: (
    assetGroupId: string,
    assetId: string,
    updates: Partial<Asset>
  ) => Promise<void>;
  deleteAssetAPI: (assetGroupId: string, assetId: string) => Promise<void>;
  analyzeAssetAPI: (
    assetGroupId: string,
    assetId: string
  ) => Promise<{
    success: boolean;
    message: string;
    assetId: string;
    status: string;
  }>;

  // ローカル状態管理
  setAssets: (assets: Asset[]) => void;
  addAsset: (asset: Asset) => void;
  updateAsset: (id: string, updates: Partial<Asset>) => void;
  removeAsset: (id: string) => void;
  selectAsset: (asset: Asset | null) => void;

  // アセットグループ操作
  setAssetGroups: (groups: AssetGroup[]) => void;
  addAssetGroup: (group: AssetGroup) => void;
  updateAssetGroup: (id: string, updates: Partial<AssetGroup>) => void;
  removeAssetGroup: (id: string) => void;

  // ユーティリティ
  getAssetById: (id: string) => Asset | undefined;
  getAssetsByGroup: (groupId: string) => Asset[];
  clearError: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useAsset = create<AssetState>((set, get) => ({
  // 初期状態
  assets: [],
  assetGroups: [],
  selectedAsset: null,
  currentAssetGroupId: null,
  isLoading: false,
  error: null,

  // API連携アクション
  loadAssets: async (assetGroupId: string): Promise<Asset[]> => {
    try {
      set({ isLoading: true, error: null });
      console.log('Agentic AI CMS: アセットロード開始', { assetGroupId });
      const assets = await listAssets(assetGroupId);
      console.log('Agentic AI CMS: アセットロード完了', {
        assetGroupId,
        assetsCount: assets.length,
        assets: assets.map((a) => ({ id: a.id, name: a.name })),
      });
      set({
        assets,
        currentAssetGroupId: assetGroupId,
        isLoading: false,
      });
      return assets; // 直接結果を返す
    } catch (error) {
      console.error('Agentic AI CMS: アセットロードエラー', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to load assets',
        isLoading: false,
      });
      throw error;
    }
  },

  createAsset: async (
    assetGroupId: string,
    assetData: Omit<Asset, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    try {
      set({ isLoading: true, error: null });
      const newAsset = await createAssetAPI(assetGroupId, assetData);
      set((state) => ({
        assets: [...state.assets, newAsset],
        isLoading: false,
      }));
      return newAsset;
    } catch (error) {
      set({
        error:
          error instanceof Error ? error.message : 'Failed to create asset',
        isLoading: false,
      });
      throw error;
    }
  },

  updateAssetAPI: async (
    assetGroupId: string,
    assetId: string,
    updates: Partial<Asset>
  ) => {
    try {
      set({ isLoading: true, error: null });
      const updatedAsset = await updateAssetAPI(assetGroupId, assetId, updates);
      set((state) => ({
        assets: state.assets.map((asset) =>
          asset.id === assetId ? updatedAsset : asset
        ),
        selectedAsset:
          state.selectedAsset?.id === assetId
            ? updatedAsset
            : state.selectedAsset,
        isLoading: false,
      }));
    } catch (error) {
      set({
        error:
          error instanceof Error ? error.message : 'Failed to update asset',
        isLoading: false,
      });
      throw error;
    }
  },

  deleteAssetAPI: async (assetGroupId: string, assetId: string) => {
    try {
      set({ isLoading: true, error: null });
      await deleteAssetAPI(assetGroupId, assetId);
      set((state) => ({
        assets: state.assets.filter((asset) => asset.id !== assetId),
        selectedAsset:
          state.selectedAsset?.id === assetId ? null : state.selectedAsset,
        isLoading: false,
      }));
    } catch (error) {
      set({
        error:
          error instanceof Error ? error.message : 'Failed to delete asset',
        isLoading: false,
      });
      throw error;
    }
  },

  analyzeAssetAPI: async (assetGroupId: string, assetId: string) => {
    try {
      set({ isLoading: true, error: null });
      const result = await analyzeAssetAPI(assetGroupId, assetId);
      set({ isLoading: false });
      return result;
    } catch (error) {
      set({
        error:
          error instanceof Error ? error.message : 'Failed to analyze asset',
        isLoading: false,
      });
      throw error;
    }
  },

  // ローカル状態管理
  setAssets: (assets) => set({ assets }),

  addAsset: (asset) =>
    set((state) => ({
      assets: [...state.assets, asset],
    })),

  updateAsset: (id, updates) =>
    set((state) => ({
      assets: state.assets.map((asset) =>
        asset.id === id ? { ...asset, ...updates } : asset
      ),
      selectedAsset:
        state.selectedAsset?.id === id
          ? { ...state.selectedAsset, ...updates }
          : state.selectedAsset,
    })),

  removeAsset: (id) =>
    set((state) => ({
      assets: state.assets.filter((asset) => asset.id !== id),
      selectedAsset:
        state.selectedAsset?.id === id ? null : state.selectedAsset,
    })),

  selectAsset: (asset) => set({ selectedAsset: asset }),

  // アセットグループ操作
  setAssetGroups: (assetGroups) => set({ assetGroups }),

  addAssetGroup: (group) =>
    set((state) => ({
      assetGroups: [...state.assetGroups, group],
    })),

  updateAssetGroup: (id, updates) =>
    set((state) => ({
      assetGroups: state.assetGroups.map((group) =>
        group.id === id ? { ...group, ...updates } : group
      ),
    })),

  removeAssetGroup: (id) =>
    set((state) => ({
      assetGroups: state.assetGroups.filter((group) => group.id !== id),
    })),

  // ユーティリティ
  getAssetById: (id) => {
    const { assets } = get();
    return assets.find((asset) => asset.id === id);
  },

  getAssetsByGroup: (groupId) => {
    const { assets } = get();
    return assets.filter((asset) => asset.assetGroupId === groupId);
  },

  clearError: () => set({ error: null }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
}));
