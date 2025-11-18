# Agentic AI CMS - Makefile for Development and Deployment

.PHONY: help install build test deploy clean docker-build docker-push cdk-deploy security-check

# Development commands

install:
	@echo "📦 Installing dependencies..."
	pnpm install

# Worddpress

cms-start:
	@echo "🏗️  Starting CMS..."
	cd packages/cms-wordpress && pnpm start

cms-stop:
	@echo "🏗️  Stopping CMS..."
	cd packages/cms-wordpress && pnpm stop

cms-logs:
	@echo "🏗️  Logging CMS..."
	cd packages/cms-wordpress && pnpm logs

cms-build-zip:
	@echo "🏗️ Building CMS..."
	cd packages/cms-wordpress && pnpm run build && pnpm run plugin-zip

# CDK commands

cdk-bootstrap:
	@echo "🏗️  Bootstrapping CDK..."
	cd packages/cdk && npm run cdk:bootstrap

cdk-deploy:
	@echo "☁️  Deploying CDK infrastructure..."
	cd packages/cdk && npm run cdk:deploy

cdk-deploy-hotswap:
	@echo "⚡ Fast deployment with hotswap..."
	cd packages/cdk && npm run deploy:hotswap

# Cleanup

clean:
	@echo "🧹 Cleaning build artifacts..."
	rm -rf packages/*/dist
	rm -rf packages/*/node_modules/.cache
	rm -rf packages/cdk/cdk.out
	docker system prune -f
