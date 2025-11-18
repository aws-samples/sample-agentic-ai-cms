import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { success, error, notFound } from '../utils/response';
import { FactCheckRepository } from '../repositories/fact-check-repository';

const factCheckRepository = new FactCheckRepository();

function getWorkspaceId(event: APIGatewayProxyEvent): string {
  const workspaceId =
    event.headers['x-workspace-id'] || event.queryStringParameters?.workspaceId;
  if (!workspaceId) {
    throw new Error('Workspace ID is required');
  }
  return workspaceId;
}

export async function performFactCheck(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const assetGroupId = matches?.[0];
    if (!assetGroupId) {
      return error('Asset Group ID is required');
    }

    if (!event.body) {
      return error('Request body is required');
    }

    const workspaceId = getWorkspaceId(event);
    const requestData = JSON.parse(event.body);

    // リクエストデータの検証
    if (!requestData.facts || !Array.isArray(requestData.facts)) {
      return error('Facts array is required');
    }

    if (!requestData.results || !Array.isArray(requestData.results)) {
      return error('Results array is required');
    }

    console.log('Saving fact check report:', {
      workspaceId,
      assetGroupId,
      factsCount: requestData.facts.length,
      resultsCount: requestData.results.length,
    });

    // ファクトチェックレポートを保存
    const report = await factCheckRepository.create(workspaceId, assetGroupId, {
      content: requestData.content || '',
      assetGroupId,
      facts: requestData.facts,
      results: requestData.results,
      overallAccuracy: requestData.overallAccuracy || 0,
      summary: requestData.summary || '',
      modelId: requestData.modelId,
      searchEnabled: requestData.searchEnabled,
    });

    return success(report);
  } catch (err) {
    console.error('Error saving fact check report:', err);
    return error('Failed to save fact check report', 500);
  }
}

export async function getFactCheckReports(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const assetGroupId = matches?.[0];
    if (!assetGroupId) {
      return error('Asset Group ID is required');
    }

    const workspaceId = getWorkspaceId(event);

    console.log('Getting fact check reports:', { workspaceId, assetGroupId });

    const reports = await factCheckRepository.list(workspaceId, assetGroupId);
    return success(reports);
  } catch (err) {
    console.error('Error getting fact check reports:', err);
    return error('Failed to get fact check reports', 500);
  }
}

export async function getFactCheckReport(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const assetGroupId = matches?.[0];
    const reportId = matches?.[1];
    if (!assetGroupId || !reportId) {
      return error('Asset Group ID and Report ID are required');
    }

    const workspaceId = getWorkspaceId(event);

    console.log('Getting fact check report:', {
      workspaceId,
      assetGroupId,
      reportId,
    });

    const report = await factCheckRepository.get(
      workspaceId,
      assetGroupId,
      reportId
    );
    if (!report) {
      return notFound('Report not found');
    }

    return success(report);
  } catch (err) {
    console.error('Error getting fact check report:', err);
    return error('Failed to get fact check report', 500);
  }
}

export async function updateFactCheckReport(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const assetGroupId = matches?.[0];
    const reportId = matches?.[1];
    if (!assetGroupId || !reportId) {
      return error('Asset Group ID and Report ID are required');
    }

    if (!event.body) {
      return error('Request body is required');
    }

    const workspaceId = getWorkspaceId(event);
    const updates = JSON.parse(event.body);
    const report = await factCheckRepository.update(
      workspaceId,
      assetGroupId,
      reportId,
      updates
    );

    if (!report) {
      return notFound('Report not found');
    }

    return success(report);
  } catch (err) {
    console.error('Error updating fact check report:', err);
    return error('Failed to update fact check report', 500);
  }
}

export async function deleteFactCheckReport(
  event: APIGatewayProxyEvent,
  matches?: string[]
): Promise<APIGatewayProxyResult> {
  try {
    const assetGroupId = matches?.[0];
    const reportId = matches?.[1];
    if (!assetGroupId || !reportId) {
      return error('Asset Group ID and Report ID are required');
    }

    const workspaceId = getWorkspaceId(event);
    const deleted = await factCheckRepository.delete(
      workspaceId,
      assetGroupId,
      reportId
    );
    if (!deleted) {
      return notFound('Report not found');
    }

    return success({ message: 'Report deleted successfully' });
  } catch (err) {
    console.error('Error deleting fact check report:', err);
    return error('Failed to delete fact check report', 500);
  }
}
