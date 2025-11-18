/**
 * 設定情報を管理するカスタムフック
 */

import { create } from 'zustand';
import { AppSettings, DEFAULT_SETTINGS } from '../types/settings';
import { getSettingsApi } from '../api/settingsApi';

export interface SettingsState {
  settings: AppSettings;
  isLoading: boolean;
  error: string | null;
  // ゲッター
  apiEndpoint: string;
  // メソッド
  updateSettings: (settings: Partial<AppSettings>) => void;
  resetSettings: () => void;
  loadSettings: () => Promise<void>;
  saveSettings: (settings: AppSettings) => Promise<void>;
}

// 設定APIのインスタンスを取得
const settingsApi = getSettingsApi();

export const useSettings = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  isLoading: false,
  error: null,

  // apiEndpointのゲッター
  get apiEndpoint() {
    return get().settings.apiUrl || '';
  },

  updateSettings: (newSettings) =>
    set((state) => ({
      settings: { ...state.settings, ...newSettings },
    })),

  resetSettings: () =>
    set({
      settings: DEFAULT_SETTINGS,
      isLoading: false,
      error: null,
    }),

  loadSettings: async () => {
    try {
      console.log('loadSettings try');
      set({ isLoading: true, error: null });
      const data = await settingsApi.fetchSettings();
      console.log('loadSettings', data);
      set({
        settings: {
          apiKey: data.apiKey || '',
          apiUrl: data.apiUrl || '',
          authType: data.authType || 'cognito',
          cognitoSettings: data.cognitoSettings,
          agentCoreRuntimeArn: data.agentCoreRuntimeArn,
        },
      });
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : '予期せぬエラーが発生しました。',
        settings: DEFAULT_SETTINGS,
      });
    } finally {
      set({ isLoading: false });
    }
  },

  saveSettings: async (settings: AppSettings) => {
    try {
      console.log('saveSettings', settings);
      set({ isLoading: true, error: null });
      await settingsApi.saveSettings({
        apiKey: settings.apiKey,
        apiUrl: settings.apiUrl,
        authType: settings.authType,
        cognitoSettings: settings.cognitoSettings,
        agentCoreRuntimeArn: settings.agentCoreRuntimeArn,
      });
      set({
        settings: {
          apiKey: settings.apiKey,
          apiUrl: settings.apiUrl,
          authType: settings.authType,
          cognitoSettings: settings.cognitoSettings,
          agentCoreRuntimeArn: settings.agentCoreRuntimeArn,
        },
      });
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : '予期せぬエラーが発生しました。',
      });
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },
}));
