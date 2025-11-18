#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { AwsSolutionsChecks } from 'cdk-nag';
import { AICMSStack } from '../lib/aicms-stack';

const app = new cdk.App();

// Add CDK Nag checks
cdk.Aspects.of(app).add(new AwsSolutionsChecks({ verbose: true }));

const env = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: 'ap-northeast-1',
};

new AICMSStack(app, 'AICMSStack', {
  env,
  allowedOrigins: ['*'],
  tags: {
    Project: 'AICMS',
    Environment: 'dev',
  },
});

app.synth();
