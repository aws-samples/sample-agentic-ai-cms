// Media Analysis Types

export type MediaType = 'image' | 'video' | 'audio';

export interface MediaAnalysisRequest {
  mediaUrl: string;
  mediaType: MediaType;
  mediaData?: string;
  generateType?: string;
  prompt?: string;
  modelId?: string;
}

export interface MediaAnalysisResponse {
  media_id?: string;
  mediaUrl?: string;
  s3Url?: string;
  mediaType: string;
  timestamp: string;
  result?: MediaAnalysisResult;
}

export interface MediaAnalysisResult {
  sourceUrl?: string;
  s3Url: string;
  generationType?: string;
  rekognition?: {
    labels: RekognitionLabel[];
    celebrities: RekognitionCelebrity[];
  };
  bedrock?: string | object;
  transcriptionJobName?: string;
  status?: string;
  message?: string;
  analysis?: string | object;
}

export interface RekognitionLabel {
  Name: string;
  Confidence: number;
  Instances: RekognitionInstance[];
  Parents: RekognitionParent[];
}

export interface RekognitionInstance {
  BoundingBox: {
    Width: number;
    Height: number;
    Left: number;
    Top: number;
  };
  Confidence: number;
}

export interface RekognitionParent {
  Name: string;
}

export interface RekognitionCelebrity {
  Name: string;
  Id: string;
  Confidence: number;
  Face: {
    BoundingBox: {
      Width: number;
      Height: number;
      Left: number;
      Top: number;
    };
    Landmarks: Array<{
      Type: string;
      X: number;
      Y: number;
    }>;
    Pose: {
      Roll: number;
      Yaw: number;
      Pitch: number;
    };
    Quality: {
      Brightness: number;
      Sharpness: number;
    };
  };
}

// Content Types
export interface VideoFramesResult {
  /** @description 平均スコア */
  average_score?: number;
  /** @description タイル画像のS3キー */
  tile_image_s3_key?: string;
  /** @description 抽出されたフレーム一覧 */
  frames?: VideoFrame[];
  /** @description ベストサムネイル一覧 */
  best_thumbnails?: VideoFrame[];
  /** @description 抽出設定 */
  extraction_settings?: {
    min_scene_duration?: number;
    quality_threshold?: number;
    max_frames?: number;
    tile_grid?: {
      rows?: number;
      cols?: number;
    };
  };
  /** @description シーン検出方法 */
  scene_detection_method?: string;
  /** @description タイプ */
  type?: string;
  /** @description 総フレーム数 */
  total_frames?: number;
  /** @description ステータス */
  status?: string;
  /** @description 分析方法 */
  analysis_method?: string;
}

export interface VideoFrame {
  /** @description シーン番号 */
  scene_index: number;
  /** @description S3キー */
  s3_key: string;
  /** @description 時間（秒） */
  time: number;
  /** @description サムネイルスコア */
  thumbnail_score: number;
  /** @description 品質スコア */
  quality_score: number;
  /** @description キャプション */
  caption: string;
  /** @description カテゴリ */
  category: string;
  /** @description 視覚的品質 */
  visual_quality: string;
  /** @description 構成 */
  composition: string;
  /** @description AI分析済みフラグ */
  ai_analyzed: boolean;
  /** @description ベストサムネイルフラグ */
  is_best_thumbnail: boolean;
  /** @description 抽出時刻 */
  extracted_at: number;
  /** @description タイル位置 */
  tile_position?: {
    col: number;
    row: number;
    label_id: string;
  };
}

export interface AssetMetadata {
  /** @description 文字起こしテキスト */
  transcription?: string;
  /** @description 分析結果 */
  analysis?: string;
  /** @description メディアの長さ（秒） */
  duration?: number;
  /** @description ファイルサイズ（バイト） */
  fileSize?: number;
}

export interface AssetProcessingResult {
  /** @description 文字起こし結果のテキスト */
  transcript?: string;
  /** @description 要約結果（オブジェクトまたは文字列） */
  summary?: string;
  /** @description 生成された記事（オブジェクトまたは文字列） */
  article?: string;
  /** @description AI分析結果 */
  ai_analysis?: {
    status?: string;
    analysis?: {
      summary?: string;
      key_points?: string[];
    };
  };
  /** @description Transcribeジョブ名 */
  transcribeJobName?: string;
  /** @description ファイルタイプ */
  type?: string;
  /** @description 処理ステータス */
  status?: string;
  /** @description 処理メッセージ */
  message?: string;
  /** @description エラーメッセージ */
  errorMessage?: string;
  video_frames?: VideoFramesResult;
  video_frame?: VideoFrame;
  /** @description ファイルのBase64エンコードデータ（AI SDKマルチモーダル用） */
  fileData?: string;
  /** @description 元ファイルの情報 */
  originalFile?: {
    /** @description ファイル名 */
    name?: string;
    /** @description MIMEタイプ */
    mimeType?: string;
    /** @description ファイルサイズ（バイト） */
    size?: number;
    /** @description ファイルのBase64エンコードデータ */
    base64Data?: string;
  };
  [key: string]: unknown;
}

export interface VideoFramesResult {
  /**
   * @description 処理タイプ
   * @enum {string}
   */
  type: 'video_multi_frames';
  /** @description 抽出されたフレームの総数 */
  total_frames: number;
  /** @description 抽出されたフレーム一覧 */
  frames: VideoFrame[];
  /** @description AI が選出した最適サムネイル候補（複数） */
  best_thumbnails: VideoFrame[];
  /** @description タイル画像のS3キー（AI分析用） */
  tile_image_s3_key?: string;
  /**
   * @description 使用された分析手法
   * @enum {string}
   */
  analysis_method: 'vision_ai_tiled' | 'quality_based' | 'text_fallback';
  /** @description 全フレームの平均サムネイルスコア */
  average_score: number;
  /**
   * @description シーン検出手法
   * @enum {string}
   */
  scene_detection_method:
    | 'histogram_correlation'
    | 'optical_flow'
    | 'manual_interval';
  /** @description 抽出設定パラメータ */
  extraction_settings?: {
    /**
     * @description 最小シーン間隔（秒）
     * @default 2
     */
    min_scene_duration?: number;
    /**
     * @description 最大抽出フレーム数
     * @default 12
     */
    max_frames?: number;
    /**
     * @description 品質閾値（ブラー検出）
     * @default 100
     */
    quality_threshold?: number;
    tile_grid_size?: {
      /** @default 3 */
      rows?: number;
      /** @default 4 */
      cols?: number;
    };
  };
}

export interface VideoFrame {
  /** @description シーン番号 */
  scene_index: number;
  /** @description S3に保存されたフレーム画像のキー */
  s3_key: string;
  /**
   * @description フレームの内容説明
   * @default
   */
  caption?: string;
  /** @description サムネイルとしての適性スコア（1-10） */
  thumbnail_score: number;
  /** @description 動画内での時間位置（秒） */
  time: number;
  /**
   * @description フレームのカテゴリ
   * @default unknown
   * @enum {string}
   */
  category?:
    | 'informative'
    | 'engaging'
    | 'emotional'
    | 'action'
    | 'static'
    | 'unknown';
  /**
   * @description 視覚品質の評価
   * @default unknown
   * @enum {string}
   */
  visual_quality?: 'excellent' | 'good' | 'fair' | 'poor' | 'unknown';
  /**
   * @description 構図の評価
   * @default unknown
   * @enum {string}
   */
  composition?: 'excellent' | 'good' | 'fair' | 'poor' | 'unknown';
  /** @description 画質スコア（ブラー検出等） */
  quality_score?: number;
  /**
   * @description AIによる分析が実行されたかどうか
   * @default false
   */
  ai_analyzed?: boolean;
  /** @description フレーム抽出時刻（動画内位置、秒） */
  extracted_at?: number;
  /**
   * @description AI が選出したベストサムネイル候補かどうか
   * @default false
   */
  is_best_thumbnail?: boolean;
  /** @description タイル画像内での位置情報 */
  tile_position?: {
    /** @description タイル内の行位置 */
    row?: number;
    /** @description タイル内の列位置 */
    col?: number;
    /** @description タイル内のラベルID（A1, B2等） */
    label_id?: string;
  };
}

// 処理中ジョブの型定義
export interface ProcessingJob {
  id: string;
  type: 'fact-check' | 'media-analysis' | 'article-generation';
  status: 'processing' | 'completed' | 'failed';
  progress: {
    step: string;
    current: number;
    total: number;
    message: string;
  };
  assetGroupId?: string;
  startTime: string;
  endTime?: string;
  result?: FactCheckReport | any; // 結果の型は処理によって異なる
  error?: string;
}
