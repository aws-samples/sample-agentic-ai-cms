import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { PromptRepository } from '../repositories/prompt-repository';
import { success, error, notFound } from '../utils/response';
import { PromptSetting } from '@agentic-ai-cms/types';

const promptRepository = new PromptRepository();

function getWorkspaceId(event: APIGatewayProxyEvent): string {
  const workspaceId =
    event.headers['x-workspace-id'] || event.queryStringParameters?.workspaceId;
  if (!workspaceId) {
    throw new Error('Workspace ID is required');
  }
  return workspaceId;
}

export async function listPrompts(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    const workspaceId = getWorkspaceId(event);
    const prompts = await promptRepository.list(workspaceId);
    return success(prompts);
  } catch (err) {
    console.error('Error listing prompts:', err);
    return error('Failed to list prompts', 500);
  }
}

export async function createPrompt(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    if (!event.body) {
      return error('Request body is required');
    }

    const workspaceId = getWorkspaceId(event);
    const data = JSON.parse(event.body) as Omit<
      PromptSetting,
      'id' | 'createdAt' | 'updatedAt'
    >;
    const prompt = await promptRepository.create(workspaceId, data);
    return success(prompt, 201);
  } catch (err) {
    console.error('Error creating prompt:', err);
    return error('Failed to create prompt', 500);
  }
}

export async function getPrompt(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const promptId = matches?.[0];
    if (!promptId) {
      return error('Prompt ID is required');
    }

    const workspaceId = getWorkspaceId(event);
    const prompt = await promptRepository.get(workspaceId, promptId);
    if (!prompt) {
      return notFound('Prompt not found');
    }

    return success(prompt);
  } catch (err) {
    console.error('Error getting prompt:', err);
    return error('Failed to get prompt', 500);
  }
}

export async function updatePrompt(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const promptId = matches?.[0];
    if (!promptId) {
      return error('Prompt ID is required');
    }

    if (!event.body) {
      return error('Request body is required');
    }

    const workspaceId = getWorkspaceId(event);
    const data = JSON.parse(event.body) as Partial<
      Omit<PromptSetting, 'id' | 'createdAt'>
    >;
    const prompt = await promptRepository.update(workspaceId, promptId, data);

    if (!prompt) {
      return notFound('Prompt not found');
    }

    return success(prompt);
  } catch (err) {
    console.error('Error updating prompt:', err);
    return error('Failed to update prompt', 500);
  }
}

export async function deletePrompt(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const promptId = matches?.[0];
    if (!promptId) {
      return error('Prompt ID is required');
    }

    const workspaceId = getWorkspaceId(event);
    const deleted = await promptRepository.delete(workspaceId, promptId);
    if (!deleted) {
      return notFound('Prompt not found');
    }

    return success({ message: 'Prompt deleted successfully' });
  } catch (err) {
    console.error('Error deleting prompt:', err);
    return error('Failed to delete prompt', 500);
  }
}
