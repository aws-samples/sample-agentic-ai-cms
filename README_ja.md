# 🚀 Agentic AI CMS

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![CDK Version](https://img.shields.io/badge/AWS%20CDK-2.221+-blue.svg)](https://aws.amazon.com/cdk/)
[![Security](https://img.shields.io/badge/Security-CDK%20Nag%20✓-green.svg)](https://github.com/cdklabs/cdk-nag)

インテリジェントな自動化によりコンテンツ作成に革命をもたらす次世代のAgenticコンテンツライティングプラグイン。AWS AIサービスとモダンなサーバーレスアーキテクチャを活用し、WordPressと統合されています。

[English](README.md) | 日本語

![Agentic AI CMS Demo](docs/assets/lp.png)

## ✨ Agentic AI CMSを選ぶ理由

### 🎯 **モダンジャーナリズムのために構築**

何時間もかかる手作業を数分のインテリジェントな自動化に変換します。インタビューの録音から記事の公開まで、AIが重労働を処理し、あなたはストーリーテリングに集中できます。

### ⚡ **エンタープライズグレードのアーキテクチャ**

- **サーバーレス&スケーラブル**: AWS Lambda + Amazon Bedrock AgentCore + Step Functionsがあらゆるワークロードを処理
- **セキュリティ第一**: CDK Nag、Cognito認証、SSL強制
- **コスト効率**: 使用した分だけ支払い、アイドルサーバーコストなし
- **グローバル対応**: マルチリージョンデプロイメントサポート

### 🧠 **インテリジェントオートメーション**

- **スマート文字起こし**: 音声/動画 → AIインサイトを含む構造化された記事
- **コンテキスト認識処理**: ジャーナリズムのワークフローとスタイルガイドを理解
- **マルチモーダルインテリジェンス**: テキスト、音声、動画、ドキュメントをシームレスに処理

## 🌟 主な機能

### 📝 **AI搭載コンテンツ作成**

- **即座の文字起こし**: インタビュー、会議、録音を検索可能なテキストに変換
- **スマート記事生成**: 生コンテンツを公開可能な下書きに変換
- **インテリジェント要約**: 重要なポイントと引用を自動抽出
- **スタイルの一貫性**: すべてのコンテンツで出版物の声を維持

### 🎬 **高度なメディア処理**

- **マルチフォーマットサポート**: 音声、動画、画像、PDF、ドキュメント
- **自動メタデータ**: スマートなタグ付けと分類
- **コンテンツ検索**: 何時間もの録音から特定の瞬間を検索
- **アセット整理**: インテリジェントなファイル管理と取得

### 🔗 **オムニチャネル公開**

- **ソーシャルメディア統合**: X (Twitter)、Instagram、TikTok、YouTube
- **クロスプラットフォーム最適化**: 各プラットフォームに合わせてコンテンツを自動調整
- **スケジュール公開**: すべてのチャネルでのリリースを調整
- **パフォーマンス分析**: プラットフォーム全体でエンゲージメントを追跡

### 🛡️ **エンタープライズセキュリティ&コンプライアンス**

- **AWS Cognito認証**: 安全なユーザー管理
- **ロールベースアクセス**: チームコラボレーションのための詳細な権限
- **監査証跡**: 完全なアクティビティログ

### 🔧 **拡張可能で将来性のある設計**

- **MCPプロトコルサポート**: シームレスなAIツール統合のためのModel Context Protocol
- **ワークフロー拡張性**: Step Functionsによるカスタムワークフローの作成
- **エージェントカスタマイズ**: Bedrock AgentCoreによる専門的なAIエージェント
- **プラグインアーキテクチャ**: 簡単な機能追加のためのモジュラー設計

## アーキテクチャ

![architecture](docs/assets/architecture.drawio.png)

### **主要技術**

- **フロントエンド**: TypeScript + React (WordPress統合)
- **バックエンド**: Node.js + Python Lambda関数
- **AI/ML**: Amazon Bedrock、Amazon Transcribe、Amazon Rekognition
- **インフラストラクチャ**: AWS CDK
- **セキュリティ**: CDK Nagコンプライアンス

### **拡張性機能**

#### 🔗 **MCP (Model Context Protocol) 統合**

- **標準化されたAIツールアクセス**: MCP互換サービスに接続
- **カスタムツール開発**: ワークフロー専用のツールを構築
- **サードパーティ統合**: 外部AIサービスをシームレスに統合
- **将来性**: 新しいMCPツールとの自動互換性

#### ⚙️ **Step Functionsワークフローエンジン**

- **ビジュアルワークフローデザイナー**: コードなしで複雑なコンテンツワークフローを作成
- **カスタム処理ステップ**: ワークフローに独自のLambda関数を追加
- **条件分岐ロジック**: コンテンツタイプやメタデータに基づいてワークフローを分岐
- **エラーハンドリング**: 堅牢なリトライとエラー回復メカニズム

## 🚀 クイックスタート

### **前提条件**

- WordPress 6.0+ (PHP 8.0+)
- Node.js 18+ (pnpm)
- AWS CLI設定済みのAWSアカウント
- Docker (開発用)

### **1分セットアップ**

```bash
# クローンとインストール
git clone https://github.com/aws-samples/sample-agentic-ai-cms.git
cd sample-agentic-ai-cms
make install

# AWSにデプロイ
make cdk-bootstrap  # 初回のみ
make cdk-deploy

# ローカルWordPress開発環境でテスト
make cms-start

# リモートWordPress用のWordPressプラグインをビルドしてインストール
make cms-build-zip
# packages/cms-wordpress/agentic-ai-cms.zipをWordPressにアップロード
```

## 🤝 コントリビューション

コントリビューションを歓迎します！詳細は[コントリビューションガイド](CONTRIBUTING.md)をご覧ください。

## 📄 ライセンス

このプロジェクトはMITライセンスの下でライセンスされています - 詳細は[LICENSE](LICENSE)ファイルをご覧ください。
