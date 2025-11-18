"""
Asset Processor Lambda - AI Service
"""

import json
import boto3
from typing import Dict, Any

# AWS クライアントの初期化
bedrock_runtime = boto3.client("bedrock-runtime", region_name="us-west-2")


def analyze_with_ai(text: str, file_type: str) -> Dict[str, Any]:
    """AIを使ってテキストを分析"""
    try:
        # プロンプトを作成
        if file_type == "pdf":
            prompt = f"""以下のPDFから抽出されたテキストを分析し、要約とキーポイントを抽出してください。
出力のみを <output> タグで囲ってください。

<text>
{text}
</text>

以下のJSON形式で回答してください:
<output-format>
{{
  "summary": "文書の要約",
  "key_points": ["重要なポイント1", "重要なポイント2", "重要なポイント3"],
}}
</output-format>
"""
        else:
            prompt = f"""以下のテキストを分析し、要約とキーポイントを抽出してください。
出力のみを <output> タグで囲ってください。

<text>
{text}
</text>

以下のJSON形式で回答してください:
{{
  "summary": "テキストの要約",
  "key_points": ["重要なポイント1", "重要なポイント2", "重要なポイント3"],
}}
"""

        # Bedrock Claude を使用
        response = bedrock_runtime.converse(
            modelId="us.anthropic.claude-3-7-sonnet-20250219-v1:0",
            messages=[
                {"role": "user", "content": [{"text": prompt}]},
                {"role": "assistant", "content": [{"text": "<output>"}]},
            ],
            inferenceConfig={"maxTokens": 4000, "temperature": 0.7},
        )

        ai_response = response["output"]["message"]["content"][0]["text"]
        ai_response = ai_response.replace("<output>", "").replace("</output>", "")

        # JSONをパース
        try:
            analysis_result = json.loads(ai_response)
        except json.JSONDecodeError:
            # JSONパースに失敗した場合はテキストとして保存
            analysis_result = {
                "summary": "",
                "key_points": [],
                "raw_response": ai_response,
            }

        return {"status": "completed", "analysis": analysis_result}
    except Exception as e:
        print(f"Error in AI analysis: {str(e)}")
        return {"status": "failed", "error": str(e)}


def get_video_capture_timing(s3_key: str) -> Dict[str, Any]:
    """
    Amazon Bedrock Nova-Liteモデルを使用して、動画から最適なキャプチャタイミングと説明を生成する関数

    Args:
        s3_key (str): 動画ファイルのS3キー

    Returns:
        dict: キャプチャタイミング（秒）と説明文を含む辞書
    """
    try:
        # 動画の基本情報を取得するためのプロンプト
        prompt = f"""以下のS3動画ファイルから最適なフレームをキャプチャするタイミングを決定してください。

動画ファイル: {s3_key}

以下のJSON形式で回答してください:
{{
  "time": キャプチャする秒数（数値）,
  "caption": "フレームの説明"
}}

動画の内容を考慮して、最も代表的で重要な瞬間を選択してください。"""

        # Amazon Bedrock Claude を使用
        response = bedrock_runtime.converse(
            modelId="us.anthropic.claude-3-7-sonnet-20250219-v1:0",
            messages=[{"role": "user", "content": [{"text": prompt}]}],
            inferenceConfig={"maxTokens": 1000, "temperature": 0.7},
        )

        ai_response = response["output"]["message"]["content"][0]["text"]

        # JSONをパース
        try:
            timing_info = json.loads(ai_response)
            # デフォルト値で補完
            return {
                "time": float(timing_info.get("time", 1.0)),  # 明示的にfloat型に変換
                "caption": timing_info.get("caption", "動画フレーム"),
            }
        except json.JSONDecodeError:
            print(f"Failed to parse AI response for video timing: {ai_response}")
            return {"time": 1.0, "caption": "動画フレーム"}

    except Exception as e:
        print(f"Error in get_video_capture_timing: {str(e)}")
        return {"time": 1.0, "caption": "動画フレーム（エラー発生）"}
