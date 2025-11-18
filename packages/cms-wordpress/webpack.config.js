/**
 * External dependencies
 */
const path = require('path');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const defaultConfig = require('@wordpress/scripts/config/webpack.config');

/**
 * WordPress dependencies
 */
const {
  defaultRequestToExternal,
  defaultRequestToHandle,
} = require('@wordpress/dependency-extraction-webpack-plugin/lib/util');

// Custom entries configuration
const entries = {
  // Admin pages
  'admin/dashboard': path.resolve(
    process.cwd(),
    'src',
    'wordpress',
    'admin',
    'pages',
    'Dashboard.tsx'
  ),
  'admin/settings': path.resolve(
    process.cwd(),
    'src',
    'wordpress',
    'admin',
    'pages',
    'Setting.tsx'
  ),
  'admin/admin-settings': path.resolve(
    process.cwd(),
    'src',
    'wordpress',
    'admin',
    'pages',
    'AdminSettings.tsx'
  ),
  'frontend/editor': path.resolve(
    process.cwd(),
    'src',
    'wordpress',
    'editor',
    'Editor.tsx'
  ),
  'frontend/media-analysis': path.resolve(
    process.cwd(),
    'src',
    'wordpress',
    'media',
    'MediaAnalysis.tsx'
  ),

  // Styles
  'styles/tailwind': path.resolve(
    process.cwd(),
    'src',
    'styles',
    'tailwind.css'
  ),
};

// 明示的な外部依存関係の定義
const externals = {
  jquery: 'jQuery',
  lodash: 'lodash',
  react: 'React',
  moment: 'moment',
  'react-dom': 'ReactDOM',

  // WordPress Packages
  '@wordpress/api-fetch': 'wp.apiFetch',
  '@wordpress/blocks': 'wp.blocks',
  '@wordpress/block-editor': 'wp.blockEditor',
  '@wordpress/components': 'wp.components',
  '@wordpress/compose': 'wp.compose',
  '@wordpress/data': 'wp.data',
  '@wordpress/date': 'wp.date',
  '@wordpress/dom': 'wp.dom',
  '@wordpress/editor': 'wp.editor',
  '@wordpress/edit-post': 'wp.editPost',
  '@wordpress/element': 'wp.element',
  '@wordpress/hooks': 'wp.hooks',
  '@wordpress/html-entities': 'wp.htmlEntities',
  '@wordpress/i18n': 'wp.i18n',
  '@wordpress/icons': 'wp.icons',
  '@wordpress/keycodes': 'wp.keycodes',
  '@wordpress/plugins': 'wp.plugins',
  '@wordpress/rich-text': 'wp.richText',
  '@wordpress/url': 'wp.url',
};

/**
 * Custom WordPress dependencies handler
 * @param {string} request
 */
const requestToExternal = (request) => {
  // Don't externalize @agentic-ai-cms packages - bundle them
  if (request.startsWith('@agentic-ai-cms/')) {
    return false;
  }

  // 明示的に定義した外部依存関係を優先
  if (externals[request]) {
    return externals[request].split('.');
  }

  // 特別に@wordpress/block-editorを処理
  if (request === '@wordpress/block-editor') {
    return ['wp', 'blockEditor'];
  }
  // Handle @wordpress packages
  if (request.startsWith('@wordpress/')) {
    return ['wp', request.substring(11).replace(/-/g, '')];
  }
  return defaultRequestToExternal(request);
};

const requestToHandle = (request) => {
  // Don't handle @agentic-ai-cms packages - bundle them
  if (request.startsWith('@agentic-ai-cms/')) {
    return false;
  }

  // 明示的に定義した外部依存関係を優先
  if (externals[request]) {
    return 'wp-' + request.substring(11).replace(/-/g, '');
  }

  // 特別に@wordpress/block-editorを処理
  if (request === '@wordpress/block-editor') {
    return 'wp-block-editor';
  }
  // Handle @wordpress packages
  if (request.startsWith('@wordpress/')) {
    return 'wp-' + request.substring(11).replace(/-/g, '');
  }
  return defaultRequestToHandle(request);
};

// Override the default configuration
module.exports = {
  ...defaultConfig,
  entry: entries,
  output: {
    ...defaultConfig.output,
    path: path.resolve(process.cwd(), 'build'),
    filename: '[name].js',
  },
  externals,
  resolve: {
    ...defaultConfig.resolve,
    alias: {
      ...defaultConfig.resolve?.alias,
      '@': path.resolve(process.cwd(), 'src'),
      '@admin': path.resolve(process.cwd(), 'src/frontend/admin'),
      '@components': path.resolve(process.cwd(), 'src/components'),
      '@agentic-ai-cms/types': path.resolve(__dirname, '../types/src/index.js'),
      '@agentic-ai-cms/cms-core': path.resolve(__dirname, '../cms-core'),
    },
  },
  plugins: [
    ...defaultConfig.plugins.map((plugin) => {
      if (plugin.constructor.name === 'DependencyExtractionWebpackPlugin') {
        return new plugin.constructor({
          injectPolyfill: true,
          requestToExternal,
          requestToHandle,
        });
      }
      return plugin;
    }),
    new CopyWebpackPlugin({
      patterns: [
        {
          from: path.resolve(process.cwd(), 'public/locales'),
          to: path.resolve(process.cwd(), 'build/locales'),
        },
      ],
    }),
  ],
};
