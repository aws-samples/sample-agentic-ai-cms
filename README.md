# 🚀 Agentic AI CMS

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![CDK Version](https://img.shields.io/badge/AWS%20CDK-2.221+-blue.svg)](https://aws.amazon.com/cdk/)
[![Security](https://img.shields.io/badge/Security-CDK%20Nag%20✓-green.svg)](https://github.com/cdklabs/cdk-nag)

A next-generation Agentic content writing plugin that revolutionizes content creation through intelligent automation, powered by AWS AI services and modern serverless architecture. Integrated with WordPress.

English | [日本語](README_ja.md)

![Agentic AI CMS Demo](docs/assets/lp.png)

## ✨ Why Agentic AI CMS?

### 🎯 **Built for Modern Journalism**

Transform hours of manual work into minutes of intelligent automation. From interview recordings to published articles, our AI handles the heavy lifting while you focus on storytelling.

### ⚡ **Enterprise-Grade Architecture**

- **Serverless & Scalable**: AWS Lambda + Amazon Bedrock AgentCore + Step Functions handle any workload
- **Security First**: CDK Nag validated, Cognito authentication, SSL enforcement
- **Cost Effective**: Pay only for what you use, no idle server costs
- **Global Ready**: Multi-region deployment support

### 🧠 **Intelligent Automation**

- **Smart Transcription**: Audio/video → structured articles with AI insights
- **Context-Aware Processing**: Understands journalism workflows and style guides
- **Multi-Modal Intelligence**: Process text, audio, video, and documents seamlessly

## 🌟 Core Features

### 📝 **AI-Powered Content Creation**

- **Instant Transcription**: Convert interviews, meetings, and recordings to searchable text
- **Smart Article Generation**: Transform raw content into publication-ready drafts
- **Intelligent Summarization**: Extract key points and quotes automatically
- **Style Consistency**: Maintain your publication's voice across all content

### 🎬 **Advanced Media Processing**

- **Multi-Format Support**: Audio, video, images, PDFs, and documents
- **Automated Metadata**: Smart tagging and categorization
- **Content Search**: Find specific moments in hours of recordings
- **Asset Organization**: Intelligent file management and retrieval

### 🛡️ **Enterprise Security & Compliance**

- **AWS Cognito Authentication**: Secure user management
- **Role-Based Access**: Granular permissions for team collaboration
- **Audit Trails**: Complete activity logging

### 🔧 **Extensible & Future-Proof**

- **MCP Protocol Support**: Model Context Protocol for seamless AI tool integration
- **Workflow Extensibility**: Step Functions enable custom workflow creation
- **Agent Customization**: Bedrock AgentCore allows specialized AI agents
- **Plugin Architecture**: Modular design for easy feature additions

## Architecture

![architecture](docs/assets/architecture.drawio.png)

### **Key Technologies**

- **Frontend**: TypeScript + React (WordPress integration)
- **Backend**: Node.js + Python Lambda functions
- **AI/ML**: Amazon Bedrock, Amazon Trancribe, Amazon Rekognition
- **Infrastructure**: AWS CDK
- **Security**: CDK Nag compliance

### **Extensibility Features**

#### 🔗 **MCP (Model Context Protocol) Integration**

- **Standardized AI Tool Access**: Connect to any MCP-compatible service
- **Custom Tool Development**: Build specialized tools for your workflow
- **Third-Party Integrations**: Seamlessly integrate external AI services
- **Future-Proof**: Automatic compatibility with new MCP tools

#### ⚙️ **Step Functions Workflow Engine**

- **Visual Workflow Designer**: Create complex content workflows without code
- **Custom Processing Steps**: Add your own Lambda functions to workflows
- **Conditional Logic**: Branch workflows based on content type or metadata
- **Error Handling**: Robust retry and error recovery mechanisms

## 🚀 Quick Start

### **Prerequisites**

- WordPress 6.0+ with PHP 8.0+
- Node.js 18+ with pnpm
- AWS Account with CLI configured
- Docker (for development)

### **1-Minute Setup**

```bash
# Clone and install
git clone https://github.com/aws-samples/sample-agentic-ai-cms.git
cd sample-agentic-ai-cms
make install

# Deploy to AWS
make cdk-bootstrap  # First time only
make cdk-deploy

# Test with local wordpress dev environment
make cms-start

# Build and Install WordPress Plugin to remote wordpress
make cms-build-zip
# Upload packages/cms-wordpress/agentic-ai-cms.zip to WordPress
```

## 🤝 Contributing

We welcome contributions! See our [Contributing Guide](CONTRIBUTING.md) for details.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
