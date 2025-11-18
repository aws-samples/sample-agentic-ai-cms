/**
 * WordPress dependencies
 */
import { registerFormatType } from '@wordpress/rich-text';

// フォーマット登録状態を格納する変数
let isFormatRegistered = false;

/**
 * フォーマットの登録
 */
export async function registerAIAssistantFormat() {
  // フォーマット登録済みかチェック
  if (isFormatRegistered) {
    console.log('Agentic AI CMS: フォーマットは既に登録されています');
    return;
  }

  console.log('Agentic AI CMS: フォーマットツールバーを登録中...');
  try {
    // フォーマット名
    const formatName = 'agentic-ai-cms/ai-assistant';

    // 動的インポートでTextEnhancementComponentを読み込み
    const { default: TextEnhancementComponent } = await import(
      './TextEnhancementComponent'
    );

    // 安全のため try-catch 内で実行
    try {
      // フォーマット登録
      registerFormatType(formatName, {
        title: 'AI Assistant',
        tagName: 'span',
        className: 'agentic-ai-cms-ai-enhanced',
        name: formatName,
        edit: TextEnhancementComponent,
        interactive: false,
      });

      // 登録成功したらフラグをセット
      isFormatRegistered = true;
      console.log('Agentic AI CMS: フォーマットツールバー登録完了');
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'message' in error &&
        typeof error.message === 'string' &&
        error.message.includes('already registered')
      ) {
        console.log(
          'Agentic AI CMS: フォーマットは既に登録されています（例外による確認）'
        );
        isFormatRegistered = true;
      } else {
        console.error('Agentic AI CMS: フォーマット登録に失敗しました', error);
      }
    }
  } catch (e) {
    console.error('Agentic AI CMS: フォーマット登録の外部エラー', e);
  }
}
