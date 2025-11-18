import { APIGatewayProxyEvent } from 'aws-lambda';

/**
 * Extract user ID from API Gateway event
 */
export function getUserIdFromEvent(event: APIGatewayProxyEvent): string {
  const userId = event.requestContext.authorizer!.claims['cognito:username'];
  if (!userId) {
    throw new Error('User not authenticated');
  }
  return userId;
}
