/**
 * 設定APIを抽象化するインターフェース
 *
 * このファイルはバックエンドとの通信を抽象化し、異なるバックエンド（WordPress以外）への切り替えを容易にします。
 */
import { AppSettings } from '../types/settings';

/**
 * API接続のインターフェース
 */
export interface SettingsApiInterface {
  fetchSettings: () => Promise<AppSettings>;
  saveSettings: (settings: AppSettings) => Promise<AppSettings>;
}

/**
 * WordPress APIの実装
 */
export class WordPressSettingsApi implements SettingsApiInterface {
  private getApiUrl(): string {
    // 1. まずメディアページ用のsettingsUrlを確認
    if (
      (window as unknown as { wpAwsAiFlowMedia?: { settingsUrl: string } })
        .wpAwsAiFlowMedia?.settingsUrl
    ) {
      console.log(
        'メディアページの完全URLを使用:',
        (window as unknown as { wpAwsAiFlowMedia: { settingsUrl: string } })
          .wpAwsAiFlowMedia.settingsUrl
      );
      return (
        window as unknown as { wpAwsAiFlowMedia: { settingsUrl: string } }
      ).wpAwsAiFlowMedia.settingsUrl;
    }

    // 2. 次に管理画面用のapiUrlを確認
    let apiUrl =
      (window as unknown as { wpAwsAiFlow?: { apiUrl: string } }).wpAwsAiFlow
        ?.apiUrl || '';

    // 3. それでもなければデフォルトパスを使用
    if (!apiUrl) {
      // WordPress環境を検出して適切なURLを使用
      const wpApiSettings = (
        window as unknown as { wpApiSettings?: { root: string } }
      ).wpApiSettings;
      if (wpApiSettings && wpApiSettings.root) {
        // root URLが利用可能な場合はそれを使用
        apiUrl = `${wpApiSettings.root}agentic-ai-cms/v1/settings`;
        console.log('wpApiSettings.rootを使用:', apiUrl);
      } else {
        // 最終手段としてデフォルトパスを使用
        const siteUrl = (window as unknown as { location: { origin: string } })
          .location.origin;
        apiUrl = `${siteUrl}/wp-json/agentic-ai-cms/v1/settings`;
        console.log('デフォルトパスを使用:', apiUrl);
      }
    } else if (!apiUrl.endsWith('/settings')) {
      // apiUrlが指定されているが/settingsで終わっていない場合
      apiUrl = apiUrl.endsWith('/')
        ? `${apiUrl}settings`
        : `${apiUrl}/settings`;
      console.log('apiUrlを調整:', apiUrl);
    }

    return apiUrl;
  }

  private getNonce(): string {
    return (
      (window as unknown as { wpAwsAiFlow?: { apiNonce: string } }).wpAwsAiFlow
        ?.apiNonce ||
      (window as unknown as { wpAwsAiFlowMedia?: { apiNonce: string } })
        .wpAwsAiFlowMedia?.apiNonce ||
      (window as unknown as { wpApiSettings?: { nonce: string } }).wpApiSettings
        ?.nonce ||
      ''
    );
  }

  async fetchSettings(): Promise<AppSettings> {
    console.log('fetchSettings');
    const apiUrl = this.getApiUrl();
    const nonce = this.getNonce();

    console.log('WordPressSettingsApi: Loading settings from:', apiUrl);

    try {
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'X-WP-Nonce': nonce,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        credentials: 'same-origin', // Cookieを含める
      });

      if (!response.ok) {
        console.warn(
          `設定の読み込みに失敗しました。ステータス: ${response.status}`
        );
        if (response.status === 404) {
          console.warn(
            'REST APIエンドポイントが見つかりません。デフォルト設定を使用します。'
          );
          return {
            apiKey:
              (window as unknown as { wpAwsAiFlowMedia?: { apiKey: string } })
                .wpAwsAiFlowMedia?.apiKey || '',
            apiUrl:
              (window as unknown as { wpAwsAiFlowMedia?: { apiUrl: string } })
                .wpAwsAiFlowMedia?.apiUrl || '',
            authType: 'cognito',
          };
        }
        throw new Error(
          `設定の読み込みに失敗しました。ステータス: ${response.status}`
        );
      }

      const data = await response.json();
      console.log('WordPressSettingsApi: Received settings:', data);
      return {
        apiKey: data.apiKey || '',
        apiUrl: data.apiUrl || '',
        authType: data.authType || 'cognito',
        cognitoSettings: data.cognitoSettings,
        agentCoreRuntimeArn: data.agentCoreRuntimeArn,
      };
    } catch (error) {
      console.error('設定の読み込み中にエラーが発生しました:', error);

      // WordPressから直接渡された設定があればそれを使用
      if (
        (
          window as unknown as {
            wpAwsAiFlowMedia?: { apiKey: string; apiUrl: string };
          }
        ).wpAwsAiFlowMedia?.apiKey &&
        (
          window as unknown as {
            wpAwsAiFlowMedia?: { apiKey: string; apiUrl: string };
          }
        ).wpAwsAiFlowMedia?.apiUrl
      ) {
        console.log('PHP側から渡された設定を使用します');
        return {
          apiKey: (
            window as unknown as {
              wpAwsAiFlowMedia: { apiKey: string; apiUrl: string };
            }
          ).wpAwsAiFlowMedia.apiKey,
          apiUrl: (
            window as unknown as {
              wpAwsAiFlowMedia: { apiKey: string; apiUrl: string };
            }
          ).wpAwsAiFlowMedia.apiUrl,
          authType: 'cognito',
        };
      }

      // それでも設定がない場合は空の設定を返す
      return {
        apiKey: '',
        apiUrl: '',
        authType: 'cognito',
      };
    }
  }

  async saveSettings(settings: AppSettings): Promise<AppSettings> {
    const apiUrl = this.getApiUrl();
    const nonce = this.getNonce();

    console.log('WordPressSettingsApi: Saving settings to:', apiUrl);

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-WP-Nonce': nonce,
        Accept: 'application/json',
      },
      credentials: 'same-origin', // Cookieを含める
      body: JSON.stringify({
        apiKey: settings.apiKey,
        apiUrl: settings.apiUrl,
        authType: settings.authType,
        cognitoSettings: settings.cognitoSettings,
        agentCoreRuntimeArn: settings.agentCoreRuntimeArn,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `設定の保存に失敗しました。ステータス: ${response.status}, エラー: ${errorText}`
      );
    }

    const data = await response.json();
    console.log('WordPressSettingsApi: Settings saved:', data);

    return {
      apiKey: data.apiKey || '',
      apiUrl: data.apiUrl || '',
      authType: data.authType || 'cognito',
      cognitoSettings: data.cognitoSettings,
    };
  }
}

/**
 * モックAPI実装の例（テスト用）
 */
export class MockSettingsApi implements SettingsApiInterface {
  private mockData: AppSettings = {
    apiKey: 'mock-key',
    apiUrl: 'https://mock-api.example.com',
    authType: 'cognito',
  };

  async fetchSettings(): Promise<AppSettings> {
    await new Promise((resolve) => setTimeout(resolve, 500));
    return this.mockData;
  }

  async saveSettings(settings: AppSettings): Promise<AppSettings> {
    await new Promise((resolve) => setTimeout(resolve, 500));
    this.mockData = settings;
    return this.mockData;
  }
}

/**
 * 適切なAPI実装を取得するファクトリー関数
 */
export function getSettingsApi(): SettingsApiInterface {
  if (process.env.NODE_ENV === 'test') {
    return new MockSettingsApi();
  }
  return new WordPressSettingsApi();
}
