---
root: false
targets:
  - '*'
description: ''
globs: []
---

# Technical Architecture

## Core Stack

- **Backend**: Cognito + API Gateway + Lambda + Step Functions
- **Frontend**: CMS Plugins (WordPress + Future CMSs)
- **Types**: Shared types in `packages/types`
- **Infrastructure**: AWS CDK

## Authentication & Authorization

- **Cognito User Pool**: User authentication and management
- **Cognito Identity Pool**: AWS credentials for authenticated users
- **Direct Lambda Invocation**: Authenticated users can invoke Agent Lambda directly
- **JWT Tokens**: API access via Authorization header for REST APIs

## Lambda Functions

- **Agent Lambda**: AI/Bedrock integration with direct invocation capability
- **API Lambda**: REST API handlers via API Gateway
- **Asset Processor**: Media processing via Step Functions

## Media Processing

- **Step Functions**: Orchestrates media processing workflows
- **Docker Lambda**: Python-based asset processing with Bedrock integration
- **Amazon Transcribe**: Audio/video transcription
- **S3**: Media storage and processing pipeline

## Deployment Modes

Single parameter `DEPLOYMENT_MODE` controls:

- **public**: Internet-facing API Gateway
- **private**: VPC + Private API Gateway + VPC Endpoints

## Network Architecture

### Public Mode

- API Gateway (public)
- Lambda (public subnets)
- Cognito (direct access)
- Step Functions (managed service)

### Private Mode

- VPC with private subnets
- Private API Gateway + VPC Endpoint
- Cognito via Private API Gateway
- VPC Endpoints for AWS services
- NAT Gateway for outbound access

## Package Structure

```
packages/
├── types/           # Shared TypeScript types
├── cdk/            # AWS CDK infrastructure + Lambda functions
│   ├── lambda/     # Node.js Lambda functions
│   └── lambda-python/ # Python Lambda functions (Docker)
├── cms-core/       # Framework-agnostic CMS components
└── cms-wordpress/  # WordPress-specific implementation
```

## Key Services

- **Cognito**: User authentication + Identity Pool for AWS credentials
- **API Gateway**: REST API with Cognito authorizer
- **Lambda**: Business logic (Node.js + Python/Docker)
- **Step Functions**: Media processing orchestration
- **DynamoDB**: Data storage
- **S3**: Media storage
- **Amazon Transcribe**: Audio/video transcription
- **Amazon Bedrock**: AI model integration

## Development Stack

- **TypeScript**: Primary language for Node.js Lambda
- **Python**: Media processing Lambda functions
- **Node.js**: v18+ runtime
- **React**: Frontend framework
- **AWS CDK**: Infrastructure as Code
- **Docker**: Python Lambda containerization
- **pnpm**: Package manager
