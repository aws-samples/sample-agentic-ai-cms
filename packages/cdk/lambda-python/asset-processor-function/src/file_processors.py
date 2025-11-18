"""
Asset Processor Lambda - File Processors
"""

import io
import boto3
import PyPDF2
from typing import Dict, Any
from .asset_types import S3Key
from .utils import S3_BUCKET

# AWS クライアントの初期化
s3_client = boto3.client("s3")


def process_pdf(s3_key: S3Key) -> Dict[str, Any]:
    """PDFファイルを処理"""
    try:
        # S3からPDFファイルを取得
        response = s3_client.get_object(Bucket=S3_BUCKET, Key=s3_key)
        pdf_content = response["Body"].read()

        # PyPDF2でテキストを抽出
        pdf_reader = PyPDF2.PdfReader(io.BytesIO(pdf_content))
        text = ""

        for page in pdf_reader.pages:
            text += page.extract_text() + "\n"

        return {
            "status": "completed",
            "text": text.strip(),
            "page_count": len(pdf_reader.pages),
        }
    except Exception as e:
        print(f"Error processing PDF: {str(e)}")
        return {"status": "failed", "error": str(e)}


def process_text_file(s3_key: S3Key) -> Dict[str, Any]:
    """テキストファイルを処理"""
    try:
        response = s3_client.get_object(Bucket=S3_BUCKET, Key=s3_key)
        text = response["Body"].read().decode("utf-8")

        return {"status": "completed", "text": text, "character_count": len(text)}
    except Exception as e:
        print(f"Error processing text file: {str(e)}")
        return {"status": "failed", "error": str(e)}
