import { defineConfig, devices } from '@playwright/test';

/**
 * WordPress E2E Test Configuration
 *
 * このファイルは WordPress プラグインの E2E テストを設定します。
 * wp-env を使用して WordPress 環境を起動し、
 * WordPress E2E test utilities を使用してテストを実行します。
 */
export default defineConfig({
  // テストディレクトリ
  testDir: './__tests__/e2e',

  // テストファイルパターン
  testMatch: '**/*.e2e.ts',

  // 並列実行の設定
  fullyParallel: true,

  // CI で失敗したテストのリトライ回数
  retries: process.env.CI ? 2 : 0,

  // 並列ワーカー数
  workers: process.env.CI ? 1 : 1,

  // レポーター設定
  reporter: [
    ['html', { outputFolder: 'e2e-results', open: 'never' }],
    ['json', { outputFile: 'e2e-results/results.json' }],
    ['list'],
  ],

  // 全テスト共通設定
  use: {
    // WordPress開発環境のURL
    baseURL: 'http://localhost:8888',

    // スクリーンショット設定
    screenshot: 'only-on-failure',

    // ビデオ録画設定
    video: 'retain-on-failure',

    // トレース設定
    trace: 'on-first-retry',

    // タイムアウト設定
    actionTimeout: 10000,
    navigationTimeout: 30000,
  },

  // プロジェクト設定（ブラウザごと）
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },

    // モバイル環境のテスト
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 12'] },
    },
  ],

  // 開発サーバー設定
  // Note: WordPress環境は手動で起動してください (make start)
  // webServer: {
  // 	command: 'pnpm run start',
  // 	port: 8888,
  // 	reuseExistingServer: ! process.env.CI,
  // 	timeout: 120000,
  // },
});
