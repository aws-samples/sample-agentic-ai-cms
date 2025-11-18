/**
 * アプリケーション設定の型定義
 */

// 認証タイプ
export type AuthType = 'cognito' | 'apikey';

// Cognito設定
export interface CognitoSettings {
  userPoolId: string;
  userPoolClientId: string;
  identityPoolId: string;
  region: string;
}

// アプリケーション設定の型定義
export interface AppSettings {
  apiKey: string;
  apiUrl: string;
  authType: AuthType;
  cognitoSettings?: CognitoSettings;
  lambdaFunctionName?: string;
  lambdaStreamFunctionName?: string;
  agentCoreRuntimeArn?: string;
}

// デフォルト設定
export const DEFAULT_SETTINGS: AppSettings = {
  apiKey: '',
  apiUrl: '',
  authType: 'cognito',
};
