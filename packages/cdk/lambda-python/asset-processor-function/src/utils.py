"""
Asset Processor Lambda - Utility Functions
"""
import boto3
import os
import base64
from datetime import datetime
from decimal import Decimal
from typing import Dict, Any, Optional

# AWS クライアントの初期化
s3_client = boto3.client('s3')
dynamodb = boto3.resource('dynamodb')

# 環境変数
TABLE_NAME = os.environ.get('TABLE_NAME')
S3_BUCKET = os.environ.get('S3_BUCKET')

def convert_floats_to_decimal(obj: Any) -> Any:
    """
    辞書内のFloat値をDecimal型に再帰的に変換する関数
    DynamoDBはFloat型をサポートしていないため、Decimal型に変換が必要
    """
    if isinstance(obj, dict):
        return {key: convert_floats_to_decimal(value) for key, value in obj.items()}
    elif isinstance(obj, list):
        return [convert_floats_to_decimal(item) for item in obj]
    elif isinstance(obj, float):
        return Decimal(str(obj))
    else:
        return obj

def get_file_base64_data(bucket: str, key: str, max_size_mb: int = 10) -> Optional[str]:
    """
    S3からファイルを取得してBase64エンコードする
    ファイルサイズが制限を超える場合はNoneを返す
    """
    try:
        print(f"🔍 get_file_base64_data: Checking file {key} in bucket {bucket}")
        
        # ファイルのメタデータを取得してサイズを確認
        print(f"🔍 Getting file metadata...")
        response = s3_client.head_object(Bucket=bucket, Key=key)
        file_size = response.get('ContentLength', 0)
        print(f"🔍 File size: {file_size} bytes ({file_size / 1024:.1f} KB)")
        
        # サイズ制限チェック（デフォルト10MB）
        max_size_bytes = max_size_mb * 1024 * 1024
        if file_size > max_size_bytes:
            print(f"❌ File {key} is too large ({file_size} bytes > {max_size_bytes} bytes)")
            return None
        
        # ファイルを取得
        print(f"🔍 Downloading file content...")
        obj = s3_client.get_object(Bucket=bucket, Key=key)
        file_content = obj['Body'].read()
        print(f"🔍 Downloaded {len(file_content)} bytes")
        
        # Base64エンコード
        print(f"🔍 Encoding to base64...")
        base64_data = base64.b64encode(file_content).decode('utf-8')
        
        print(f"✅ Successfully encoded file {key} to base64 ({len(base64_data)} chars)")
        return base64_data
        
    except Exception as e:
        print(f"❌ Error getting file {key} from S3: {str(e)}")
        print(f"❌ Exception type: {type(e).__name__}")
        import traceback
        print(f"❌ Traceback: {traceback.format_exc()}")
        return None

def update_asset_status(
    workspace_id: str,
    asset_group_id: str,
    asset_id: str, 
    status: str, 
    processing_result: Optional[Dict[str, Any]] = None, 
    s3_key: Optional[str] = None,
    mime_type: Optional[str] = None,
    original_filename: Optional[str] = None
) -> None:
    """
    アセットのステータスを更新する関数
    
    Args:
        workspace_id: ワークスペースID
        asset_group_id: アセットグループID
        asset_id: アセットID
        status: 新しいステータス
        processing_result: 処理結果の辞書
        s3_key: S3オブジェクトのキー
        mime_type: ファイルのMIMEタイプ
        original_filename: 元のファイル名
    """
    try:
        table = dynamodb.Table(TABLE_NAME)
        
        # 更新データの準備
        update_expression = "SET #status = :status, #updatedAt = :updatedAt"
        expression_attribute_names = {
            '#status': 'status',
            '#updatedAt': 'updatedAt'
        }
        expression_attribute_values = {
            ':status': status,
            ':updatedAt': datetime.now().isoformat()
        }
        
        # 処理結果がある場合は追加
        if processing_result:
            # Float値をDecimal型に変換
            processing_result = convert_floats_to_decimal(processing_result)
            
            # 元ファイルのBase64データを取得して追加
            if s3_key and mime_type:
                # 画像またはPDFファイルの場合のみBase64データを取得
                if mime_type.startswith('image/') or mime_type == 'application/pdf':
                    print(f"Attempting to get base64 data for {mime_type} file: {original_filename}")
                    print(f"S3 bucket: {S3_BUCKET}, S3 key: {s3_key}")
                    
                    file_base64 = get_file_base64_data(S3_BUCKET, s3_key)
                    if file_base64:
                        if 'originalFile' not in processing_result:
                            processing_result['originalFile'] = {}
                        
                        processing_result['originalFile'].update({
                            'base64Data': file_base64,
                            'mimeType': mime_type,
                            'name': original_filename or s3_key.split('/')[-1],
                            'size': len(file_base64)
                        })
                        print(f"✓ Successfully added base64 data for {mime_type} file: {original_filename} ({len(file_base64)} chars)")
                    else:
                        print(f"✗ Failed to get base64 data for {mime_type} file: {original_filename}")
                        # Base64データの取得に失敗した場合でも、ファイル情報は保存
                        if 'originalFile' not in processing_result:
                            processing_result['originalFile'] = {}
                        
                        processing_result['originalFile'].update({
                            'mimeType': mime_type,
                            'name': original_filename or s3_key.split('/')[-1],
                            'base64Error': 'Failed to retrieve base64 data'
                        })
                        print(f"Added file metadata without base64 data for: {original_filename}")
            
            update_expression += ", #processingResult = :processingResult"
            expression_attribute_names['#processingResult'] = 'processingResult'
            expression_attribute_values[':processingResult'] = processing_result
        
        # DynamoDBを更新（新しいPK/SK構造）
        table.update_item(
            Key={
                'PK': f'workspace#{workspace_id}#asset-group#{asset_group_id}',
                'SK': f'asset#{asset_id}'
            },
            UpdateExpression=update_expression,
            ExpressionAttributeNames=expression_attribute_names,
            ExpressionAttributeValues=expression_attribute_values
        )
        
        print(f"Successfully updated asset {asset_id} with status: {status}")
        
    except Exception as e:
        print(f"Error updating asset {asset_id}: {str(e)}")
        raise 