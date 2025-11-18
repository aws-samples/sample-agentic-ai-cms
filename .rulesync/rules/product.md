---
root: false
targets:
  - '*'
description: ''
globs: []
---

# Product Overview

**Agentic AI CMS for WordPress** is an open-source AI workflow engine specialized for journalism and content creation.

## Core Purpose

A WordPress plugin that integrates AWS AI services to streamline content creation workflows for journalists, content creators, and media organizations.

## Key Features

### Article Bootstrap Support

- Automatic transcription and article generation from audio/video files
- Structured draft creation from PDFs and documents
- Automated organization of interview notes and research materials

### Article Editing Support

- AI-powered article proofreading and enhancement
- Automated fact-checking with citation source management
- Style consistency enforcement based on organizational guidelines

### Multi-Media Support

- Automatic metadata tagging for audio, images, and videos
- Advanced media content search capabilities
- Short video generation from asset groups with AI narration

### Omni-Channel Support

- Integration with major social media platforms (X/Twitter, Instagram, TikTok, YouTube)
- Cross-platform content optimization

## Target Users

- Journalists and news organizations
- Content creators and bloggers
- Media companies requiring efficient content workflows
- WordPress sites needing AI-powered content assistance

## Technical Approach

The plugin follows a modular architecture with:

- **Direct AI Integration**: Cognito Identity Pool enables direct Lambda invocation for AI operations
- **Hybrid API Access**: REST APIs for standard operations, direct invocation for AI workflows
- **Scalable Media Processing**: Step Functions orchestrate complex media workflows with Docker-based Python Lambda
- **Framework Agnostic**: Separates WordPress-specific implementation from generic functionality for portability
