import { create } from 'zustand';
import {
  CognitoAuthService,
  AuthUser,
  CognitoConfig,
} from '../auth/cognitoAuth';

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  authService: CognitoAuthService | null;

  // Actions
  initialize: (config: CognitoConfig) => void;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  checkAuth: () => Promise<void>;
  getAccessToken: () => Promise<string>;
}

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,
  authService: null,

  initialize: (config: CognitoConfig) => {
    const authService = new CognitoAuthService(config);
    authService.initialize();
    set({ authService, isInitialized: true });

    // 初期化時に認証状態をチェック
    get().checkAuth();
  },

  signIn: async (username: string, password: string) => {
    const { authService } = get();
    if (!authService) throw new Error('認証サービスが初期化されていません');

    set({ isLoading: true });
    try {
      const user = await authService.signIn(username, password);
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  signOut: async () => {
    const { authService } = get();
    if (!authService) return;

    set({ isLoading: true });
    try {
      await authService.signOut();
      set({ user: null, isAuthenticated: false, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  checkAuth: async () => {
    const { authService } = get();
    if (!authService) return;

    set({ isLoading: true });
    try {
      const isAuthenticated = await authService.isAuthenticated();
      if (isAuthenticated) {
        const user = await authService.getCurrentUser();
        set({ user, isAuthenticated: true, isLoading: false });
      } else {
        set({ user: null, isAuthenticated: false, isLoading: false });
      }
    } catch {
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  getAccessToken: async () => {
    const { authService, isInitialized } = get();
    if (!isInitialized || !authService) {
      throw new Error('認証サービスが初期化されていません');
    }

    return authService.getAccessToken();
  },
}));
