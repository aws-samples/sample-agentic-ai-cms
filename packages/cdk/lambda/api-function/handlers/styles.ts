import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { StyleRepository } from '../repositories/style-repository';
import { success, error, notFound } from '../utils/response';
import { StyleSetting } from '@agentic-ai-cms/types';

const styleRepository = new StyleRepository();

function getWorkspaceId(event: APIGatewayProxyEvent): string {
  const workspaceId =
    event.headers['x-workspace-id'] || event.queryStringParameters?.workspaceId;
  if (!workspaceId) {
    throw new Error('Workspace ID is required');
  }
  return workspaceId;
}

export async function listStyles(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    const workspaceId = getWorkspaceId(event);
    const styles = await styleRepository.list(workspaceId);
    return success(styles);
  } catch (err) {
    console.error('Error listing styles:', err);
    return error('Failed to list styles', 500);
  }
}

export async function createStyle(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    if (!event.body) {
      return error('Request body is required');
    }

    const workspaceId = getWorkspaceId(event);
    const data = JSON.parse(event.body) as Omit<
      StyleSetting,
      'id' | 'createdAt' | 'updatedAt'
    >;
    const style = await styleRepository.create(workspaceId, data);
    return success(style, 201);
  } catch (err) {
    console.error('Error creating style:', err);
    return error('Failed to create style', 500);
  }
}

export async function getStyle(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const styleId = matches?.[0];
    if (!styleId) {
      return error('Style ID is required');
    }

    const workspaceId = getWorkspaceId(event);
    const style = await styleRepository.get(workspaceId, styleId);
    if (!style) {
      return notFound('Style not found');
    }

    return success(style);
  } catch (err) {
    console.error('Error getting style:', err);
    return error('Failed to get style', 500);
  }
}

export async function updateStyle(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const styleId = matches?.[0];
    if (!styleId) {
      return error('Style ID is required');
    }

    if (!event.body) {
      return error('Request body is required');
    }

    const workspaceId = getWorkspaceId(event);
    const data = JSON.parse(event.body) as Partial<
      Omit<StyleSetting, 'id' | 'createdAt'>
    >;
    const style = await styleRepository.update(workspaceId, styleId, data);

    if (!style) {
      return notFound('Style not found');
    }

    return success(style);
  } catch (err) {
    console.error('Error updating style:', err);
    return error('Failed to update style', 500);
  }
}

export async function deleteStyle(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const styleId = matches?.[0];
    if (!styleId) {
      return error('Style ID is required');
    }

    const workspaceId = getWorkspaceId(event);
    const deleted = await styleRepository.delete(workspaceId, styleId);
    if (!deleted) {
      return notFound('Style not found');
    }

    return success({ message: 'Style deleted successfully' });
  } catch (err) {
    console.error('Error deleting style:', err);
    return error('Failed to delete style', 500);
  }
}
