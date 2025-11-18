import { useState, useEffect } from '@wordpress/element';
import { useSelect, useDispatch } from '@wordpress/data';
import { store as editorStore } from '@wordpress/block-editor';

// エディター関連のフック
export const useEditorContent = () => {
  return useSelect((select: any) => {
    try {
      // 方法1: core/editor（クラシックエディター・Gutenberg共通）
      let content = '';
      let title = '';
      let isSaving = false;

      // core/editor から取得を試行
      const coreEditor = select('core/editor');
      if (coreEditor) {
        content = coreEditor.getEditedPostContent?.() || '';
        title = coreEditor.getEditedPostAttribute?.('title') || '';
        isSaving = coreEditor.isSavingPost?.() || false;
      }

      // デバッグログ
      console.log('useEditorContent Debug:', {
        method: content ? 'success' : 'failed',
        contentLength: content.length,
        titleLength: title.length,
        hasBlocks:
          typeof window !== 'undefined' && !!(window as any).wp?.blocks,
        hasEditor: !!select('core/editor'),
        hasBlockEditor: !!select('core/block-editor'),
      });

      return {
        content: content || '',
        title: title || '',
        isSaving: isSaving || false,
      };
    } catch (error) {
      console.error('useEditorContent error:', error);
      return {
        content: '',
        title: '',
        isSaving: false,
      };
    }
  }, []);
};

// エディターの準備状態を監視するフック
export const useEditorReady = () => {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const checkReady = () => {
      if (typeof window === 'undefined') {
        return false;
      }

      const wpData = (window as any).wp?.data;
      if (!wpData) {
        return false;
      }

      const editor = wpData.select('core/editor');
      const blockEditor = wpData.select('core/block-editor');

      // エディターが存在し、投稿データが読み込まれているかチェック
      const ready =
        !!(editor || blockEditor) &&
        !!(
          editor?.getCurrentPost?.() || blockEditor?.getBlocks?.()?.length >= 0
        );

      return ready;
    };

    const intervalId = setInterval(() => {
      if (checkReady()) {
        setIsReady(true);
        clearInterval(intervalId);
      }
    }, 100);

    // 10秒でタイムアウト
    const timeoutId = setTimeout(() => {
      clearInterval(intervalId);
      setIsReady(true); // タイムアウト後も true にして処理を続行
    }, 10000);

    return () => {
      clearInterval(intervalId);
      clearTimeout(timeoutId);
    };
  }, []);

  return isReady;
};

export const useEditorUpdate = () => {
  const dispatch = useDispatch(editorStore) as any;

  const updateContent = (content: string) => {
    console.log('Agentic AI CMS: エディターコンテンツ更新開始', {
      contentLength: content.length,
      contentPreview: content.substring(0, 200) + '...',
    });

    try {
      // 方法1: editPostを使用
      if (dispatch?.editPost) {
        dispatch.editPost({ content });
        console.log('Agentic AI CMS: editPost実行完了');
      }

      // 方法2: WordPressのグローバル関数を使用（フォールバック）
      if (typeof window !== 'undefined' && (window as any).wp?.data) {
        const { dispatch: wpDispatch } = (window as any).wp.data;
        const coreEditorDispatch = wpDispatch('core/editor');
        if (coreEditorDispatch?.editPost) {
          coreEditorDispatch.editPost({ content });
          console.log('Agentic AI CMS: wp.data.dispatch実行完了');
        }
      }

      // 方法3: ブロックエディターのAPIを直接使用
      if (typeof window !== 'undefined' && (window as any).wp?.blocks) {
        const { createBlock } = (window as any).wp.blocks;
        const { dispatch: blockEditorDispatch } = (window as any).wp.data;
        const blockDispatch = blockEditorDispatch('core/block-editor');

        if (createBlock && blockDispatch?.resetBlocks) {
          // コンテンツをパラグラフブロックに変換
          const paragraphs = content.split('\n\n').filter((p) => p.trim());
          const blocks = paragraphs.map((paragraph) =>
            createBlock('core/paragraph', {
              content: paragraph.trim(),
            })
          );

          blockDispatch.resetBlocks(blocks);
          console.log('Agentic AI CMS: ブロックエディター更新完了', {
            blocksCount: blocks.length,
          });
        }
      }

      // 成功通知
      if (typeof window !== 'undefined' && (window as any).wp?.data) {
        const { dispatch: noticesDispatch } = (window as any).wp.data;
        const noticeDispatch = noticesDispatch('core/notices');
        if (noticeDispatch?.createSuccessNotice) {
          noticeDispatch.createSuccessNotice(
            '記事がエディターに挿入されました',
            { type: 'snackbar', isDismissible: true }
          );
        }
      }
    } catch (error) {
      console.error('Agentic AI CMS: エディター更新エラー', error);

      // エラー通知
      if (typeof window !== 'undefined' && (window as any).wp?.data) {
        const { dispatch: noticesDispatch } = (window as any).wp.data;
        const noticeDispatch = noticesDispatch('core/notices');
        if (noticeDispatch?.createErrorNotice) {
          noticeDispatch.createErrorNotice('エディターへの挿入に失敗しました', {
            type: 'snackbar',
            isDismissible: true,
          });
        }
      }
    }
  };

  const updateTitle = (title: string) => {
    console.log('Agentic AI CMS: タイトル更新', { title });

    try {
      if (dispatch?.editPost) {
        dispatch.editPost({ title });
      }

      // WordPressのグローバル関数を使用（フォールバック）
      if (typeof window !== 'undefined' && (window as any).wp?.data) {
        const { dispatch: wpDispatch } = (window as any).wp.data;
        const coreEditorDispatch = wpDispatch('core/editor');
        if (coreEditorDispatch?.editPost) {
          coreEditorDispatch.editPost({ title });
        }
      }
    } catch (error) {
      console.error('Agentic AI CMS: タイトル更新エラー', error);
    }
  };

  return {
    updateContent,
    updateTitle,
    editPost: dispatch?.editPost || (() => {}),
  };
};
