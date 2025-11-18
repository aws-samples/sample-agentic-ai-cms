import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  DeleteCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { v7 as uuidv7 } from 'uuid';
import { BaseEntity } from '@agentic-ai-cms/types';

const dynamoDb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE_NAME = process.env.TABLE_NAME!;

export class NestedBaseRepository<T extends BaseEntity> {
  constructor(protected prefix: string) {}

  protected getPK(workspaceId: string, parentId: string): string {
    return `workspace#${workspaceId}#asset-group#${parentId}`;
  }

  protected getSK(id: string): string {
    return `${this.prefix}#${id}`;
  }

  async create(
    workspaceId: string,
    parentId: string,
    data: Omit<T, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<T> {
    const id = uuidv7();
    const now = new Date().toISOString();

    const item: T = {
      ...data,
      id,
      createdAt: now,
      updatedAt: now,
    } as T;

    await dynamoDb.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: {
          ...item,
          PK: this.getPK(workspaceId, parentId),
          SK: this.getSK(id),
        },
      })
    );

    return item;
  }

  async get(
    workspaceId: string,
    parentId: string,
    id: string
  ): Promise<T | null> {
    const result = await dynamoDb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: this.getPK(workspaceId, parentId),
          SK: this.getSK(id),
        },
      })
    );

    if (!result.Item) return null;

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { PK, SK, ...item } = result.Item;
    return item as T;
  }

  async update(
    workspaceId: string,
    parentId: string,
    id: string,
    data: Partial<Omit<T, 'id' | 'createdAt'>>
  ): Promise<T | null> {
    const existing = await this.get(workspaceId, parentId, id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const updateExpressions: string[] = [];
    const attributeNames: Record<string, string> = {};
    const attributeValues: Record<string, unknown> = {};

    Object.entries(data).forEach(([key, value], index) => {
      const attrName = `#attr${index}`;
      const attrValue = `:val${index}`;
      updateExpressions.push(`${attrName} = ${attrValue}`);
      attributeNames[attrName] = key;
      attributeValues[attrValue] = value;
    });

    // updatedAtは常に現在時刻で更新
    updateExpressions.push('#updatedAt = :updatedAt');
    attributeNames['#updatedAt'] = 'updatedAt';
    attributeValues[':updatedAt'] = now;

    await dynamoDb.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: this.getPK(workspaceId, parentId),
          SK: this.getSK(id),
        },
        UpdateExpression: `SET ${updateExpressions.join(', ')}`,
        ExpressionAttributeNames: attributeNames,
        ExpressionAttributeValues: attributeValues,
      })
    );

    return { ...existing, ...data, updatedAt: now };
  }

  async delete(
    workspaceId: string,
    parentId: string,
    id: string
  ): Promise<boolean> {
    const existing = await this.get(workspaceId, parentId, id);
    if (!existing) return false;

    await dynamoDb.send(
      new DeleteCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: this.getPK(workspaceId, parentId),
          SK: this.getSK(id),
        },
      })
    );

    return true;
  }

  async list(workspaceId: string, parentId: string, limit = 50): Promise<T[]> {
    const result = await dynamoDb.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: '#pk = :pk AND begins_with(#sk, :prefix)',
        ExpressionAttributeNames: {
          '#pk': 'PK',
          '#sk': 'SK',
        },
        ExpressionAttributeValues: {
          ':pk': this.getPK(workspaceId, parentId),
          ':prefix': `${this.prefix}#`,
        },
        ScanIndexForward: false,
        Limit: Math.min(limit, 100),
      })
    );

    return (result.Items || []).map((item) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { PK, SK, ...data } = item;
      return data as T;
    });
  }
}
