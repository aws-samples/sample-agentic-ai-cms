#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const PLUGIN_NAME = 'agentic-ai-cms';
const OUTPUT_DIR = '@agentic-ai-cms';
const ZIP_NAME = `${PLUGIN_NAME}.zip`;

// 必要なファイルとディレクトリのリスト
const FILES_TO_INCLUDE = [
  'agentic-ai-cms.php', // メインプラグインファイル
  'readme.txt',
  'includes/',
  'build/',
];

// 不要なファイルやディレクトリを除外するパターン
const EXCLUDE_PATTERNS = [
  'node_modules/',
  'src/',
  'tests/',
  '__tests__/',
  'test/',
  'e2e/',
  'coverage/',
  'vendor/',
  '.git/',
  '.env',
  '.wp-env.json',
  'package.json',
  'package-lock.json',
  'pnpm-lock.yaml',
  'composer.json',
  'composer.lock',
  'webpack.config.js',
  'tailwind.config.ts',
  'tsconfig.json',
  'jest.config.ts',
  'playwright.config.ts',
  'phpunit.xml',
  '.eslintrc',
  '.prettierrc.js',
  '.stylelintrc',
  '.editorconfig',
  '.gitignore',
  '.prettierignore',
  '.stylelintignore',
  'postcss.config.js',
];

function main() {
  console.log(`🏗️  Building ${PLUGIN_NAME} plugin zip...`);

  // 出力ディレクトリをクリーンアップ
  const outputPath = path.join(process.cwd(), OUTPUT_DIR);
  const pluginPath = path.join(outputPath, PLUGIN_NAME);
  const zipPath = path.join(outputPath, ZIP_NAME);

  // 既存のファイルを削除
  if (fs.existsSync(zipPath)) {
    fs.unlinkSync(zipPath);
    console.log(`🧹 Removed existing ${ZIP_NAME}`);
  }

  if (fs.existsSync(pluginPath)) {
    execSync(`rm -rf "${pluginPath}"`, { stdio: 'inherit' });
    console.log(`🧹 Removed existing ${PLUGIN_NAME} directory`);
  }

  // プラグインディレクトリを作成
  fs.mkdirSync(pluginPath, { recursive: true });
  console.log(`📁 Created plugin directory: ${pluginPath}`);

  // ファイルをコピー
  for (const item of FILES_TO_INCLUDE) {
    const sourcePath = path.join(process.cwd(), item);
    const destPath = path.join(pluginPath, item);

    if (!fs.existsSync(sourcePath)) {
      console.warn(`⚠️  Warning: ${item} not found, skipping...`);
      continue;
    }

    if (fs.statSync(sourcePath).isDirectory()) {
      // ディレクトリをコピー
      execSync(`cp -r "${sourcePath}" "${destPath}"`, {
        stdio: 'inherit',
      });
      console.log(`📂 Copied directory: ${item}`);
    } else {
      // ファイルをコピー
      fs.copyFileSync(sourcePath, destPath);
      console.log(`📄 Copied file: ${item}`);
    }
  }

  // zipファイルを作成
  process.chdir(outputPath);
  execSync(`zip -r "${ZIP_NAME}" "${PLUGIN_NAME}/" -x "*.DS_Store"`, {
    stdio: 'inherit',
  });

  // ファイルサイズを表示
  const stats = fs.statSync(zipPath);
  const sizeKB = Math.round(stats.size / 1024);

  console.log(`\n✅ Successfully created ${ZIP_NAME}`);
  console.log(`📦 File size: ${sizeKB} KB`);
  console.log(`📍 Location: ${zipPath}`);

  // zipファイルの内容を確認
  console.log(`\n📋 Archive contents:`);
  try {
    execSync(`unzip -l "${ZIP_NAME}" | head -20`, { stdio: 'inherit' });
  } catch (error) {
    console.log('Could not list archive contents');
  }

  // メインファイルの存在確認
  try {
    const result = execSync(
      `unzip -l "${ZIP_NAME}" | grep "${PLUGIN_NAME}.php"`,
      { encoding: 'utf8' }
    );
    if (result.trim()) {
      console.log(`\n✅ Main plugin file confirmed: ${PLUGIN_NAME}.php`);
    }
  } catch (error) {
    console.error(
      `\n❌ ERROR: Main plugin file ${PLUGIN_NAME}.php not found in archive!`
    );
    process.exit(1);
  }

  console.log(`\n🎉 Plugin zip build completed successfully!`);
}

if (require.main === module) {
  main();
}

module.exports = { main };
