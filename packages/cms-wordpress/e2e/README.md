# E2E Tests for WordPress AI CMS Plugin

このディレクトリには、WordPress AI CMS プラグインのエンドツーエンド（E2E）テストが含まれています。

## テスト環境

- **フレームワーク**: Playwright
- **WordPress 環境**: wp-env
- **ユーティリティ**: @wordpress/e2e-test-utils-playwright

## セットアップ

### 1. 依存関係のインストール

```bash
# プロジェクトルートから
make install

# Playwright ブラウザのインストール
make test-e2e-install
```

### 2. WordPress 環境の起動

```bash
# WordPress 開発環境を起動
make start
```

## テスト実行

### 基本的なテスト実行

```bash
# 全E2Eテストを実行（ヘッドレスモード）
make test-e2e

# ブラウザUIを表示してテスト実行
make test-e2e-headed

# デバッグモードでテスト実行
make test-e2e-debug
```

### 個別のテスト実行

```bash
# 特定のテストファイルのみ実行
cd cms && npx playwright test plugin-activation.e2e.ts

# 特定のテストケースのみ実行
cd cms && npx playwright test --grep "should activate AI CMS plugin"
```

## テスト構成

### ファイル構成

```
e2e/
├── README.md                    # このファイル
├── setup.ts                     # テストセットアップとフィクスチャ
├── plugin-activation.e2e.ts     # プラグイン基本機能のテスト
├── settings-page.e2e.ts         # 設定ページのテスト（予定）
├── editor-integration.e2e.ts    # エディター統合のテスト（予定）
└── workflow-tests.e2e.ts        # AIワークフローのテスト（予定）
```

### テスト対象

#### 1. プラグイン基本機能

- プラグインのアクティベーション
- 管理画面メニューの表示
- 設定ページへのアクセス

#### 2. 設定機能

- 設定フォームの表示
- API設定の保存
- バリデーション機能

#### 3. エディター統合

- ブロックエディターでのサイドバー表示
- AIツールボタンの動作
- モーダルの表示と操作

#### 4. AIワークフロー（将来実装予定）

- 記事生成ワークフロー
- メディア解析機能
- プロンプト管理

## テスト作成ガイドライン

### 1. ファイル命名規則

- テストファイルは `*.e2e.ts` 形式
- 機能ごとにファイルを分割

### 2. テスト構成

```typescript
import { test, expect } from './setup';

test.describe('Feature Name', () => {
  test.beforeEach(async ({ admin }) => {
    // 各テスト前の初期化
  });

  test('should do something', async ({ page, admin }) => {
    // テストケース
  });
});
```

### 3. WordPress 特有の操作

```typescript
// 管理画面へのアクセス
await admin.visitAdminPage('admin.php?page=custom-page');

// 新しい投稿の作成
await admin.createNewPost();

// プラグインの確認
await page.locator('[data-slug="plugin-name"]').isVisible();
```

### 4. data-testid の使用

コンポーネントには `data-testid` 属性を追加してテストで参照：

```html
<div data-testid="ai-cms-sidebar">
  <button data-testid="ai-cms-toolbar-button">AI Tools</button>
</div>
```

```typescript
await page.click('[data-testid="ai-cms-toolbar-button"]');
```

## トラブルシューティング

### WordPress 環境が起動しない

```bash
# wp-env をリセット
cd cms && wp-env destroy && wp-env start
```

### テストが失敗する

1. **WordPress が起動しているか確認**

   ```bash
   curl http://localhost:8888
   ```

2. **プラグインがアクティブか確認**

   ```bash
   cd cms && wp-env run cli wp plugin list
   ```

3. **デバッグモードでテスト実行**
   ```bash
   make test-e2e-debug
   ```

### ブラウザが見つからない

```bash
# Playwright ブラウザを再インストール
make test-e2e-install
```

## CI/CD での実行

GitHub Actions での E2E テスト実行例：

```yaml
- name: Install Playwright browsers
  run: make test-e2e-install

- name: Start WordPress environment
  run: make start

- name: Run E2E tests
  run: make test-e2e
```

## レポートの確認

テスト実行後、以下でレポートを確認できます：

```bash
# HTML レポートを開く
cd cms && npx playwright show-report e2e-results
```

## 今後の拡張予定

- [ ] AIワークフローの完全なE2Eテスト
- [ ] モバイル環境でのテスト
- [ ] パフォーマンステスト
- [ ] アクセシビリティテスト
- [ ] クロスブラウザテスト
