"""
Asset Processor Lambda - Type Definitions
"""
from typing import Dict, Any, Optional, List, Union
from decimal import Decimal

# 基本的な型エイリアス
JsonDict = Dict[str, Any]
AssetId = str
AssetGroupId = str
S3Key = str
JobName = str

# 処理結果の型（TypeScript AssetProcessingResult に対応）
class ProcessingResult:
    transcript: Optional[str] = None
    summary: Optional[str] = None
    article: Optional[str] = None
    ai_analysis: Optional[JsonDict] = None
    transcribeJobName: Optional[str] = None
    type: Optional[str] = None
    status: Optional[str] = None
    message: Optional[str] = None
    errorMessage: Optional[str] = None
    video_frames: Optional[JsonDict] = None
    video_frame: Optional[JsonDict] = None
    fileData: Optional[str] = None
    originalFile: Optional[JsonDict] = None

# Transcribe結果の型
class TranscribeResult:
    status: str
    job_name: str
    transcript: Optional[str] = None
    error: Optional[str] = None

# 動画フレームの型
class VideoFrame:
    scene_index: int
    s3_key: str
    time: float
    thumbnail_score: float
    quality_score: float
    caption: str
    category: str
    visual_quality: str
    composition: str
    ai_analyzed: bool
    is_best_thumbnail: bool
    extracted_at: float
    tile_position: Optional[Dict[str, Union[int, str]]] = None

# 動画シーンの型
class VideoScene:
    scene_index: int
    time: float
    correlation: float

# 抽出設定の型
class ExtractionSettings:
    max_frames: int = 12
    min_scene_duration: float = 2.0
    quality_threshold: float = 100.0
    tile_grid: Dict[str, int] = {'rows': 3, 'cols': 4}

# AI分析結果の型
class AnalysisResult:
    success: bool
    frames: List[VideoFrame]
    best_thumbnails: List[VideoFrame]
    analysis_method: str
    tile_image_s3_key: Optional[str] = None 