/**
 * WP Agentic AI CMS Media Analysis
 *
 * This file is responsible for analyzing media content.
 */

import { createElement, createRoot } from '@wordpress/element';
import MediaAnalysisComponent from './components/MediaAnalysisComponent';
import { useSettings } from '@agentic-ai-cms/cms-core/hooks/useSettings';
// WordPress's global type is already loaded in headless/hooks/useSettings

/**
 * 設定の初期化処理
 */
const initSettings = async () => {
  const settingsStore = useSettings.getState();

  try {
    await settingsStore.loadSettings();
    console.log('Settings loaded from API');
    const settings = settingsStore.settings;

    // Cognito 認証の場合は Cognito 設定をチェック
    if (settings.authType === 'cognito') {
      if (
        !settings.cognitoSettings ||
        !settings.cognitoSettings.region ||
        !settings.cognitoSettings.userPoolId ||
        !settings.cognitoSettings.userPoolClientId ||
        !settings.cognitoSettings.identityPoolId
      ) {
        console.error('Cognito settings are incomplete:', settings);
        console.log(
          'Required settings: region, userPoolId, userPoolClientId, identityPoolId'
        );
        return false;
      }
    } else if (settings.authType === 'apikey') {
      if (!settings.apiUrl || !settings.apiKey) {
        console.error('API settings are incomplete:', settings);
        return false;
      }
    }

    return true;
  } catch (error) {
    console.error('Failed to load settings:', error);
    return false;
  }
};

/**
 * メディアフレームが準備完了しているかチェック
 */
const isMediaFrameReady = () => {
  return !!(
    window.wp &&
    window.wp.media &&
    window.wp.media.view &&
    window.wp.media.view.MediaFrame
  );
};

/**
 * メディア分析用のアセットグループを初期化
 * @param element
 */
const initMediaAnalysisContainer = (element: Element) => {
  if (!element || element.getAttribute('data-initialized') === 'true') {
    return;
  }

  const mediaId = element.getAttribute('data-media-id');
  const mediaUrl = element.getAttribute('data-media-url');
  const mediaType = element.getAttribute('data-media-type');

  if (!mediaId || !mediaUrl || !mediaType) {
    console.error(
      'Missing required attributes for media analysis asset group:',
      element
    );
    return;
  }

  try {
    const root = createRoot(element);
    root.render(
      createElement(MediaAnalysisComponent, {
        mediaId: parseInt(mediaId, 10),
        mediaUrl,
        mediaType,
      })
    );
    element.setAttribute('data-initialized', 'true');
    console.log('Media analysis asset group initialized:', mediaId);
  } catch (error) {
    console.error('Failed to initialize media analysis asset group:', error);
  }
};

/**
 * メディア分析用のアセットグループを検出して初期化
 */
const scanForMediaContainers = () => {
  const selectors = [
    'div[id^="wp-aws-ai-media-analysis-"]:not([data-initialized="true"])',
    'div[id^="wp-aws-ai-media-analysis-modal-"]:not([data-initialized="true"])',
    '.attachment-details div[data-media-id]:not([data-initialized="true"])',
  ];

  const containers = document.querySelectorAll(selectors.join(','));
  console.log('Detected media analysis asset groups:', containers.length);

  containers.forEach((container) => {
    initMediaAnalysisContainer(container);
  });
};

/**
 * メディアフレームを拡張
 */
const extendMediaFrame = () => {
  if (!isMediaFrameReady()) {
    console.log('Media frame is not ready');
    return;
  }

  const oldMediaFrame = window.wp.media.view.MediaFrame.Select;
  if (!oldMediaFrame) {
    console.log('oldMediaFrame is not defined');
    return;
  }

  window.wp.media.view.MediaFrame.Select = oldMediaFrame.extend({
    initialize(...args: any[]) {
      oldMediaFrame.prototype.initialize.apply(this, args);

      // メディアモーダルが開かれた時
      this.on('open', () => {
        console.log('Media modal opened');
        scanForMediaContainers();
      });

      // 添付ファイルの詳細が表示された時
      this.on('edit:attachment', () => {
        console.log('Attachment details displayed');
        scanForMediaContainers();
      });

      // 選択状態が変更された時
      this.on('selection:toggle', () => {
        console.log('Selection state changed');
        scanForMediaContainers();
      });
    },
  });
};

/**
 * メディア分析用のレンダリング処理
 */
document.addEventListener('DOMContentLoaded', async () => {
  console.log('MediaAnalysis: DOMContentLoaded');

  const settingsLoaded = await initSettings();
  if (!settingsLoaded) {
    console.warn('Required settings for media analysis could not be loaded.');
    return;
  }

  extendMediaFrame();
  scanForMediaContainers();

  // メディアライブラリの変更を監視（バックアップとして）
  const observer = new MutationObserver((mutations: MutationRecord[]) => {
    for (const mutation of mutations) {
      for (const node of Array.from(mutation.addedNodes)) {
        if (node instanceof HTMLElement) {
          if (
            node.classList.contains('attachment-details') ||
            node.classList.contains('media-modal') ||
            node.classList.contains('media-frame') ||
            node.querySelector('div[data-media-id]')
          ) {
            console.log('DOM change detected: Running backup scan');
            scanForMediaContainers();
            break;
          }
        }
      }
    }
  });

  const mediaModalContainer = document.querySelector('#wpbody-content');
  if (mediaModalContainer) {
    observer.observe(mediaModalContainer, {
      childList: true,
      subtree: true,
    });
  }
});

// メディアライブラリが読み込まれた後の追加スキャン
window.addEventListener('load', () => {
  console.log('MediaAnalysis: window.load');
  // 初期スキャンを複数回試行
  [0, 300, 600, 900].forEach((delay) => {
    setTimeout(scanForMediaContainers, delay);
  });
});

// 最終確認スキャン
setTimeout(() => {
  console.log('MediaAnalysis: Final confirmation scan');
  [0, 500, 1000].forEach((delay) => {
    setTimeout(scanForMediaContainers, delay);
  });
}, 3000);
