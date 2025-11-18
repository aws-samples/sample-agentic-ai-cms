/**
 * WordPress関連の型定義
 */

// WordPressのグローバル変数の型定義
export interface WpApiSettings {
  nonce: string;
  root?: string; // REST APIのルートURL
}

export interface WpAgenticAICMSStrings {
  saveSuccess: string;
  saveError: string;
  testSuccess: string;
  testError: string;
  confirmReset: string;
  confirmDelete: string;
  loadError: string;
  [key: string]: string;
}

export interface WpAgenticAICMS {
  apiNonce: string;
  apiUrl: string;
  apiKey?: string;
  debug: boolean;
  strings?: WpAgenticAICMSStrings;
}

export interface WpAgenticAICMSMedia {
  apiNonce: string;
  ajaxUrl: string;
  apiUrl?: string;
  apiKey?: string;
  settingsUrl?: string; // 設定APIの完全URL
  debug: boolean;
  l10n: {
    analyze: string;
    analyzing: string;
    generateAlt: string;
    generateCaption: string;
    generateDesc: string;
    generating: string;
    error: string;
    [key: string]: string;
  };
  mediaFrameTitle: string;
  mediaFrameButton: string;
}

// グローバルWindow型を拡張
declare global {
  interface Window {
    wpApiSettings?: WpApiSettings;
    wpAwsAiFlow?: WpAgenticAICMS;
    wpAwsAiFlowMedia?: WpAgenticAICMSMedia;
    wp: {
      element: {
        render: (element: React.ReactElement, container: HTMLElement) => void;
      };
      media: {
        frame: any;
        view: {
          MediaFrame: {
            Select: any;
            Post: any;
          };
        };
      };
    };
  }
}
