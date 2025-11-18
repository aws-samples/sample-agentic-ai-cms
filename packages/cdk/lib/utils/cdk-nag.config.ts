import { NagSuppressions } from 'cdk-nag';
import { Stack } from 'aws-cdk-lib';

export function applyCdkNagSuppressions(stack: Stack) {
  // Suppress acceptable IAM wildcard permissions
  NagSuppressions.addStackSuppressions(stack, [
    {
      id: 'AwsSolutions-IAM5',
      reason: 'S3 wildcard permissions are required for bucket operations',
      appliesTo: [
        'Action::s3:Abort*',
        'Action::s3:DeleteObject*',
        'Action::s3:GetBucket*',
        'Action::s3:GetObject*',
        'Action::s3:List*',
        'Resource::<S3AssetsBucket74E2EBF7.Arn>/*',
      ],
    },
    {
      id: 'AwsSolutions-IAM5',
      reason:
        'Bedrock requires wildcard permissions for foundation models and runtime operations',
      appliesTo: [
        'Resource::arn:aws:bedrock:*::foundation-model/*',
        'Resource::arn:aws:bedrock:ap-northeast-1:867115166077:*',
        'Resource::arn:aws:bedrock-agentcore:ap-northeast-1:867115166077:workload-identity-directory/default/workload-identity/*',
        'Resource::<AgentCoreRuntime326B478F.AgentRuntimeArn>*',
      ],
    },
    {
      id: 'AwsSolutions-IAM5',
      reason:
        'CloudWatch Logs requires wildcard permissions for log groups and streams',
      appliesTo: [
        'Resource::arn:aws:logs:ap-northeast-1:867115166077:log-group:/aws/bedrock-agentcore/runtimes/*',
        'Resource::arn:aws:logs:ap-northeast-1:867115166077:log-group:*',
        'Resource::arn:aws:logs:ap-northeast-1:867115166077:log-group:/aws/bedrock-agentcore/runtimes/*:log-stream:*',
      ],
    },
    {
      id: 'AwsSolutions-IAM5',
      reason: 'ECR and Lambda function invocation require wildcard permissions',
      appliesTo: [
        'Resource::arn:aws:ecr:ap-northeast-1:867115166077:repository/*',
        'Resource::<MediaProcessingAssetProcessorFunctionC23696D6.Arn>:*',
        'Resource::*',
      ],
    },
    {
      id: 'AwsSolutions-IAM4',
      reason:
        'AWS managed policies are acceptable for basic Lambda execution and Transcribe access',
      appliesTo: [
        'Policy::arn:<AWS::Partition>:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole',
        'Policy::arn:<AWS::Partition>:iam::aws:policy/AmazonTranscribeReadOnlyAccess',
        'Policy::arn:<AWS::Partition>:iam::aws:policy/service-role/AmazonAPIGatewayPushToCloudWatchLogs',
      ],
    },
    {
      id: 'AwsSolutions-COG2',
      reason: 'MFA is not required for this development/demo application',
    },
    {
      id: 'AwsSolutions-COG3',
      reason:
        'Advanced Security Mode requires Cognito Plus plan which is not needed for development',
    },
    {
      id: 'AwsSolutions-S1',
      reason: 'S3 access logging is not required for development environment',
    },
    {
      id: 'AwsSolutions-APIG4',
      reason:
        'Root ANY method has Cognito authorization configured but CDK Nag cannot detect it through proxy configuration',
    },
    {
      id: 'AwsSolutions-COG4',
      reason:
        'Root ANY method has Cognito authorization configured but CDK Nag cannot detect it through proxy configuration',
    },
  ]);
}
