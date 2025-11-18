import * as cdk from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { Construct } from 'constructs';
import { NagSuppressions } from 'cdk-nag';
import * as path from 'path';

export interface ApiConstructProps {
  readonly allowedOrigins: string[];
  readonly mainTable: cdk.aws_dynamodb.Table;
  readonly userPool: cognito.UserPool;
  readonly uploadBucket: cdk.aws_s3.Bucket;
  readonly stateMachine: cdk.aws_stepfunctions.StateMachine;
}

export class ApiConstruct extends Construct {
  public readonly lambdaFunction: lambda.Function;
  public readonly api: apigateway.RestApi;
  public readonly authorizer: apigateway.CognitoUserPoolsAuthorizer;

  constructor(scope: Construct, id: string, props: ApiConstructProps) {
    super(scope, id);

    // Lambda Function
    this.lambdaFunction = new NodejsFunction(this, 'APIFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'handler',
      entry: path.join(__dirname, '../../lambda/api-function/index.ts'),
      timeout: cdk.Duration.seconds(30),
      memorySize: 512,
      environment: {
        ALLOWED_ORIGINS: props.allowedOrigins.join(','),
        TABLE_NAME: props.mainTable.tableName,
        BUCKET_NAME: props.uploadBucket.bucketName,
        STEP_FUNCTIONS_ARN: props.stateMachine.stateMachineArn,
      },
    });

    props.mainTable.grantReadWriteData(this.lambdaFunction);
    props.uploadBucket.grantReadWrite(this.lambdaFunction);
    props.stateMachine.grantStartExecution(this.lambdaFunction);

    // Cognito Authorizer
    this.authorizer = new apigateway.CognitoUserPoolsAuthorizer(
      this,
      'Authorizer',
      {
        cognitoUserPools: [props.userPool],
      }
    );

    // API Gateway
    this.api = new apigateway.RestApi(this, 'Api', {
      restApiName: 'AI CMS API',
      description: 'AI CMS REST API',
      cloudWatchRole: true,
      deployOptions: {
        stageName: 'prod',
        accessLogDestination: new apigateway.LogGroupLogDestination(
          new logs.LogGroup(this, 'ApiAccessLogGroup', {
            retention: logs.RetentionDays.ONE_WEEK,
            removalPolicy: cdk.RemovalPolicy.DESTROY,
          })
        ),
        accessLogFormat: apigateway.AccessLogFormat.jsonWithStandardFields(),
        loggingLevel: apigateway.MethodLoggingLevel.INFO,
        dataTraceEnabled: true,
        metricsEnabled: true,
      },
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: [
          'Content-Type',
          'Authorization',
          'X-Amz-Date',
          'X-Api-Key',
          'X-Amz-Security-Token',
          'X-Amz-User-Agent',
          'X-Workspace-Id',
          'x-workspace-id',
        ],
      },
    });

    const apiIntegration = new apigateway.LambdaIntegration(
      this.lambdaFunction
    );

    // Routes - Direct proxy on root
    this.api.root.addProxy({
      defaultIntegration: apiIntegration,
      defaultMethodOptions: {
        authorizer: this.authorizer,
        authorizationType: apigateway.AuthorizationType.COGNITO,
      },
    });

    // The proxy creates an ANY method on root that CDK Nag doesn't recognize as authorized
    // Suppress the warnings since authorization is properly configured
    NagSuppressions.addResourceSuppressions(this.api.root, [
      {
        id: 'AwsSolutions-APIG4',
        reason:
          'Root proxy method has Cognito authorization configured via defaultMethodOptions',
      },
      {
        id: 'AwsSolutions-COG4',
        reason:
          'Root proxy method has Cognito authorization configured via defaultMethodOptions',
      },
    ]);

    // Health check (no auth required)
    const healthResource = this.api.root.addResource('health');
    const healthMethod = healthResource.addMethod('GET', apiIntegration);

    // Suppress CDK Nag warnings for health endpoint
    NagSuppressions.addResourceSuppressions(healthMethod, [
      {
        id: 'AwsSolutions-APIG4',
        reason:
          'Health check endpoint intentionally does not require authorization',
      },
      {
        id: 'AwsSolutions-COG4',
        reason:
          'Health check endpoint intentionally does not require Cognito authorization',
      },
    ]);

    // Suppress CDK Nag warnings for API Gateway
    NagSuppressions.addResourceSuppressions(this.api, [
      {
        id: 'AwsSolutions-APIG2',
        reason: 'Request validation handled at Lambda function level',
      },
      {
        id: 'AwsSolutions-APIG3',
        reason: 'WAF not required for development environment',
      },
    ]);

    // Suppress deployment stage warnings
    NagSuppressions.addResourceSuppressions(this.api.deploymentStage, [
      {
        id: 'AwsSolutions-APIG3',
        reason: 'WAF not required for development environment',
      },
    ]);

    new cdk.CfnOutput(this, 'ApiUrl', {
      value: this.api.url,
      description: 'API Gateway URL',
    });
  }
}
