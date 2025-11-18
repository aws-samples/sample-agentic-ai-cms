/**
 * アセットグループ管理のためのZustandベースフック
 */

import { create } from 'zustand';
import {
  listAssetGroups,
  createAssetGroup as createAssetGroupAPI,
  updateAssetGroup as updateAssetGroupAPI,
  deleteAssetGroup as deleteAssetGroupAPI,
} from '../api/apiClient';
import type { AssetGroup } from '@agentic-ai-cms/types';

interface AssetGroupState {
  assetGroups: AssetGroup[];
  selectedGroup: AssetGroup | null;
  loading: boolean;
  error: string | null;
  lastRefresh: Date | null;

  // API連携アクション
  loadAssetGroups: () => Promise<void>;
  createAssetGroup: (name: string, description?: string) => Promise<AssetGroup>;
  updateAssetGroup: (id: string, updates: Partial<AssetGroup>) => Promise<void>;
  deleteAssetGroup: (id: string) => Promise<void>;

  // ローカル状態管理
  setAssetGroups: (groups: AssetGroup[]) => void;
  addAssetGroup: (group: AssetGroup) => void;
  updateAssetGroupLocal: (id: string, updates: Partial<AssetGroup>) => void;
  removeAssetGroup: (id: string) => void;
  selectGroup: (group: AssetGroup | null) => void;
  getGroupById: (id: string) => AssetGroup | undefined;
  clearError: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useAssetGroup = create<AssetGroupState>((set, get) => ({
  // 初期状態
  assetGroups: [],
  selectedGroup: null,
  loading: false,
  error: null,
  lastRefresh: null,

  // API連携アクション
  loadAssetGroups: async () => {
    try {
      set({ loading: true, error: null });
      const groups = await listAssetGroups();
      set({
        assetGroups: groups,
        loading: false,
        lastRefresh: new Date(),
      });
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : 'Failed to load asset groups',
        loading: false,
      });
    }
  },

  createAssetGroup: async (name: string, description?: string) => {
    try {
      set({ loading: true, error: null });
      const newGroup = await createAssetGroupAPI(name, description);
      set((state) => ({
        assetGroups: [...state.assetGroups, newGroup],
        loading: false,
        lastRefresh: new Date(),
      }));
      return newGroup;
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : 'Failed to create asset group',
        loading: false,
      });
      throw error;
    }
  },

  updateAssetGroup: async (id: string, updates: Partial<AssetGroup>) => {
    try {
      set({ loading: true, error: null });
      const updatedGroup = await updateAssetGroupAPI(id, updates);
      set((state) => ({
        assetGroups: state.assetGroups.map((group) =>
          group.id === id ? updatedGroup : group
        ),
        selectedGroup:
          state.selectedGroup?.id === id ? updatedGroup : state.selectedGroup,
        loading: false,
        lastRefresh: new Date(),
      }));
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : 'Failed to update asset group',
        loading: false,
      });
      throw error;
    }
  },

  deleteAssetGroup: async (id: string) => {
    try {
      set({ loading: true, error: null });
      await deleteAssetGroupAPI(id);
      set((state) => ({
        assetGroups: state.assetGroups.filter((group) => group.id !== id),
        selectedGroup:
          state.selectedGroup?.id === id ? null : state.selectedGroup,
        loading: false,
        lastRefresh: new Date(),
      }));
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : 'Failed to delete asset group',
        loading: false,
      });
      throw error;
    }
  },

  // ローカル状態管理
  setAssetGroups: (assetGroups) =>
    set({
      assetGroups,
      lastRefresh: new Date(),
    }),

  addAssetGroup: (group) =>
    set((state) => ({
      assetGroups: [...state.assetGroups, group],
      lastRefresh: new Date(),
    })),

  updateAssetGroupLocal: (id, updates) =>
    set((state) => ({
      assetGroups: state.assetGroups.map((group) =>
        group.id === id
          ? { ...group, ...updates, updatedAt: new Date().toISOString() }
          : group
      ),
      selectedGroup:
        state.selectedGroup?.id === id
          ? {
              ...state.selectedGroup,
              ...updates,
              updatedAt: new Date().toISOString(),
            }
          : state.selectedGroup,
      lastRefresh: new Date(),
    })),

  removeAssetGroup: (id) =>
    set((state) => ({
      assetGroups: state.assetGroups.filter((group) => group.id !== id),
      selectedGroup:
        state.selectedGroup?.id === id ? null : state.selectedGroup,
      lastRefresh: new Date(),
    })),

  selectGroup: (group) => set({ selectedGroup: group }),

  getGroupById: (id) => {
    const { assetGroups } = get();
    return assetGroups.find((group) => group.id === id);
  },

  // ユーティリティ
  clearError: () => set({ error: null }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
}));
