import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { SFNClient, StartExecutionCommand } from '@aws-sdk/client-sfn';
import { AssetRepository } from '../repositories/asset-repository';
import { success, error, notFound } from '../utils/response';
import { Asset } from '@agentic-ai-cms/types';

const assetRepository = new AssetRepository();

function getWorkspaceId(event: APIGatewayProxyEvent): string {
  const workspaceId =
    event.headers['x-workspace-id'] || event.queryStringParameters?.workspaceId;
  if (!workspaceId) {
    throw new Error('Workspace ID is required');
  }
  return workspaceId;
}

function getAssetGroupId(
  event: APIGatewayProxyEvent,
  matches?: string[]
): string {
  const assetGroupId = matches?.[0];
  if (!assetGroupId) {
    throw new Error('Asset Group ID is required');
  }
  return assetGroupId;
}

export async function listAssets(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const workspaceId = getWorkspaceId(event);
    const assetGroupId = getAssetGroupId(event, matches);
    const assets = await assetRepository.list(workspaceId, assetGroupId);
    return success(assets);
  } catch (err) {
    console.error('Error listing assets:', err);
    return error('Failed to list assets', 500);
  }
}

export async function createAsset(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    if (!event.body) {
      return error('Request body is required');
    }

    const workspaceId = getWorkspaceId(event);
    const assetGroupId = getAssetGroupId(event, matches);
    const data = JSON.parse(event.body) as Omit<
      Asset,
      'id' | 'createdAt' | 'updatedAt'
    >;

    console.log('createAsset: Request data', {
      workspaceId,
      assetGroupId,
      data,
      hasS3Key: !!data.s3Key,
    });

    const asset = await assetRepository.create(workspaceId, assetGroupId, data);

    console.log('createAsset: Created asset', {
      assetId: asset.id,
      s3Key: asset.s3Key,
      hasS3Key: !!asset.s3Key,
    });

    return success(asset, 201);
  } catch (err) {
    console.error('Error creating asset:', err);
    return error('Failed to create asset', 500);
  }
}

export async function getAsset(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const assetGroupId = matches?.[0];
    const assetId = matches?.[1];
    if (!assetGroupId || !assetId) {
      return error('Asset Group ID and Asset ID are required');
    }

    const workspaceId = getWorkspaceId(event);
    const asset = await assetRepository.get(workspaceId, assetGroupId, assetId);
    if (!asset) {
      return notFound('Asset not found');
    }

    return success(asset);
  } catch (err) {
    console.error('Error getting asset:', err);
    return error('Failed to get asset', 500);
  }
}

export async function updateAsset(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const assetGroupId = matches?.[0];
    const assetId = matches?.[1];
    if (!assetGroupId || !assetId) {
      return error('Asset Group ID and Asset ID are required');
    }

    if (!event.body) {
      return error('Request body is required');
    }

    const workspaceId = getWorkspaceId(event);
    const data = JSON.parse(event.body) as Partial<
      Omit<Asset, 'id' | 'createdAt'>
    >;
    const asset = await assetRepository.update(
      workspaceId,
      assetGroupId,
      assetId,
      data
    );

    if (!asset) {
      return notFound('Asset not found');
    }

    return success(asset);
  } catch (err) {
    console.error('Error updating asset:', err);
    return error('Failed to update asset', 500);
  }
}

export async function analyzeAsset(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const assetGroupId = matches?.[0];
    const assetId = matches?.[1];
    if (!assetGroupId || !assetId) {
      return error('Asset Group ID and Asset ID are required');
    }

    const workspaceId = getWorkspaceId(event);

    // アセットの存在確認
    const asset = await assetRepository.get(workspaceId, assetGroupId, assetId);
    if (!asset) {
      return notFound('Asset not found');
    }

    // S3キーの存在確認
    if (!asset.s3Key || asset.s3Key.trim() === '') {
      return error(
        'アセットにS3キーが設定されていません。ファイルがアップロードされていない可能性があります。'
      );
    }

    // アセットのステータスを「処理中」に更新
    await assetRepository.update(workspaceId, assetGroupId, assetId, {
      status: 'processing',
    });

    // Step Functions State Machineを実行
    const sfnClient = new SFNClient({});
    const stateMachineArn = process.env.STEP_FUNCTIONS_ARN;

    if (!stateMachineArn) {
      return error('Step Functions State Machine is not configured', 500);
    }

    const input = {
      workspace_id: workspaceId,
      asset_group_id: assetGroupId,
      asset_id: assetId,
      s3_key: asset.s3Key,
      mime_type: asset.mimeType || '',
      user_id: 'default',
      is_retry: true,
    };

    const executionName = `retry-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const command = new StartExecutionCommand({
      stateMachineArn,
      input: JSON.stringify(input),
      name: executionName,
    });

    await sfnClient.send(command);

    return success({
      success: true,
      message: 'アセット分析を開始しました',
      assetId,
      status: 'processing',
    });
  } catch (err) {
    console.error('アセット分析開始エラー:', err);

    // エラーが発生した場合、アセットのステータスを「失敗」に更新
    try {
      const assetGroupId = matches?.[0];
      const assetId = matches?.[1];
      if (assetGroupId && assetId) {
        const workspaceId = getWorkspaceId(event);
        await assetRepository.update(workspaceId, assetGroupId, assetId, {
          status: 'error',
          error: err instanceof Error ? err.message : '分析開始に失敗しました',
        });
      }
    } catch (updateError) {
      console.error('アセットステータス更新エラー:', updateError);
    }

    return error('Failed to analyze asset', 500);
  }
}

export async function deleteAsset(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const assetGroupId = matches?.[0];
    const assetId = matches?.[1];
    if (!assetGroupId || !assetId) {
      return error('Asset Group ID and Asset ID are required');
    }

    const workspaceId = getWorkspaceId(event);
    const deleted = await assetRepository.delete(
      workspaceId,
      assetGroupId,
      assetId
    );
    if (!deleted) {
      return notFound('Asset not found');
    }

    return success({ message: 'Asset deleted successfully' });
  } catch (err) {
    console.error('Error deleting asset:', err);
    return error('Failed to delete asset', 500);
  }
}
