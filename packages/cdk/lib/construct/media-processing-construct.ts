import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as sfn from 'aws-cdk-lib/aws-stepfunctions';
import * as sfnTasks from 'aws-cdk-lib/aws-stepfunctions-tasks';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as path from 'path';
import { Construct } from 'constructs';

export interface MediaProcessingConstructProps {
  assetsBucket: s3.IBucket;
  mainTable: dynamodb.Table;
}

export class MediaProcessingConstruct extends Construct {
  public readonly assetProcessorFunction: lambda.DockerImageFunction;
  public readonly stateMachine: sfn.StateMachine;

  constructor(
    scope: Construct,
    id: string,
    props: MediaProcessingConstructProps
  ) {
    super(scope, id);

    // Transcribe Service Role
    const transcribeServiceRole = new iam.Role(this, 'TranscribeServiceRole', {
      assumedBy: new iam.ServicePrincipal('transcribe.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName(
          'AmazonTranscribeReadOnlyAccess'
        ),
      ],
      inlinePolicies: {
        S3Access: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: [
                's3:GetObject',
                's3:PutObject',
                's3:DeleteObject',
                's3:ListBucket',
              ],
              resources: [
                props.assetsBucket.bucketArn,
                `${props.assetsBucket.bucketArn}/*`,
              ],
            }),
          ],
        }),
      },
    });

    // Asset Processor Lambda
    this.assetProcessorFunction = new lambda.DockerImageFunction(
      this,
      'AssetProcessorFunction',
      {
        code: lambda.DockerImageCode.fromImageAsset(
          path.join(__dirname, '../../lambda-python/asset-processor-function')
        ),
        architecture: lambda.Architecture.X86_64,
        memorySize: 2048,
        timeout: cdk.Duration.seconds(60),
        environment: {
          S3_BUCKET: props.assetsBucket.bucketName,
          TABLE_NAME: props.mainTable.tableName,
          TRANSCRIBE_ROLE_ARN: transcribeServiceRole.roleArn,
        },
      }
    );

    // Permissions
    props.assetsBucket.grantReadWrite(this.assetProcessorFunction);
    props.mainTable.grantReadWriteData(this.assetProcessorFunction);

    this.assetProcessorFunction.addToRolePolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: [
          'bedrock:InvokeModel',
          'bedrock:InvokeModelWithResponseStream',
        ],
        resources: ['*'],
      })
    );

    this.assetProcessorFunction.addToRolePolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: [
          'transcribe:StartTranscriptionJob',
          'transcribe:GetTranscriptionJob',
          'transcribe:ListTranscriptionJobs',
        ],
        resources: ['*'],
      })
    );

    this.assetProcessorFunction.addToRolePolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: ['iam:PassRole'],
        resources: [transcribeServiceRole.roleArn],
        conditions: {
          StringEquals: { 'iam:PassedToService': 'transcribe.amazonaws.com' },
        },
      })
    );

    // Step Functions Tasks
    const startProcessingTask = new sfnTasks.LambdaInvoke(
      this,
      'StartProcessing',
      {
        lambdaFunction: this.assetProcessorFunction,
        payload: sfn.TaskInput.fromObject({
          step_type: 'start_processing',
          asset_group_id: sfn.JsonPath.stringAt('$.asset_group_id'),
          asset_id: sfn.JsonPath.stringAt('$.asset_id'),
          s3_key: sfn.JsonPath.stringAt('$.s3_key'),
          mime_type: sfn.JsonPath.stringAt('$.mime_type'),
        }),
        resultPath: '$.processing_result',
      }
    );

    const checkTranscribeTask = new sfnTasks.LambdaInvoke(
      this,
      'CheckTranscribe',
      {
        lambdaFunction: this.assetProcessorFunction,
        payload: sfn.TaskInput.fromObject({
          step_type: 'check_transcribe',
          job_name: sfn.JsonPath.stringAt(
            '$.processing_result.Payload.job_name'
          ),
          asset_group_id: sfn.JsonPath.stringAt('$.asset_group_id'),
          asset_id: sfn.JsonPath.stringAt('$.asset_id'),
          s3_key: sfn.JsonPath.stringAt('$.s3_key'),
          mime_type: sfn.JsonPath.stringAt('$.mime_type'),
        }),
        resultPath: '$.transcribe_result',
      }
    );

    const processFileTask = new sfnTasks.LambdaInvoke(this, 'ProcessFile', {
      lambdaFunction: this.assetProcessorFunction,
      payload: sfn.TaskInput.fromObject({
        step_type: 'process_file',
        asset_group_id: sfn.JsonPath.stringAt('$.asset_group_id'),
        asset_id: sfn.JsonPath.stringAt('$.asset_id'),
        s3_key: sfn.JsonPath.stringAt('$.s3_key'),
        mime_type: sfn.JsonPath.stringAt('$.mime_type'),
        transcribe_result: sfn.JsonPath.objectAt(
          '$.transcribe_result.Payload.transcribe_result'
        ),
      }),
      resultPath: '$.final_result',
    });

    const processFileDirectTask = new sfnTasks.LambdaInvoke(
      this,
      'ProcessFileDirect',
      {
        lambdaFunction: this.assetProcessorFunction,
        payload: sfn.TaskInput.fromObject({
          step_type: 'process_file',
          asset_group_id: sfn.JsonPath.stringAt('$.asset_group_id'),
          asset_id: sfn.JsonPath.stringAt('$.asset_id'),
          s3_key: sfn.JsonPath.stringAt('$.s3_key'),
          mime_type: sfn.JsonPath.stringAt('$.mime_type'),
        }),
        resultPath: '$.final_result',
      }
    );

    const waitForTranscribe = new sfn.Wait(this, 'WaitForTranscribe', {
      time: sfn.WaitTime.duration(cdk.Duration.seconds(30)),
    });

    // Workflow Definition
    const routeByStatus = new sfn.Choice(this, 'RouteByStatus')
      .when(
        sfn.Condition.stringEquals(
          '$.processing_result.Payload.status',
          'transcribe_started'
        ),
        waitForTranscribe
      )
      .when(
        sfn.Condition.stringEquals(
          '$.processing_result.Payload.status',
          'ready_for_processing'
        ),
        processFileDirectTask
      )
      .otherwise(
        new sfn.Fail(this, 'ProcessingFailed', {
          cause: 'Processing failed or unknown status',
        })
      );

    const checkTranscribeStatus = new sfn.Choice(this, 'CheckTranscribeStatus')
      .when(
        sfn.Condition.stringEquals(
          '$.transcribe_result.Payload.transcribe_result.status',
          'COMPLETED'
        ),
        processFileTask
      )
      .when(
        sfn.Condition.or(
          sfn.Condition.stringEquals(
            '$.transcribe_result.Payload.transcribe_result.status',
            'IN_PROGRESS'
          ),
          sfn.Condition.stringEquals(
            '$.transcribe_result.Payload.transcribe_result.status',
            'QUEUED'
          )
        ),
        waitForTranscribe
      )
      .otherwise(
        new sfn.Fail(this, 'TranscribeFailed', {
          cause: 'Transcribe job failed or error',
        })
      );

    const definition = startProcessingTask.next(routeByStatus);
    waitForTranscribe.next(checkTranscribeTask).next(checkTranscribeStatus);
    processFileTask.next(new sfn.Succeed(this, 'ProcessingSucceeded'));
    processFileDirectTask.next(
      new sfn.Succeed(this, 'DirectProcessingSucceeded')
    );

    // State Machine
    this.stateMachine = new sfn.StateMachine(
      this,
      'AssetProcessingStateMachine',
      {
        definition,
        timeout: cdk.Duration.minutes(30),
        tracingEnabled: true,
        logs: {
          destination: new logs.LogGroup(this, 'StateMachineLogGroup', {
            retention: logs.RetentionDays.ONE_WEEK,
            removalPolicy: cdk.RemovalPolicy.DESTROY,
          }),
          level: sfn.LogLevel.ALL,
        },
      }
    );
  }
}
