/**
 * WP Agentic AI CMS Editor
 *
 * The main entry point for the editor extension.
 * This file registers the sidebar and toolbar.
 */

import { registerPlugin } from '@wordpress/plugins';

// Components
import { AgenticAICMSIcon } from '../components/Icon';
import { AgenticAICMSSidebar } from './components/Sidebar';
import { registerAIAssistantFormat } from './components/FormatToolbar';

// Flags
let isSidebarRegistered = false;
let isPluginInitialized = false;

/**
 * Register the sidebar plugin
 */
const registerSidebar = () => {
  // Skip if the sidebar is already registered
  if (isSidebarRegistered) {
    return;
  }

  try {
    const sidebarName = 'agentic-ai-cms-sidebar';
    registerPlugin(sidebarName, {
      render: AgenticAICMSSidebar,
      icon: AgenticAICMSIcon,
    });
    isSidebarRegistered = true;
    console.log('Agentic AI CMS: プラグイン登録完了');
  } catch (e) {
    console.error('Agentic AI CMS: プラグイン登録エラー', e);
  }
};

const initialize = () => {
  // Register the format toolbar
  registerAIAssistantFormat();
  // Register the sidebar
  registerSidebar();
  // Set the initialization flag
  isPluginInitialized = true;
};

// Skip if the plugin is already initialized
if (isPluginInitialized) {
  // Do nothing
} else {
  initialize();
}
