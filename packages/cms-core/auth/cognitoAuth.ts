import { Amplify } from 'aws-amplify';
import {
  signIn,
  signOut,
  getCurrentUser,
  fetchAuthSession,
} from 'aws-amplify/auth';

export interface CognitoConfig {
  userPoolId: string;
  userPoolClientId: string;
  identityPoolId: string;
  region: string;
}

export interface AuthUser {
  username: string;
  email?: string;
  accessToken: string;
}

export class CognitoAuthService {
  private initialized = false;

  constructor(private config: CognitoConfig) {}

  initialize(): void {
    if (this.initialized) return;

    Amplify.configure({
      Auth: {
        Cognito: {
          userPoolId: this.config.userPoolId,
          userPoolClientId: this.config.userPoolClientId,
          identityPoolId: this.config.identityPoolId,
        },
      },
    });

    this.initialized = true;
  }

  async signIn(username: string, password: string): Promise<AuthUser> {
    this.initialize();

    const { isSignedIn } = await signIn({ username, password });

    if (!isSignedIn) {
      throw new Error('サインインに失敗しました');
    }

    return this.getCurrentUser();
  }

  async signOut(): Promise<void> {
    this.initialize();
    await signOut();
  }

  async getCurrentUser(): Promise<AuthUser> {
    this.initialize();

    const user = await getCurrentUser();
    const session = await fetchAuthSession();

    if (!session.tokens?.idToken) {
      throw new Error('認証トークンが取得できません');
    }

    return {
      username: user.username,
      email: user.signInDetails?.loginId,
      accessToken: session.tokens.idToken.toString(),
    };
  }

  async getAccessToken(): Promise<string> {
    this.initialize();

    const session = await fetchAuthSession();

    if (!session.tokens?.idToken) {
      throw new Error('認証トークンが取得できません');
    }

    return session.tokens.idToken.toString();
  }

  async isAuthenticated(): Promise<boolean> {
    try {
      this.initialize();
      await getCurrentUser();
      return true;
    } catch {
      return false;
    }
  }
}
