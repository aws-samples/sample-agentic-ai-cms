"""
Asset Processor Lambda - Video Processor
"""

import os
import cv2
import time
import json
import boto3
import base64
import tempfile
import numpy as np
from typing import Dict, Any, List, Optional, Union
from PIL import Image, ImageDraw, ImageFont
import math

from .asset_types import (
    VideoFrame,
    VideoScene,
    ExtractionSettings,
    AssetGroupId,
    AssetId,
    S3Key,
)
from .utils import S3_BUCKET

# AWS クライアントの初期化
s3_client = boto3.client("s3")


def get_video_capture(s3_key: S3Key, time_seconds: float) -> Optional[str]:
    """
    S3から動画をダウンロードし、指定された時間のフレームを画像として取得する関数

    Args:
        s3_key: 動画ファイルのS3キー
        time_seconds: キャプチャする動画のタイミング（秒）

    Returns:
        保存された画像のパス、エラー時はNone
    """
    temp_path = None
    try:
        # 一時ファイルの作成（動画の拡張子を維持）
        temp_file = tempfile.NamedTemporaryFile(
            delete=False, suffix=f".{s3_key.split('.')[-1]}"
        )
        temp_path = temp_file.name
        temp_file.close()

        print(f"一時ファイルを作成しました: {temp_path}")

        # S3から動画ファイルをダウンロード
        print(f"S3からファイルをダウンロード中: s3://{S3_BUCKET}/{s3_key}")
        s3_client.download_file(S3_BUCKET, s3_key, temp_path)
        print("ダウンロード完了")

        # OpenCVでビデオファイルを開く
        cap = cv2.VideoCapture(temp_path)
        if not cap.isOpened():
            print("ビデオファイルを開けませんでした")
            return None

        # ビデオの基本情報（FPS、フレーム数、長さ）を取得
        fps = cap.get(cv2.CAP_PROP_FPS)
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        duration = total_frames / fps if fps > 0 else 0

        print(f"ビデオ情報: FPS={fps}, 総フレーム数={total_frames}, 長さ={duration}秒")

        # 指定された秒数が動画の長さを超えていないか確認し、超えていれば調整
        if time_seconds > duration:
            time_seconds = duration * 0.5  # 動画の中間点を選択
            print(
                f"指定された時間が動画の長さを超えています。{time_seconds}秒に調整します。"
            )

        # 指定された秒数のフレーム番号を計算
        frame_number = int(time_seconds * fps)

        # 指定フレームに移動
        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_number)

        # フレームを読み込む
        ret, frame = cap.read()
        if not ret:
            print("指定された時間のフレームを取得できませんでした")
            cap.release()
            return None

        # キャプチャした画像をJPEG形式で保存
        output_path = f"/tmp/capture_{int(time.time())}.jpg"
        cv2.imwrite(output_path, frame)

        # リソースを解放
        cap.release()

        print(f"ビデオキャプチャを保存しました: {output_path}")
        return output_path

    except Exception as e:
        print(f"Error in get_video_capture: {str(e)}")
        return None
    finally:
        # 一時ファイルを削除
        if temp_path and os.path.exists(temp_path):
            os.unlink(temp_path)


def upload_frame_to_s3(
    image_path: str, asset_group_id: AssetGroupId, asset_id: AssetId
) -> Optional[str]:
    """
    キャプチャした画像をS3にアップロードする関数

    Args:
        image_path: ローカル画像ファイルのパス
        asset_group_id: アセットグループID
        asset_id: アセットID

    Returns:
        S3にアップロードされたキー、エラー時はNone
    """
    try:
        # S3のキーを生成
        timestamp = int(time.time())
        s3_key = f"frames/{asset_group_id}/{asset_id}/frame_{timestamp}.jpg"

        # S3にアップロード
        s3_client.upload_file(
            image_path, S3_BUCKET, s3_key, ExtraArgs={"ContentType": "image/jpeg"}
        )

        print(f"画像をS3にアップロードしました: s3://{S3_BUCKET}/{s3_key}")
        return s3_key

    except Exception as e:
        print(f"Error uploading frame to S3: {str(e)}")
        return None


def detect_video_scenes(
    video_path: str, extraction_settings: Dict[str, Any]
) -> List[Dict[str, Any]]:
    """
    動画からシーンを検出する（ヒストグラム相関ベース）
    """
    try:
        cap = cv2.VideoCapture(video_path)
        fps = cap.get(cv2.CAP_PROP_FPS)
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        duration = frame_count / fps if fps > 0 else 0

        print(f"Scene detection - Duration: {duration}s, FPS: {fps}")

        scenes = []
        prev_hist = None
        scene_index = 1
        last_scene_time = 0.0

        # フレームサンプリング間隔（1秒ごと）
        sample_interval = max(1.0, fps)
        max_frames = extraction_settings["max_frames"]
        min_scene_duration = extraction_settings["min_scene_duration"]

        frame_idx = 0
        while frame_idx < frame_count and len(scenes) < max_frames:
            cap.set(cv2.CAP_PROP_POS_FRAMES, frame_idx)
            ret, frame = cap.read()

            if not ret:
                break

            current_time = frame_idx / fps

            # ヒストグラムを計算
            hist = cv2.calcHist(
                [frame], [0, 1, 2], None, [50, 50, 50], [0, 256, 0, 256, 0, 256]
            )
            hist = cv2.normalize(hist, hist).flatten()

            # 前のフレームと比較
            if prev_hist is not None:
                correlation = cv2.compareHist(prev_hist, hist, cv2.HISTCMP_CORREL)

                # 相関が低い（シーン変化）かつ最小間隔を満たす場合
                if (
                    correlation < 0.7
                    and (current_time - last_scene_time) >= min_scene_duration
                ):
                    scenes.append(
                        {
                            "scene_index": scene_index,
                            "time": current_time,
                            "correlation": correlation,
                        }
                    )
                    last_scene_time = current_time
                    scene_index += 1
                    print(
                        f"Scene detected at {current_time:.2f}s, correlation: {correlation:.3f}"
                    )

            prev_hist = hist
            frame_idx += int(sample_interval)

        cap.release()

        # シーンが検出されなかった場合は等間隔で分割
        if not scenes:
            print("No scenes detected, using uniform intervals")
            interval = duration / min(max_frames, int(duration / min_scene_duration))
            for i in range(min(max_frames, int(duration / min_scene_duration))):
                scenes.append(
                    {
                        "scene_index": i + 1,
                        "time": (i + 1) * interval,
                        "correlation": 1.0,
                    }
                )

        print(f"Scene detection completed: {len(scenes)} scenes")
        return scenes

    except Exception as e:
        print(f"Error in scene detection: {str(e)}")
        # フォールバック：等間隔分割
        duration = 60  # デフォルト値
        interval = duration / extraction_settings["max_frames"]
        return [
            {"scene_index": i + 1, "time": i * interval, "correlation": 1.0}
            for i in range(1, extraction_settings["max_frames"] + 1)
        ]


def extract_frame_at_time(
    video_path: str, time_seconds: float, scene_index: int
) -> Optional[str]:
    """
    指定された時間のフレームを抽出
    """
    try:
        cap = cv2.VideoCapture(video_path)
        fps = cap.get(cv2.CAP_PROP_FPS)
        frame_number = int(time_seconds * fps)

        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_number)
        ret, frame = cap.read()
        cap.release()

        if ret:
            frame_path = f"/tmp/frame_{scene_index}_{int(time_seconds)}.jpg"
            cv2.imwrite(frame_path, frame)
            return frame_path

        return None

    except Exception as e:
        print(f"Error extracting frame at {time_seconds}s: {str(e)}")
        return None


def check_frame_quality(frame_path: str) -> float:
    """
    フレームの品質をチェック（ブラー検出など）
    """
    try:
        image = cv2.imread(frame_path)
        if image is None:
            return 0.0

        # グレースケールに変換
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

        # ラプラシアン分散でブラーを検出
        laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()

        # スコアを0-100の範囲に正規化
        quality_score = min(100.0, laplacian_var / 10.0)

        return quality_score

    except Exception as e:
        print(f"Error checking frame quality: {str(e)}")
        return 50.0  # デフォルト値


def upload_frame_to_s3_multi(
    image_path: str, asset_group_id: AssetGroupId, asset_id: AssetId, scene_index: int
) -> Optional[str]:
    """
    フレーム画像をS3にアップロード（複数フレーム用）
    """
    try:
        # S3キーを生成
        timestamp = int(time.time())
        s3_key = f"assets/{asset_group_id}/{asset_id}/frames/frame_{scene_index}_{timestamp}.jpg"

        # S3にアップロード
        s3_client.upload_file(
            image_path, S3_BUCKET, s3_key, ExtraArgs={"ContentType": "image/jpeg"}
        )

        print(f"Uploaded frame to S3: {s3_key}")
        return s3_key

    except Exception as e:
        print(f"Error uploading frame to S3: {str(e)}")
        return None


def create_tiled_image(
    frames: List[Dict[str, Any]], asset_group_id: AssetGroupId, asset_id: AssetId
) -> Optional[str]:
    """
    複数のフレームからタイル画像を作成してS3にアップロード
    """
    try:
        if not frames:
            return None

        # グリッドサイズを計算
        total_frames = len(frames)
        cols = min(4, total_frames)
        rows = math.ceil(total_frames / cols)

        # 各タイルのサイズ
        tile_width, tile_height = 200, 150
        label_height = 30

        # 全体のキャンバスサイズ
        canvas_width = cols * tile_width
        canvas_height = rows * (tile_height + label_height)

        # 白いキャンバスを作成
        canvas = Image.new("RGB", (canvas_width, canvas_height), "white")
        draw = ImageDraw.Draw(canvas)

        # フォント設定（デフォルトフォントを使用）
        try:
            font = ImageFont.load_default()
        except:
            font = None

        # S3から各フレーム画像をダウンロードしてタイルに配置
        for i, frame in enumerate(frames):
            row = i // cols
            col = i % cols

            try:
                # S3からフレーム画像をダウンロード
                temp_frame_path = f"/tmp/tile_frame_{i}.jpg"
                s3_client.download_file(S3_BUCKET, frame["s3_key"], temp_frame_path)

                # 画像を読み込みリサイズ
                frame_img = Image.open(temp_frame_path)
                frame_img = frame_img.resize((tile_width, tile_height))

                # キャンバスに貼り付け
                x = col * tile_width
                y = row * (tile_height + label_height)
                canvas.paste(frame_img, (x, y))

                # ラベルを描画
                label_id = f"{chr(65 + row)}{col + 1}"
                label_text = f"{label_id}: {frame['time']:.1f}s"
                label_y = y + tile_height + 5

                draw.text((x + 5, label_y), label_text, fill="black", font=font)

                # フレームデータにタイル位置を記録
                frame["tile_position"] = {"row": row, "col": col, "label_id": label_id}

                # 一時ファイルを削除
                if os.path.exists(temp_frame_path):
                    os.remove(temp_frame_path)

            except Exception as e:
                print(f"Error processing frame {i}: {str(e)}")
                continue

        # タイル画像を保存
        tile_image_path = f"/tmp/tile_image_{asset_id}.jpg"
        canvas.save(tile_image_path, "JPEG", quality=85)

        # S3にアップロード
        timestamp = int(time.time())
        tile_s3_key = (
            f"assets/{asset_group_id}/{asset_id}/analysis/tile_{timestamp}.jpg"
        )

        s3_client.upload_file(
            tile_image_path,
            S3_BUCKET,
            tile_s3_key,
            ExtraArgs={"ContentType": "image/jpeg"},
        )

        # 一時ファイルを削除
        if os.path.exists(tile_image_path):
            os.remove(tile_image_path)

        print(f"Tiled image created and uploaded: {tile_s3_key}")
        return tile_s3_key

    except Exception as e:
        print(f"Error creating tiled image: {str(e)}")
        return None


def analyze_tiled_image_with_bedrock(
    tile_s3_key: str, frames: List[Dict[str, Any]]
) -> Dict[str, Any]:
    """
    Bedrock Claude 3 Sonnet with Vision でタイル画像を分析
    """
    try:
        # S3からタイル画像をダウンロード
        temp_image_path = "/tmp/tile_analysis.jpg"

        s3_client.download_file(S3_BUCKET, tile_s3_key, temp_image_path)

        # 画像をBase64エンコード
        with open(temp_image_path, "rb") as image_file:
            image_data = base64.b64encode(image_file.read()).decode("utf-8")

        # プロンプトを作成
        frame_info = []
        for frame in frames:
            pos = frame.get("tile_position", {})
            frame_info.append(
                f"{pos.get('label_id', 'Unknown')}: {frame['time']:.1f}秒のシーン"
            )

        prompt = f"""
以下のタイル画像には動画から抽出された{len(frames)}個のフレームが含まれています。
各フレームは以下のように配置されています：

{chr(10).join(frame_info)}

各フレームを以下の観点で評価し、JSON配列で回答してください：

1. サムネイルとしての適性スコア（1-10、10が最高）
2. カテゴリ（informative, engaging, emotional, action, static）
3. 視覚品質（excellent, good, fair, poor）
4. 構図（excellent, good, fair, poor）
5. キャプション（フレームの内容を簡潔に説明）

最も適したサムネイル候補を3つまで選出してください。

回答は必ずJSON配列形式のみで、以下の形式に従ってください：
[
  {{
    "label_id": "A1",
    "thumbnail_score": 8.5,
    "category": "engaging",
    "visual_quality": "excellent",
    "composition": "good",
    "caption": "フレームの内容説明",
    "is_best_thumbnail": true
  }}
]
"""

        # Bedrock クライアント
        bedrock = boto3.client("bedrock-runtime", region_name="us-east-1")

        # Claude 3 Sonnet with Vision を呼び出し
        body = {
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 4000,
            "temperature": 0.3,
            "messages": [
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "image",
                            "source": {
                                "type": "base64",
                                "media_type": "image/jpeg",
                                "data": image_data,
                            },
                        },
                        {"type": "text", "text": prompt},
                    ],
                }
            ],
        }

        response = bedrock.invoke_model(
            modelId="anthropic.claude-3-sonnet-20240229-v1:0", body=json.dumps(body)
        )

        response_body = json.loads(response["body"].read())
        ai_response = response_body["content"][0]["text"]

        # JSON部分を抽出
        start_idx = ai_response.find("[")
        end_idx = ai_response.rfind("]") + 1

        if start_idx >= 0 and end_idx > start_idx:
            json_str = ai_response[start_idx:end_idx]
            analysis_results = json.loads(json_str)

            # 分析結果をフレームデータに適用
            updated_frames = []
            best_thumbnails = []

            for frame in frames:
                frame_pos = frame.get("tile_position", {})
                label_id = frame_pos.get("label_id", "")

                # 対応する分析結果を検索
                frame_analysis = next(
                    (r for r in analysis_results if r.get("label_id") == label_id), None
                )

                if frame_analysis:
                    frame.update(
                        {
                            "thumbnail_score": frame_analysis.get(
                                "thumbnail_score", 5.0
                            ),
                            "category": frame_analysis.get("category", "unknown"),
                            "visual_quality": frame_analysis.get(
                                "visual_quality", "unknown"
                            ),
                            "composition": frame_analysis.get("composition", "unknown"),
                            "caption": frame_analysis.get("caption", ""),
                            "ai_analyzed": True,
                            "is_best_thumbnail": frame_analysis.get(
                                "is_best_thumbnail", False
                            ),
                        }
                    )

                    if frame_analysis.get("is_best_thumbnail", False):
                        best_thumbnails.append(frame)

                updated_frames.append(frame)

            # ベストサムネイルが選出されていない場合は最高スコアのフレームを選択
            if not best_thumbnails:
                best_frame = max(updated_frames, key=lambda f: f["thumbnail_score"])
                best_frame["is_best_thumbnail"] = True
                best_thumbnails = [best_frame]

            # 一時ファイルを削除
            if os.path.exists(temp_image_path):
                os.remove(temp_image_path)

            return {
                "success": True,
                "frames": updated_frames,
                "best_thumbnails": best_thumbnails,
            }

        else:
            print("Failed to extract JSON from AI response")
            return {"success": False}

    except Exception as e:
        print(f"Error in Bedrock analysis: {str(e)}")
        return {"success": False}


def analyze_frames_quality_based(frames: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    品質スコアベースのフレーム分析（AI分析のフォールバック）
    """
    try:
        print("Using quality-based frame analysis")

        # 品質スコアに基づいてサムネイルスコアを設定
        for frame in frames:
            quality_score = frame.get("quality_score", 50.0)
            # 品質スコアを1-10の範囲に正規化
            frame["thumbnail_score"] = min(10.0, max(1.0, quality_score / 10.0))
            frame["category"] = "unknown"
            frame["visual_quality"] = "good" if quality_score > 80 else "fair"
            frame["composition"] = "unknown"
            frame["caption"] = f"シーン {frame['scene_index']} ({frame['time']:.1f}秒)"
            frame["ai_analyzed"] = False
            frame["is_best_thumbnail"] = False

        # 上位3つをベストサムネイルとして選出
        sorted_frames = sorted(frames, key=lambda f: f["thumbnail_score"], reverse=True)
        best_thumbnails = sorted_frames[:3]

        for frame in best_thumbnails:
            frame["is_best_thumbnail"] = True

        return {
            "frames": frames,
            "best_thumbnails": best_thumbnails,
            "tile_image_s3_key": None,
            "analysis_method": "quality_based",
        }

    except Exception as e:
        print(f"Error in quality-based analysis: {str(e)}")
        return {
            "frames": frames,
            "best_thumbnails": frames[:1],
            "tile_image_s3_key": None,
            "analysis_method": "quality_based",
        }


def analyze_frames_with_tiled_ai(
    frames: List[Dict[str, Any]], asset_group_id: AssetGroupId, asset_id: AssetId
) -> Dict[str, Any]:
    """
    タイル画像を使って複数フレームを一度にAI分析
    """
    try:
        print(f"Starting tiled AI analysis for {len(frames)} frames")

        # タイル画像を作成
        tile_s3_key = create_tiled_image(frames, asset_group_id, asset_id)

        if not tile_s3_key:
            print(
                "Failed to create tiled image, falling back to quality-based analysis"
            )
            return analyze_frames_quality_based(frames)

        # AI分析を実行
        analysis_result = analyze_tiled_image_with_bedrock(tile_s3_key, frames)

        if analysis_result["success"]:
            print(f"Tiled AI analysis completed successfully")
            return {
                "frames": analysis_result["frames"],
                "best_thumbnails": analysis_result["best_thumbnails"],
                "tile_image_s3_key": tile_s3_key,
                "analysis_method": "vision_ai_tiled",
            }
        else:
            print("Tiled AI analysis failed, falling back to quality-based analysis")
            return analyze_frames_quality_based(frames)

    except Exception as e:
        print(f"Error in tiled AI analysis: {str(e)}")
        return analyze_frames_quality_based(frames)


def process_video_multi_frames(
    s3_key: S3Key, asset_group_id: AssetGroupId, asset_id: AssetId
) -> Dict[str, Any]:
    """
    動画から複数のシーンを検出してフレームを抽出し、タイル画像でAI分析を行う
    """
    try:
        print(f"Starting multi-scene video processing for {s3_key}")

        # S3から動画ファイルをダウンロード
        local_video_path = f"/tmp/{asset_id}_video.mp4"
        s3_client.download_file(S3_BUCKET, s3_key, local_video_path)

        # 動画の長さを取得
        cap = cv2.VideoCapture(local_video_path)
        fps = cap.get(cv2.CAP_PROP_FPS)
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        duration = frame_count / fps if fps > 0 else 0
        cap.release()

        if duration <= 0:
            raise Exception("Invalid video duration")

        print(f"Video duration: {duration} seconds")

        # 抽出設定
        extraction_settings = {
            "max_frames": 12,
            "min_scene_duration": 2.0,
            "quality_threshold": 60.0,
            "tile_grid": {"rows": 3, "cols": 4},
        }

        # シーン検出とフレーム抽出
        scenes = detect_video_scenes(local_video_path, extraction_settings)
        print(f"Detected {len(scenes)} scenes")

        # フレーム抽出とS3アップロード
        frames = []
        successful_extractions = 0

        for scene in scenes:
            try:
                scene_index = scene["scene_index"]
                time_seconds = scene["time"]

                frame_path = extract_frame_at_time(
                    local_video_path, time_seconds, scene_index
                )

                if frame_path and os.path.exists(frame_path):
                    # 品質チェック
                    quality_score = check_frame_quality(frame_path)

                    # 品質が閾値以下の場合はスキップ
                    if quality_score < extraction_settings["quality_threshold"]:
                        print(
                            f"Frame {scene_index} skipped due to low quality: {quality_score}"
                        )
                        if os.path.exists(frame_path):
                            os.remove(frame_path)
                        continue

                    # S3にアップロード
                    s3_key_frame = upload_frame_to_s3_multi(
                        frame_path, asset_group_id, asset_id, scene_index
                    )

                    if s3_key_frame:
                        frames.append(
                            {
                                "scene_index": scene_index,
                                "s3_key": s3_key_frame,
                                "time": round(time_seconds, 2),
                                "thumbnail_score": 5.0,  # デフォルトスコア（AI分析で更新）
                                "quality_score": quality_score,
                                "caption": "",
                                "category": "unknown",
                                "visual_quality": "unknown",
                                "composition": "unknown",
                                "ai_analyzed": False,
                                "is_best_thumbnail": False,
                                "extracted_at": time_seconds,
                                "tile_position": {
                                    "row": successful_extractions
                                    // extraction_settings["tile_grid"]["cols"],
                                    "col": successful_extractions
                                    % extraction_settings["tile_grid"]["cols"],
                                    "label_id": f"{chr(65 + successful_extractions // extraction_settings['tile_grid']['cols'])}{successful_extractions % extraction_settings['tile_grid']['cols'] + 1}",
                                },
                            }
                        )
                        successful_extractions += 1
                        print(
                            f"Successfully extracted frame {scene_index} at {time_seconds:.2f}s"
                        )

                    # 一時ファイルを削除
                    if os.path.exists(frame_path):
                        os.remove(frame_path)

            except Exception as e:
                print(f"Error extracting frame {scene_index}: {str(e)}")
                continue

        # 一時動画ファイルを削除
        if os.path.exists(local_video_path):
            os.remove(local_video_path)

        if not frames:
            return {
                "status": "error",
                "error": "No frames could be extracted from video",
            }

        print(f"Successfully extracted {len(frames)} frames")

        # タイル画像を作成してAI分析を実行
        analysis_result = analyze_frames_with_tiled_ai(frames, asset_group_id, asset_id)

        # 分析結果をフレームデータに反映
        analyzed_frames = analysis_result["frames"]
        best_thumbnails = analysis_result["best_thumbnails"]
        tile_image_s3_key = analysis_result.get("tile_image_s3_key")

        # 平均スコアを計算
        average_score = sum(
            frame["thumbnail_score"] for frame in analyzed_frames
        ) / len(analyzed_frames)

        # OpenAPIスキーマに準拠した結果を返す
        result = {
            "status": "completed",
            "type": "video_multi_frames",
            "total_frames": len(analyzed_frames),
            "frames": analyzed_frames,
            "best_thumbnails": best_thumbnails,
            "tile_image_s3_key": tile_image_s3_key,
            "analysis_method": analysis_result["analysis_method"],
            "average_score": round(average_score, 2),
            "scene_detection_method": "histogram_correlation",
            "extraction_settings": extraction_settings,
        }

        print(
            f"Multi-scene processing completed: {len(analyzed_frames)} frames, {len(best_thumbnails)} best thumbnails"
        )
        return result

    except Exception as e:
        print(f"Error in multi-scene video processing: {str(e)}")
        return {"status": "error", "error": str(e)}


def process_video(
    s3_key: S3Key, asset_group_id: AssetGroupId, asset_id: AssetId
) -> Dict[str, Any]:
    """
    動画処理のメイン関数 - 複数フレーム抽出を使用
    """
    return process_video_multi_frames(s3_key, asset_group_id, asset_id)
