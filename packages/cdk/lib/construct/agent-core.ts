import { Construct } from 'constructs';
import { Stack, RemovalPolicy, CfnOutput } from 'aws-cdk-lib';
import { Effect, IRole, Policy, PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { Repository } from 'aws-cdk-lib/aws-ecr';
import { Platform } from 'aws-cdk-lib/aws-ecr-assets';
import {
  Runtime,
  ProtocolType,
  RuntimeNetworkConfiguration,
  AgentRuntimeArtifact,
} from '@aws-cdk/aws-bedrock-agentcore-alpha';
import * as path from 'path';
import { loadMCPConfig } from '../utils/mcp-config-loader';

export interface AgentCoreConstructProps {
  env: string;
  authenticatedRole: IRole;
}

export class AgentCoreConstruct extends Construct {
  private readonly _deployedGenericRuntimeArn: string;
  private readonly _runtime: Runtime;

  constructor(scope: Construct, id: string, props: AgentCoreConstructProps) {
    super(scope, id);

    const genericMcpServers = loadMCPConfig(
      path.join(__dirname, '../../assets/mcp-configs/generic.json')
    );

    // ECR Repository
    new Repository(this, 'RuntimeRepository', {
      repositoryName: `agent-core-runtime-${Stack.of(this).stackName.toLowerCase()}`,
      imageScanOnPush: true,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    // Runtime using L2 construct
    this._runtime = new Runtime(this, 'Runtime', {
      runtimeName: `AgenticCMSRuntime${props.env}`,
      agentRuntimeArtifact: AgentRuntimeArtifact.fromAsset(
        path.join(__dirname, '../../lambda-python/agent-core-runtime'),
        { platform: Platform.LINUX_ARM64 }
      ),
      networkConfiguration: RuntimeNetworkConfiguration.usingPublicNetwork(),
      protocolConfiguration: ProtocolType.HTTP,
      environmentVariables: {
        MCP_SERVERS: JSON.stringify(genericMcpServers),
      },
    });
    this._runtime.role.addToPrincipalPolicy(
      new PolicyStatement({
        sid: 'BedrockModelInvocation',
        effect: Effect.ALLOW,
        actions: [
          'bedrock:InvokeModel',
          'bedrock:InvokeModelWithResponseStream',
        ],
        resources: ['*'],
      })
    );

    this._deployedGenericRuntimeArn = this._runtime.agentRuntimeArn;

    // Grant invoke permission to authenticated role
    props.authenticatedRole.attachInlinePolicy(
      new Policy(this, 'RuntimePolicy', {
        statements: [
          new PolicyStatement({
            effect: Effect.ALLOW,
            actions: ['bedrock-agentcore:InvokeAgentRuntime'],
            resources: [this._deployedGenericRuntimeArn + '*'],
          }),
        ],
      })
    );

    new CfnOutput(this, 'RuntimeArn', {
      value: this._deployedGenericRuntimeArn,
      description: 'AgentCore Runtime ARN',
    });
  }

  public get deployedGenericRuntimeArn(): string {
    return this._deployedGenericRuntimeArn;
  }
}
