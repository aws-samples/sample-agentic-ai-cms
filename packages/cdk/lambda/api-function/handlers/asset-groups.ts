import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { AssetGroupRepository } from '../repositories/asset-group-repository';
import { success, error, notFound } from '../utils/response';
import { AssetGroup } from '@agentic-ai-cms/types';

const assetGroupRepository = new AssetGroupRepository();

function getWorkspaceId(event: APIGatewayProxyEvent): string {
  const workspaceId =
    event.headers['x-workspace-id'] || event.queryStringParameters?.workspaceId;
  if (!workspaceId) {
    throw new Error('Workspace ID is required');
  }
  return workspaceId;
}

export async function listAssetGroups(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    const workspaceId = getWorkspaceId(event);
    const assetGroups = await assetGroupRepository.list(workspaceId);
    return success(assetGroups);
  } catch (err) {
    console.error('Error listing asset groups:', err);
    return error('Failed to list asset groups', 500);
  }
}

export async function createAssetGroup(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    if (!event.body) {
      return error('Request body is required');
    }

    const workspaceId = getWorkspaceId(event);
    const data = JSON.parse(event.body) as Omit<
      AssetGroup,
      'id' | 'createdAt' | 'updatedAt'
    >;
    const assetGroup = await assetGroupRepository.create(workspaceId, data);
    return success(assetGroup, 201);
  } catch (err) {
    console.error('Error creating asset group:', err);
    return error('Failed to create asset group', 500);
  }
}

export async function getAssetGroup(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const assetGroupId = matches?.[0];
    if (!assetGroupId) {
      return error('Asset group ID is required');
    }

    const workspaceId = getWorkspaceId(event);
    const assetGroup = await assetGroupRepository.get(
      workspaceId,
      assetGroupId
    );
    if (!assetGroup) {
      return notFound('Asset group not found');
    }

    return success(assetGroup);
  } catch (err) {
    console.error('Error getting asset group:', err);
    return error('Failed to get asset group', 500);
  }
}

export async function updateAssetGroup(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const assetGroupId = matches?.[0];
    if (!assetGroupId) {
      return error('Asset group ID is required');
    }

    if (!event.body) {
      return error('Request body is required');
    }

    const workspaceId = getWorkspaceId(event);
    const data = JSON.parse(event.body) as Partial<
      Omit<AssetGroup, 'id' | 'createdAt'>
    >;
    const assetGroup = await assetGroupRepository.update(
      workspaceId,
      assetGroupId,
      data
    );

    if (!assetGroup) {
      return notFound('Asset group not found');
    }

    return success(assetGroup);
  } catch (err) {
    console.error('Error updating asset group:', err);
    return error('Failed to update asset group', 500);
  }
}

export async function deleteAssetGroup(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const assetGroupId = matches?.[0];
    if (!assetGroupId) {
      return error('Asset group ID is required');
    }

    const workspaceId = getWorkspaceId(event);
    const deleted = await assetGroupRepository.delete(
      workspaceId,
      assetGroupId
    );
    if (!deleted) {
      return notFound('Asset group not found');
    }

    return success({ message: 'Asset group deleted successfully' });
  } catch (err) {
    console.error('Error deleting asset group:', err);
    return error('Failed to delete asset group', 500);
  }
}
