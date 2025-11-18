"""
Asset Processor Lambda - Main Handler
"""

import json
from typing import Dict, Any

# 分割したモジュールをインポート
from src.utils import update_asset_status
from src.transcribe_service import (
    start_transcribe_job,
    check_transcribe_job,
    list_recent_transcribe_jobs,
)
from src.file_processors import process_pdf, process_text_file
from src.ai_service import analyze_with_ai
from src.video_processor import process_video
from src.asset_types import AssetGroupId, AssetId, S3Key, JobName


def handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    """
    Step Functions用のLambda関数ハンドラー
    """
    print("Event received:", json.dumps(event, indent=2))

    try:
        # Step Functionsのステップを判定
        step_type = event.get("step_type")

        if step_type == "start_processing":
            return handle_start_processing(event)

        elif step_type == "check_transcribe":
            return handle_check_transcribe(event)

        elif step_type == "process_file":
            return handle_process_file(event)

        else:
            raise Exception(f"Unknown step type: {step_type}")

    except Exception as e:
        print(f"Error in handler: {str(e)}")
        return {"status": "error", "error": str(e)}


def handle_start_processing(event: Dict[str, Any]) -> Dict[str, Any]:
    """処理開始ステップを処理"""
    workspace_id: str = event.get("workspace_id", "default")  # デフォルト値を設定
    asset_group_id: AssetGroupId = event["asset_group_id"]
    asset_id: AssetId = event["asset_id"]
    s3_key: S3Key = event["s3_key"]
    mime_type: str = event["mime_type"]
    original_filename: str = event.get("original_filename", s3_key.split("/")[-1])

    # ステータスを処理中に更新
    update_asset_status(
        workspace_id,
        asset_group_id,
        asset_id,
        "processing",
        s3_key=s3_key,
        mime_type=mime_type,
        original_filename=original_filename,
    )

    # ファイルタイプを判定
    if mime_type.startswith("audio/") or mime_type.startswith("video/"):
        # 音声・動画ファイルの場合はTranscribeジョブを開始
        try:
            job_name = start_transcribe_job(s3_key, asset_group_id, asset_id)
            print(f"=== START_PROCESSING SUCCESS ===")
            print(f"Successfully started transcribe job: {job_name}")
            response = {
                "status": "transcribe_started",
                "job_name": job_name,
                "workspace_id": workspace_id,
                "asset_group_id": asset_group_id,
                "asset_id": asset_id,
                "s3_key": s3_key,
                "mime_type": mime_type,
                "original_filename": original_filename,
            }
            print(f"Returning response: {json.dumps(response, indent=2)}")
            return response
        except Exception as e:
            print(f"=== START_PROCESSING FAILED ===")
            print(f"Failed to start transcribe job: {str(e)}")
            # Transcribeジョブの開始に失敗した場合、エラーステータスで返す
            error_msg = f"Failed to start transcribe job: {str(e)}"
            error_result = {"status": "error", "errorMessage": error_msg}
            update_asset_status(
                workspace_id,
                asset_group_id,
                asset_id,
                "error",
                processing_result=error_result,
                s3_key=s3_key,
                mime_type=mime_type,
                original_filename=original_filename,
            )
            return {
                "status": "error",
                "error": error_msg,
                "workspace_id": workspace_id,
                "asset_group_id": asset_group_id,
                "asset_id": asset_id,
                "s3_key": s3_key,
                "mime_type": mime_type,
                "original_filename": original_filename,
            }
    else:
        # その他のファイルは直接処理
        return {
            "status": "ready_for_processing",
            "workspace_id": workspace_id,
            "asset_group_id": asset_group_id,
            "asset_id": asset_id,
            "s3_key": s3_key,
            "mime_type": mime_type,
            "original_filename": original_filename,
        }


def handle_check_transcribe(event: Dict[str, Any]) -> Dict[str, Any]:
    """Transcribeジョブの確認を処理"""
    print(f"=== CHECK_TRANSCRIBE EVENT DEBUG ===")
    print(f"Full event: {json.dumps(event, indent=2)}")

    job_name: JobName = event.get("job_name")
    print(f"Extracted job_name: '{job_name}' (type: {type(job_name)})")

    # デバッグ用：processing_resultの内容を確認
    if "debug_processing_result" in event:
        print(
            f"Debug processing result: {json.dumps(event['debug_processing_result'], indent=2)}"
        )

    if not job_name:
        print(f"ERROR: job_name is missing from event!")
        return {
            "status": "ERROR",
            "error": "job_name is missing from event",
            "event_keys": list(event.keys()),
        }

    # デバッグ用：最近のTranscribeジョブを一覧表示
    list_recent_transcribe_jobs()

    result = check_transcribe_job(job_name)

    response = {**event, "transcribe_result": result}
    print(f"=== CHECK_TRANSCRIBE RESPONSE ===")
    print(f"Full response: {json.dumps(response, indent=2)}")
    print(f"Transcribe result only: {json.dumps(result, indent=2)}")
    print(
        f"Status value: '{result.get('status')}' (type: {type(result.get('status'))})"
    )
    print(f"=== END CHECK_TRANSCRIBE RESPONSE ===")
    return response


def handle_process_file(event: Dict[str, Any]) -> Dict[str, Any]:
    """ファイル処理ステップを処理"""
    workspace_id: str = event.get("workspace_id", "default")  # デフォルト値を設定
    asset_group_id: AssetGroupId = event["asset_group_id"]
    asset_id: AssetId = event["asset_id"]
    s3_key: S3Key = event["s3_key"]
    mime_type: str = event["mime_type"]
    original_filename: str = event.get("original_filename", s3_key.split("/")[-1])

    try:
        processing_result = None

        if "transcribe_result" in event:
            # Transcribe結果がある場合
            transcribe_result = event["transcribe_result"]
            if transcribe_result["status"] == "COMPLETED":
                text = transcribe_result["transcript"]
                processing_result = {
                    "status": "completed",
                    "transcript": text,
                    "type": "transcription",
                }

                # 動画ファイルの場合は追加でフレーム切り抜きを実行
                if mime_type.startswith("video/"):
                    print(
                        f"動画ファイルが検出されました。複数フレーム抽出を実行します。"
                    )
                    video_result = process_video(s3_key, asset_group_id, asset_id)
                    if video_result["status"] == "completed":
                        # OpenAPIスキーマに準拠してvideo_framesとして保存
                        processing_result["video_frames"] = video_result
                        print(
                            f"動画複数フレーム抽出完了: {video_result['total_frames']}フレーム"
                        )
                    else:
                        print(f"動画フレーム抽出失敗: {video_result.get('error')}")
                        # フレーム抽出に失敗してもTranscribeは成功なので継続
                        processing_result["video_frames_error"] = video_result.get(
                            "error"
                        )
            else:
                raise Exception(
                    f"Transcribe failed: {transcribe_result.get('error', 'Unknown error')}"
                )

        elif mime_type == "application/pdf":
            processing_result = process_pdf(s3_key)
            processing_result["type"] = "pdf"

        elif mime_type.startswith("text/"):
            processing_result = process_text_file(s3_key)
            processing_result["type"] = "text"

        elif mime_type.startswith("video/"):
            # 動画ファイルでTranscribeなしの場合（フレーム切り抜きのみ）
            processing_result = process_video(s3_key, asset_group_id, asset_id)

        else:
            raise Exception(f"Unsupported file type: {mime_type}")

        if processing_result and processing_result["status"] == "completed":
            # AI分析を実行
            text = processing_result.get("transcript") or processing_result.get(
                "text", ""
            )
            if text:
                ai_result = analyze_with_ai(text, processing_result["type"])
                processing_result["ai_analysis"] = ai_result

            # 結果をDynamoDBに保存（Base64データも含む）
            update_asset_status(
                workspace_id,
                asset_group_id,
                asset_id,
                "completed",
                processing_result=processing_result,
                s3_key=s3_key,
                mime_type=mime_type,
                original_filename=original_filename,
            )
        else:
            # 処理失敗
            error_msg = (
                processing_result.get("error", "Unknown processing error")
                if processing_result
                else "Processing failed"
            )
            error_result = {"status": "error", "errorMessage": error_msg}
            update_asset_status(
                workspace_id,
                asset_group_id,
                asset_id,
                "error",
                processing_result=error_result,
                s3_key=s3_key,
                mime_type=mime_type,
                original_filename=original_filename,
            )

        return {
            "status": processing_result["status"] if processing_result else "error",
            "workspace_id": workspace_id,
            "asset_group_id": asset_group_id,
            "asset_id": asset_id,
            "result": processing_result,
        }

    except Exception as e:
        print(f"Error in process_file: {str(e)}")
        error_result = {"status": "error", "errorMessage": str(e)}
        update_asset_status(
            workspace_id,
            asset_group_id,
            asset_id,
            "error",
            processing_result=error_result,
            s3_key=s3_key,
            mime_type=mime_type,
            original_filename=original_filename,
        )
        return {
            "status": "error",
            "workspace_id": workspace_id,
            "asset_group_id": asset_group_id,
            "asset_id": asset_id,
            "error": str(e),
        }
