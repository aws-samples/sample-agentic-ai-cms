import { useAuth } from '../hooks/useAuth';
import { useSettings } from '../hooks/useSettings';

/**
 * 認証を初期化する共通関数
 * cms-wordpress から呼び出される
 */
export const initializeAuth = async (): Promise<void> => {
  try {
    // 設定を読み込み
    const { loadSettings } = useSettings.getState();
    await loadSettings();

    // 設定を取得
    const { settings } = useSettings.getState();

    // Cognito設定が揃っている場合のみ初期化
    if (
      settings.authType === 'cognito' &&
      settings.cognitoSettings &&
      settings.cognitoSettings.userPoolId &&
      settings.cognitoSettings.userPoolClientId &&
      settings.cognitoSettings.identityPoolId &&
      settings.cognitoSettings.region
    ) {
      const { initialize, checkAuth } = useAuth.getState();
      initialize(settings.cognitoSettings);
      await checkAuth();
    }
  } catch (error) {
    console.error('Auth initialization failed:', error);
    throw error;
  }
};

/**
 * 認証が初期化されているかチェック
 */
export const isAuthInitialized = (): boolean => {
  const { isInitialized } = useAuth.getState();
  return isInitialized;
};

/**
 * 認証の初期化を待機
 */
export const waitForAuthInitialization = async (
  timeout: number = 5000
): Promise<void> => {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();

    const checkInitialization = () => {
      const { isInitialized } = useAuth.getState();

      if (isInitialized) {
        resolve();
        return;
      }

      if (Date.now() - startTime > timeout) {
        reject(new Error('認証の初期化がタイムアウトしました'));
        return;
      }

      setTimeout(checkInitialization, 100);
    };

    checkInitialization();
  });
};
