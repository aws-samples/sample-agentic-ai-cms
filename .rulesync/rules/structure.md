---
inclusion: always
root: false
targets:
  - '*'
description: ''
globs: []
---

# Project Structure & Architecture Guidelines

## Package Architecture

```
packages/
├── types/           # Shared TypeScript types
├── cdk/            # AWS CDK infrastructure + Lambda functions
│   ├── lambda/     # Node.js Lambda functions
│   └── lambda-python/ # Python Lambda functions (Docker)
├── cms-core/       # Framework-agnostic CMS components
└── cms-wordpress/  # WordPress-specific implementation
```

## Core Packages

### `/packages/types` - Shared Type Definitions

- **Domain Models**: User, Article, Media types
- **API Types**: Request/response interfaces
- **Configuration**: Environment and deployment types
- **Import Pattern**: `@agentic-ai-cms`

### `/packages/cdk` - AWS Infrastructure + Lambda

```
cdk/
├── lib/
│   ├── constructs/         # Reusable constructs
│   │   ├── cognito-construct.ts      # User Pool + Identity Pool
│   │   ├── agent-lambda-construct.ts # AI Lambda with direct invocation
│   │   ├── api-construct.ts          # REST API Gateway
│   │   ├── media-processing-construct.ts # Step Functions workflow
│   │   ├── s3-construct.ts           # Storage buckets
│   │   └── dynamodb-construct.ts     # Database tables
│   ├── aicms-stack.ts      # Main CDK stack
│   └── config/             # Deployment configurations
├── lambda/                 # Node.js Lambda function code
│   ├── api/                # REST API handlers
│   └── agent/              # AI/Bedrock integration
├── lambda-python/          # Python Lambda functions
│   └── asset-processor-function/ # Media processing (Docker)
└── test/                   # Infrastructure tests
```

### `/packages/cms-core` - Framework-Agnostic Components

```
cms-core/
├── api/                    # API clients
├── auth/                   # Cognito authentication
├── hooks/                  # React hooks
├── prompts/                # AI prompt templates
├── types/                  # Core type definitions
└── models.ts               # Data models
```

### `/packages/cms-wordpress` - WordPress Integration

```
cms-wordpress/
├── src/                    # TypeScript/React source
│   ├── components/         # WordPress-specific components
│   ├── hooks/              # WordPress hooks
│   └── utils/              # Utility functions
├── includes/               # PHP backend
│   ├── class-*.php         # WordPress classes
│   └── functions.php       # WordPress functions
├── build/                  # Compiled assets
├── tests/                  # PHP and E2E tests
└── e2e/                    # Playwright tests
```

## Architecture Rules

### Authentication & Authorization

- **Cognito User Pool**: User authentication with direct auth flows
- **Cognito Identity Pool**: AWS credentials for authenticated users
- **Direct Lambda Invocation**: Agent Lambda accessible via AWS SDK
- **Token Management**: JWT tokens for REST API access
- **Session Handling**: Cognito session management in common layer

### Lambda Architecture

- **Agent Lambda**: Direct invocation for AI operations
- **API Lambda**: REST endpoints via API Gateway
- **Asset Processor**: Docker-based Python Lambda for media processing
- **Step Functions**: Orchestrates complex media workflows

### Media Processing Pipeline

- **S3 Upload**: Assets stored in S3 buckets
- **Step Functions**: Orchestrates transcription and processing
- **Amazon Transcribe**: Audio/video transcription
- **Bedrock Integration**: AI-powered content analysis and generation

### CMS Abstraction

- **cms-core**: Framework-agnostic React components, hooks, and API clients
- **cms-wordpress**: WordPress-specific implementation with PHP backend
- **Future CMSs**: Easy addition of new CMS implementations by consuming cms-core

### Deployment Configuration

- Single `DEPLOYMENT_MODE` parameter controls all networking
- Public mode: Standard internet-facing deployment
- Private mode: VPC + Private API Gateway + VPC Endpoints

### Code Organization

- **Types First**: Define shared types in `packages/types`
- **Core Components**: Reusable UI and logic in `cms-core`
- **CMS Adapters**: Platform-specific implementations (e.g., `cms-wordpress`)
- **Cognito Integration**: Centralized authentication logic in `cms-core/auth`

## Development Workflow

### New Feature Implementation

1. Define types in `packages/types`
2. Create Lambda handler in `packages/cdk/lambda`
3. Update CDK infrastructure in `packages/cdk/lib`
4. Build core components in `cms-core`
5. Add WordPress integration in `cms-wordpress`

### Authentication Flow

1. User login via Cognito User Pool
2. Obtain AWS credentials via Identity Pool
3. Direct Lambda invocation for AI operations
4. JWT token for REST API calls
5. Lambda validates Cognito token for API Gateway requests

### File Naming Conventions

- **Types**: PascalCase (`UserProfile.ts`)
- **Lambda Handlers**: camelCase (`userHandler.ts`)
- **React Components**: PascalCase (`UserProfile.tsx`)
- **React Hooks**: camelCase with `use` prefix (`useUserProfile.ts`)

### Import Guidelines

- **Shared Types**: `import { User } from '@agentic-ai-cms'`
- **Core Components**: `import { useAuth } from '@agentic-ai-cms/cms-core'`
- **Within Package**: Relative imports (`../services/userService`)
- **AWS SDK**: Import specific clients only
