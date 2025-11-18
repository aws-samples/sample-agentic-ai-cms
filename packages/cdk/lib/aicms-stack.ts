import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { CognitoConstruct } from './construct/cognito-construct';
import { DynamoDBConstruct } from './construct/dynamodb-construct';
import { S3BucketsConstruct } from './construct/s3-construct';
import { ApiConstruct } from './construct/api-construct';
import { AgentCoreConstruct } from './construct/agent-core';
import { MediaProcessingConstruct } from './construct/media-processing-construct';
import { applyCdkNagSuppressions } from './utils/cdk-nag.config';

export interface AICMSStackProps extends cdk.StackProps {
  readonly allowedOrigins: string[];
}

export class AICMSStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: AICMSStackProps) {
    super(scope, id, props);

    const { allowedOrigins } = props;

    // Cognito User Pool
    const cognito = new CognitoConstruct(this, 'Cognito');

    // Single DynamoDB Table
    const dynamoDb = new DynamoDBConstruct(this, 'DB');

    // S3 Buckets
    const s3Buckets = new S3BucketsConstruct(this, 'S3');

    // Agent
    new AgentCoreConstruct(this, 'AgentCore', {
      env: '',
      authenticatedRole: cognito.authenticatedRole,
    });

    // Media Processing with Lambda and Step Functions
    const mediaProcessing = new MediaProcessingConstruct(
      this,
      'MediaProcessing',
      {
        assetsBucket: s3Buckets.assetsBucket,
        mainTable: dynamoDb.mainTable,
      }
    );

    // API with Lambda and Gateway
    new ApiConstruct(this, 'Api', {
      allowedOrigins,
      mainTable: dynamoDb.mainTable,
      userPool: cognito.userPool,
      uploadBucket: s3Buckets.assetsBucket,
      stateMachine: mediaProcessing.stateMachine,
    });

    // Apply CDK Nag suppressions
    applyCdkNagSuppressions(this);
  }
}
