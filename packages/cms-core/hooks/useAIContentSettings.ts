/**
 * AI Content設定を管理するカスタムフック
 */

import { create } from 'zustand';
import { createApiClient } from '../api/apiClient';
import {
  AIContentSettings,
  StyleSetting,
  PromptSetting,
  Language,
} from '@agentic-ai-cms/types';
import {
  createDefaultPrompts,
  createDefaultStyles,
} from '../prompts/contentPrompts';
import { v4 as uuidv4 } from 'uuid';

// APIクライアントの取得
const getClient = async () => {
  return await createApiClient();
};

// 有効なアイテムのみを取得するインターフェイス
export interface EnabledAIContentSettings {
  styles: StyleSetting[];
  prompts: PromptSetting[];
}

export interface AIContentState {
  // 状態
  aiContentSettings: AIContentSettings;
  isLoading: boolean;
  error: string | null;

  // メソッド
  loadAIContentSettings: () => Promise<void>;
  getEnabledSettings: () => EnabledAIContentSettings;

  // スタイル関連
  addStyle: (
    style: Omit<StyleSetting, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<StyleSetting>;
  updateStyle: (style: StyleSetting) => Promise<StyleSetting>;
  deleteStyle: (styleId: string) => Promise<void>;
  toggleStyleEnabled: (styleId: string, enabled: boolean) => Promise<void>;
  copyDefaultStyle: (styleId: string) => Promise<StyleSetting>;

  // プロンプト関連
  addPrompt: (
    prompt: Omit<PromptSetting, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<PromptSetting>;
  updatePrompt: (prompt: PromptSetting) => Promise<PromptSetting>;
  deletePrompt: (promptId: string) => Promise<void>;
  togglePromptEnabled: (promptId: string, enabled: boolean) => Promise<void>;
  updatePromptOrder: (promptId: string, order: number) => Promise<void>;
  copyDefaultPrompt: (promptId: string) => Promise<PromptSetting>;
}

// Persist用の設定
// interface PersistedSettings {
//   defaultStyleStates: { [key: string]: boolean };
//   defaultPromptStates: { [key: string]: boolean };
// }

export const useAIContentSettings = create<AIContentState>((set, get) => ({
  aiContentSettings: {
    id: 'default',
    name: 'Default Settings',
    modelId: 'global.anthropic.claude-haiku-4-5-20251001-v1:0',
    temperature: 0.7,
    maxTokens: 8192,
    styles: [],
    prompts: [],
    defaultStyles: createDefaultStyles(),
    defaultPrompts: createDefaultPrompts(),
  },
  isLoading: false,
  error: null,

  // 有効なアイテムのみを取得
  getEnabledSettings: () => {
    const state = get();
    const {
      styles = [],
      prompts = [],
      defaultStyles = [],
      defaultPrompts = [],
    } = state.aiContentSettings;

    console.log('Current State in getEnabledSettings:', {
      styles,
      prompts,
      defaultStyles,
      defaultPrompts,
    });

    const enabledSettings = {
      styles: [...defaultStyles, ...styles].filter((style) => style.enabled),
      prompts: [...defaultPrompts, ...prompts].filter(
        (prompt) => prompt.enabled
      ),
    };

    console.log('Enabled Settings:', enabledSettings);

    return enabledSettings;
  },

  // AI Content設定の読み込み
  loadAIContentSettings: async () => {
    try {
      set({ isLoading: true, error: null });

      // デフォルト設定を生成
      const defaultStyles = createDefaultStyles();
      const defaultPrompts = createDefaultPrompts();

      // ローカルストレージから有効/無効状態を読み込む
      const persistedState = get() as {
        defaultStyleStates?: { [key: string]: boolean };
        defaultPromptStates?: { [key: string]: boolean };
      };
      const defaultStyleStates = persistedState.defaultStyleStates || {};
      const defaultPromptStates = persistedState.defaultPromptStates || {};

      // デフォルトアイテムの有効/無効状態を設定
      const defaultStylesWithState = defaultStyles.map((style) => ({
        ...style,
        enabled: defaultStyleStates[style.id] ?? true, // デフォルトは有効
      }));

      const defaultPromptsWithState = defaultPrompts.map((prompt) => ({
        ...prompt,
        enabled: defaultPromptStates[prompt.id] ?? true, // デフォルトは有効
      }));

      const client = await getClient();
      try {
        // APIからデータを取得
        const data = await client.getAIContentSettings();
        console.log('API Response:', data);

        // データの整形（必要に応じて）
        const formattedData: AIContentSettings = {
          styles:
            data.styles
              ?.filter((style) => !style.isDefault)
              ?.map((style) => ({
                ...style,
                language: style.language as Language,
              })) || [],
          prompts: data.prompts?.filter((prompt) => !prompt.isDefault) || [],
          defaultStyles: defaultStylesWithState,
          defaultPrompts: defaultPromptsWithState,
        };

        console.log('Formatted Data:', formattedData);

        set({ aiContentSettings: formattedData });
      } catch (error) {
        console.warn(
          'APIからの読み込みに失敗しました。デフォルト値を使用します。',
          error
        );
        // デフォルト値を設定
        set({
          aiContentSettings: {
            styles: [],
            prompts: [],
            defaultStyles: defaultStylesWithState,
            defaultPrompts: defaultPromptsWithState,
          },
        });
      }
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : '予期せぬエラーが発生しました。',
      });
    } finally {
      set({ isLoading: false });
    }
  },

  // スタイルの追加
  addStyle: async (styleData) => {
    try {
      set({ isLoading: true, error: null });

      const client = await getClient();
      const newStyle: StyleSetting = {
        ...styleData,
        id: `style-${uuidv4()}`,
        enabled: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const style = await client.addStyle(newStyle);
      const styleWithLanguage = {
        ...style,
        language: style.language as Language,
      };

      // 状態を更新
      set((state) => {
        const currentStyles = state.aiContentSettings.styles || [];
        const updatedStyles = [
          ...currentStyles,
          styleWithLanguage,
        ] as StyleSetting[];
        return {
          ...state,
          aiContentSettings: {
            ...state.aiContentSettings,
            styles: updatedStyles,
          },
        };
      });

      return styleWithLanguage;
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

  // スタイルの更新
  updateStyle: async (style) => {
    try {
      set({ isLoading: true, error: null });

      // デフォルトスタイルの場合は、ローカルのデフォルトスタイルのみを更新
      if (style.isDefault) {
        const updatedStyle = {
          ...style,
          updatedAt: new Date().toISOString(),
        };

        // 状態を更新
        set((state) => ({
          ...state,
          aiContentSettings: {
            ...state.aiContentSettings,
            defaultStyles: (state.aiContentSettings.defaultStyles || []).map(
              (s) => (s.id === updatedStyle.id ? updatedStyle : s)
            ),
          },
        }));

        return updatedStyle;
      }

      // カスタムスタイルの場合はAPIを呼び出す
      const client = await getClient();
      const updatedStyle = await client.updateStyle(style.id, {
        ...style,
        updatedAt: new Date().toISOString(),
      });
      const styleWithLanguage = {
        ...updatedStyle,
        language: updatedStyle.language as Language,
      };

      // 状態を更新
      set((state) => {
        const currentStyles = state.aiContentSettings.styles || [];
        const updatedStyles = currentStyles.map((s) =>
          s.id === updatedStyle.id ? styleWithLanguage : s
        ) as StyleSetting[];

        return {
          ...state,
          aiContentSettings: {
            ...state.aiContentSettings,
            styles: updatedStyles,
          },
        };
      });

      return styleWithLanguage;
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

  // スタイルの削除
  deleteStyle: async (styleId) => {
    try {
      set({ isLoading: true, error: null });

      // デフォルトスタイルの場合は削除できない
      const { aiContentSettings } = get();
      const defaultStyle = (aiContentSettings.defaultStyles || []).find(
        (s) => s.id === styleId
      );

      if (defaultStyle) {
        throw new Error('デフォルトスタイルは削除できません。');
      }

      const client = await getClient();
      await client.deleteStyle(styleId);

      // 状態を更新
      set((state) => ({
        ...state,
        aiContentSettings: {
          ...state.aiContentSettings,
          styles: (state.aiContentSettings.styles || []).filter(
            (s) => s.id !== styleId
          ),
        },
      }));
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

  // スタイルの有効/無効切り替え
  toggleStyleEnabled: async (styleId, enabled) => {
    try {
      const { aiContentSettings } = get();

      // デフォルトスタイルの場合
      const defaultStyleIndex = (
        aiContentSettings.defaultStyles || []
      ).findIndex((s) => s.id === styleId);

      if (defaultStyleIndex !== -1) {
        // デフォルトスタイルを更新（ローカルのみ）
        set((state) => {
          const defaultStyles = [
            ...(state.aiContentSettings.defaultStyles || []),
          ];
          defaultStyles[defaultStyleIndex] = {
            ...defaultStyles[defaultStyleIndex],
            enabled,
            updatedAt: new Date().toISOString(),
          };
          return {
            ...state,
            aiContentSettings: {
              ...state.aiContentSettings,
              defaultStyles,
            },
          };
        });
        return;
      }

      // カスタムスタイルの場合
      const currentStyles = aiContentSettings.styles || [];
      const customStyleIndex = currentStyles.findIndex((s) => s.id === styleId);

      if (customStyleIndex !== -1) {
        const style = currentStyles[customStyleIndex];
        const client = await getClient();

        // バックエンドに個別更新
        const updatedStyle = await client.updateStyle(styleId, {
          ...style,
          enabled,
          updatedAt: new Date().toISOString(),
        });

        const styleWithLanguage = {
          ...updatedStyle,
          language: updatedStyle.language as Language,
        };

        // フロントエンドキャッシュを更新
        set((state) => {
          const stateStyles = state.aiContentSettings.styles || [];
          const updatedStyles = stateStyles.map((s) =>
            s.id === styleId ? styleWithLanguage : s
          ) as StyleSetting[];

          return {
            ...state,
            aiContentSettings: {
              ...state.aiContentSettings,
              styles: updatedStyles,
            },
          };
        });
      }
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : '予期せぬエラーが発生しました。',
      });
      throw error;
    }
  },

  // デフォルトスタイルをコピーしてカスタムスタイルとして追加
  copyDefaultStyle: async (styleId) => {
    try {
      set({ isLoading: true, error: null });

      const { aiContentSettings } = get();
      const defaultStyle = (aiContentSettings.defaultStyles || []).find(
        (s) => s.id === styleId
      );

      if (!defaultStyle) {
        throw new Error('指定されたデフォルトスタイルが見つかりません。');
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { id, isDefault, createdAt, updatedAt, ...styleData } =
        defaultStyle;

      // 新しいスタイルとして追加
      const newStyleData = {
        ...styleData,
        name: `${defaultStyle.name} (コピー)`,
      };

      return await get().addStyle(newStyleData);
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

  // プロンプトの追加
  addPrompt: async (promptData) => {
    try {
      set({ isLoading: true, error: null });

      const client = await getClient();
      const currentPrompts = get().aiContentSettings.prompts || [];
      const newPrompt: PromptSetting = {
        ...promptData,
        id: `prompt-${uuidv4()}`,
        enabled: true,
        order: currentPrompts.length + 1000, // カスタムプロンプトは高い順序値を設定
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const prompt = await client.addPrompt(newPrompt);

      // 状態を更新
      set((state) => ({
        ...state,
        aiContentSettings: {
          ...state.aiContentSettings,
          prompts: [...(state.aiContentSettings.prompts || []), prompt],
        },
      }));

      return prompt;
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

  // プロンプトの更新
  updatePrompt: async (prompt) => {
    try {
      set({ isLoading: true, error: null });

      // デフォルトプロンプトの場合は、ローカルのデフォルトプロンプトのみを更新
      if (prompt.isDefault) {
        const updatedPrompt = {
          ...prompt,
          updatedAt: new Date().toISOString(),
        };

        // 状態を更新
        set((state) => ({
          ...state,
          aiContentSettings: {
            ...state.aiContentSettings,
            defaultPrompts: (state.aiContentSettings.defaultPrompts || []).map(
              (p) => (p.id === updatedPrompt.id ? updatedPrompt : p)
            ),
          },
        }));

        return updatedPrompt;
      }

      // カスタムプロンプトの場合はAPIを呼び出す
      const client = await getClient();
      const updatedPrompt = await client.updatePrompt(prompt.id, {
        ...prompt,
        updatedAt: new Date().toISOString(),
      });

      // 状態を更新
      set((state) => ({
        ...state,
        aiContentSettings: {
          ...state.aiContentSettings,
          prompts: (state.aiContentSettings.prompts || []).map((p) =>
            p.id === updatedPrompt.id ? updatedPrompt : p
          ),
        },
      }));

      return updatedPrompt;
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

  // プロンプトの削除
  deletePrompt: async (promptId) => {
    try {
      set({ isLoading: true, error: null });

      // デフォルトプロンプトの場合は削除できない
      const { aiContentSettings } = get();
      const defaultPrompt = (aiContentSettings.defaultPrompts || []).find(
        (p) => p.id === promptId
      );

      if (defaultPrompt) {
        throw new Error('デフォルトプロンプトは削除できません。');
      }

      const client = await getClient();
      await client.deletePrompt(promptId);

      // 状態を更新
      set((state) => ({
        ...state,
        aiContentSettings: {
          ...state.aiContentSettings,
          prompts: (state.aiContentSettings.prompts || []).filter(
            (p) => p.id !== promptId
          ),
        },
      }));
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

  // プロンプトの有効/無効切り替え
  togglePromptEnabled: async (promptId, enabled) => {
    try {
      const { aiContentSettings } = get();

      // デフォルトプロンプトの場合
      const defaultPromptIndex = (
        aiContentSettings.defaultPrompts || []
      ).findIndex((p) => p.id === promptId);

      if (defaultPromptIndex !== -1) {
        // デフォルトプロンプトを更新（ローカルのみ）
        set((state) => {
          const defaultPrompts = [
            ...(state.aiContentSettings.defaultPrompts || []),
          ];
          defaultPrompts[defaultPromptIndex] = {
            ...defaultPrompts[defaultPromptIndex],
            enabled,
            updatedAt: new Date().toISOString(),
          };
          return {
            ...state,
            aiContentSettings: {
              ...state.aiContentSettings,
              defaultPrompts,
            },
          };
        });
        return;
      }

      // カスタムプロンプトの場合
      const currentPrompts = aiContentSettings.prompts || [];
      const customPromptIndex = currentPrompts.findIndex(
        (p) => p.id === promptId
      );

      if (customPromptIndex !== -1) {
        const prompt = currentPrompts[customPromptIndex];
        const client = await getClient();

        // バックエンドに個別更新
        const updatedPrompt = await client.updatePrompt(promptId, {
          ...prompt,
          enabled,
          updatedAt: new Date().toISOString(),
        });

        // フロントエンドキャッシュを更新
        set((state) => ({
          ...state,
          aiContentSettings: {
            ...state.aiContentSettings,
            prompts: (state.aiContentSettings.prompts || []).map((p) =>
              p.id === promptId ? updatedPrompt : p
            ),
          },
        }));
      }
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : '予期せぬエラーが発生しました。',
      });
      throw error;
    }
  },

  // プロンプトの表示順序を更新
  updatePromptOrder: async (promptId, order) => {
    try {
      set({ isLoading: true, error: null });

      const { aiContentSettings } = get();

      // デフォルトプロンプトの場合
      const defaultPromptIndex = (
        aiContentSettings.defaultPrompts || []
      ).findIndex((p) => p.id === promptId);

      if (defaultPromptIndex !== -1) {
        // デフォルトプロンプトを更新
        set((state) => {
          const defaultPrompts = [
            ...(state.aiContentSettings.defaultPrompts || []),
          ];
          defaultPrompts[defaultPromptIndex] = {
            ...defaultPrompts[defaultPromptIndex],
            order,
            updatedAt: new Date().toISOString(),
          };
          return {
            ...state,
            aiContentSettings: {
              ...state.aiContentSettings,
              defaultPrompts,
            },
          };
        });
        return;
      }

      // カスタムプロンプトの場合
      const currentPrompts = aiContentSettings.prompts || [];
      const customPromptIndex = currentPrompts.findIndex(
        (p) => p.id === promptId
      );

      if (customPromptIndex !== -1) {
        const prompt = currentPrompts[customPromptIndex];
        const client = await getClient();
        const updatedPrompt = await client.updatePrompt(promptId, {
          ...prompt,
          order,
          updatedAt: new Date().toISOString(),
        });

        // 状態を更新
        set((state) => ({
          ...state,
          aiContentSettings: {
            ...state.aiContentSettings,
            prompts: (state.aiContentSettings.prompts || []).map((p) =>
              p.id === promptId ? updatedPrompt : p
            ),
          },
        }));
      }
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

  // デフォルトプロンプトをコピーしてカスタムプロンプトとして追加
  copyDefaultPrompt: async (promptId) => {
    try {
      set({ isLoading: true, error: null });

      const { aiContentSettings } = get();
      const defaultPrompt = (aiContentSettings.defaultPrompts || []).find(
        (p) => p.id === promptId
      );

      if (!defaultPrompt) {
        throw new Error('指定されたデフォルトプロンプトが見つかりません。');
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { id, isDefault, createdAt, updatedAt, ...promptData } =
        defaultPrompt;

      // 新しいプロンプトとして追加
      const newPromptData = {
        ...promptData,
        name: `${defaultPrompt.name} (コピー)`,
      };

      return await get().addPrompt(newPromptData);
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
