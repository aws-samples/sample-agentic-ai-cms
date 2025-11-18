"""
Asset Processor Lambda - Transcribe Service
"""

import json
import boto3
import uuid
from urllib.parse import urlparse
from typing import Dict, Any
from .asset_types import TranscribeResult, JobName, S3Key, AssetGroupId, AssetId
from .utils import S3_BUCKET

# AWS クライアントの初期化
transcribe_client = boto3.client("transcribe")
s3_client = boto3.client("s3")


def start_transcribe_job(
    s3_key: S3Key, asset_group_id: AssetGroupId, asset_id: AssetId
) -> JobName:
    """Transcribeジョブを開始"""
    job_name = f"transcribe-{asset_group_id}-{asset_id}-{uuid.uuid4().hex[:8]}"

    print(f"=== STARTING TRANSCRIBE JOB ===")
    print(f"S3 key: '{s3_key}'")
    print(f"Asset group ID: '{asset_group_id}'")
    print(f"Asset ID: '{asset_id}'")
    print(f"Generated job name: '{job_name}'")
    print(f"S3 URI: 's3://{S3_BUCKET}/{s3_key}'")

    try:
        # ファイル形式を動的に決定
        file_extension = s3_key.split(".")[-1].lower()
        media_format_map = {
            "mp4": "mp4",
            "mov": "mov",
            "avi": "mp4",  # AVIはmp4として処理
            "wav": "wav",
            "mp3": "mp3",
            "m4a": "mp4",
            "flac": "flac",
        }
        media_format = media_format_map.get(file_extension, "mp4")
        print(
            f"Detected media format: {media_format} (from extension: {file_extension})"
        )

        # Transcribeジョブを開始
        job_params = {
            "TranscriptionJobName": job_name,
            "Media": {"MediaFileUri": f"s3://{S3_BUCKET}/{s3_key}"},
            "MediaFormat": media_format,
            "LanguageCode": "ja-JP",
            "OutputBucketName": S3_BUCKET,
            "OutputKey": f"transcribe-results/{job_name}.json",
        }

        response = transcribe_client.start_transcription_job(**job_params)

        print(f"Transcribe job started successfully: {job_name}")
        print(f"Transcribe response: {json.dumps(response, indent=2, default=str)}")

        # ジョブが実際に開始されたかを確認
        job_status = response["TranscriptionJob"]["TranscriptionJobStatus"]
        print(f"Initial job status: {job_status}")

        if job_status in ["QUEUED", "IN_PROGRESS"]:
            print(f"Transcribe job successfully queued/started")
            return job_name
        else:
            raise Exception(f"Unexpected initial job status: {job_status}")

    except Exception as e:
        print(f"=== ERROR STARTING TRANSCRIBE JOB ===")
        print(f"Error type: {type(e).__name__}")
        print(f"Error message: {str(e)}")
        print(f"Job name that failed: '{job_name}'")
        print(f"S3 URI that failed: 's3://{S3_BUCKET}/{s3_key}'")
        print(f"S3 bucket: '{S3_BUCKET}'")
        print(f"S3 key: '{s3_key}'")

        # より詳細なエラー情報を提供
        if "AccessDenied" in str(e):
            print(f"Access denied error - check S3 permissions")
        elif "NoSuchBucket" in str(e):
            print(f"Bucket not found error - check bucket name")
        elif "NoSuchKey" in str(e):
            print(f"File not found error - check file exists in S3")
        elif "InvalidParameterValue" in str(e):
            print(f"Invalid parameter error - check media format and language code")

        raise


def list_recent_transcribe_jobs() -> None:
    """最近のTranscribeジョブを一覧表示（デバッグ用）"""
    try:
        print(f"=== LISTING RECENT TRANSCRIBE JOBS ===")
        response = transcribe_client.list_transcription_jobs(
            Status="COMPLETED", MaxResults=10
        )

        completed_jobs = response.get("TranscriptionJobSummaries", [])
        print(f"Found {len(completed_jobs)} completed jobs:")

        for job in completed_jobs:
            print(
                f"  - Job: {job['TranscriptionJobName']}, Status: {job['TranscriptionJobStatus']}, Created: {job['CreationTime']}"
            )

        # 失敗したジョブも確認
        response_failed = transcribe_client.list_transcription_jobs(
            Status="FAILED", MaxResults=10
        )

        failed_jobs = response_failed.get("TranscriptionJobSummaries", [])
        print(f"Found {len(failed_jobs)} failed jobs:")

        for job in failed_jobs:
            print(
                f"  - Job: {job['TranscriptionJobName']}, Status: {job['TranscriptionJobStatus']}, Created: {job['CreationTime']}"
            )

    except Exception as e:
        print(f"Error listing transcribe jobs: {str(e)}")


def check_transcribe_job(job_name: JobName) -> Dict[str, Any]:
    """Transcribeジョブの状況を確認"""
    try:
        print(f"=== CHECKING TRANSCRIBE JOB ===")
        print(f"Job name: '{job_name}' (type: {type(job_name)})")

        # まず、Transcribeジョブが存在するかを確認
        response = transcribe_client.get_transcription_job(
            TranscriptionJobName=job_name
        )
        print(f"Transcribe job found successfully")

        job_status = response["TranscriptionJob"]["TranscriptionJobStatus"]
        print(f"Raw Transcribe job status: '{job_status}' (type: {type(job_status)})")

        result = {"status": job_status, "job_name": job_name}

        if job_status == "COMPLETED":
            # 結果を取得
            output_location = response["TranscriptionJob"]["Transcript"][
                "TranscriptFileUri"
            ]
            print(f"Transcribe output location: {output_location}")

            # S3 URLの正しい解析
            # https://s3.region.amazonaws.com/bucket-name/key の形式
            parsed_url = urlparse(output_location)

            if parsed_url.netloc.startswith("s3.") and parsed_url.netloc.endswith(
                ".amazonaws.com"
            ):
                # S3のHTTPS URL形式: https://s3.region.amazonaws.com/bucket-name/key
                path_parts = parsed_url.path.lstrip("/").split("/", 1)
                if len(path_parts) >= 2:
                    bucket = path_parts[0]
                    key = path_parts[1]
                else:
                    bucket = path_parts[0] if path_parts else ""
                    key = ""
            else:
                # その他の形式（念のため）
                bucket = parsed_url.netloc
                key = parsed_url.path.lstrip("/")

            print(f"Parsed S3 location - Bucket: '{bucket}', Key: '{key}'")
            print(f"Expected bucket: '{S3_BUCKET}'")
            print(f"Bucket match: {bucket == S3_BUCKET}")

            try:
                # S3から結果を取得
                print(f"Attempting to get object from s3://{bucket}/{key}")
                s3_response = s3_client.get_object(Bucket=bucket, Key=key)
                transcript_data = json.loads(s3_response["Body"].read().decode("utf-8"))

                if (
                    "results" in transcript_data
                    and "transcripts" in transcript_data["results"]
                ):
                    result["transcript"] = transcript_data["results"]["transcripts"][0][
                        "transcript"
                    ]
                    print(
                        f"Successfully retrieved transcript: {len(result['transcript'])} characters"
                    )
                else:
                    print(
                        f"No transcript found in result data: {transcript_data.keys()}"
                    )

            except Exception as s3_error:
                print(f"=== S3 ACCESS ERROR ===")
                print(f"Error type: {type(s3_error).__name__}")
                print(f"Error message: {str(s3_error)}")
                print(f"Bucket: '{bucket}'")
                print(f"Key: '{key}'")
                print(f"Full S3 URI: s3://{bucket}/{key}")

                # S3エラーの場合、ERRORステータスで返す
                return {
                    "status": "ERROR",
                    "job_name": job_name,
                    "error": f"Failed to access transcribe result: {str(s3_error)}",
                }

        elif job_status == "FAILED":
            result["error"] = response["TranscriptionJob"].get(
                "FailureReason", "Unknown error"
            )

        print(f"check_transcribe_job result: {json.dumps(result, indent=2)}")
        return result
    except Exception as e:
        print(f"=== ERROR CHECKING TRANSCRIBE JOB ===")
        print(f"Error type: {type(e).__name__}")
        print(f"Error message: {str(e)}")
        print(f"Job name that failed: '{job_name}'")

        # Transcribeジョブが見つからない場合のエラーハンドリング
        if "BadRequestException" in str(e) or "not found" in str(e).lower():
            print(f"Transcribe job not found - returning FAILED status")
            return {
                "status": "FAILED",
                "job_name": job_name,
                "error": f"Transcribe job not found: {job_name}",
            }
        else:
            print(f"Other transcribe error - returning ERROR status")
            return {"status": "ERROR", "job_name": job_name, "error": str(e)}
