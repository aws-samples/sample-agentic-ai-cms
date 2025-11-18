/**
 * WP Agentic AI CMS Text Enhancement Component
 *
 * このコンポーネントはリッチテキストエディタ内での選択テキストの強化を行います。
 */

import {
  ToolbarGroup,
  ToolbarButton,
  Dropdown,
  MenuItem,
  Spinner,
  TextareaControl,
  Button,
  TextControl,
} from '@wordpress/components';
import { BlockControls } from '@wordpress/block-editor';
import { Fragment, useMemo, useState, useEffect } from '@wordpress/element';
import { type RichTextValue, replace, insert } from '@wordpress/rich-text';
import { useAI } from '@agentic-ai-cms/cms-core/hooks/useAI';
import { AIOption } from '@agentic-ai-cms/types';
import {
  TEXT_EDIT_OPTIONS,
  AGENT_OPTIONS,
  generateTextProcessingMessages,
  generateAgentMessages,
} from '@agentic-ai-cms/cms-core/prompts/contentPrompts';
import ThinkingProcessComponent from './ThinkingProcessComponent';
import { PiMagicWand } from 'react-icons/pi';
import { useTranslation } from 'react-i18next';

interface TextEnhancementComponentProps {
  isActive?: boolean;
  value: RichTextValue;
  onChange: (value: RichTextValue) => void;
}

/**
 * <output>タグ内のコンテンツを抽出する
 * @param text AIから返ってきたテキスト
 * @return 抽出されたコンテンツ
 */
const extractOutputContent = (text: string): string => {
  console.log('extractOutputContent', text);
  if (!text) {
    return '';
  }

  // <output>タグが存在する場合はその中身だけを抽出
  const outputRegex = /<output>([\s\S]*?)<\/output>/;
  const match = text.match(outputRegex);

  if (match && match[1]) {
    return match[1].trim();
  }

  // タグがない場合はそのまま返す (Closing tag だけある場合は除去)
  return text.replace('</output>', '').trim();
};

/**
 * テキスト強化コンポーネント
 * @param props
 */
const TextEnhancementComponent = (
  props: TextEnhancementComponentProps
): JSX.Element => {
  const { t } = useTranslation();
  const { isActive, value, onChange } = props;
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiResult, setAIResult] = useState<string | null>(null);
  const [thinkingSteps, setThinkingSteps] = useState<
    { step: string; content: string }[]
  >([]);
  const [customPrompt, setCustomPrompt] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentMode, setCurrentMode] = useState<'menu' | 'search'>('menu');

  // useAI フックを直接使用して状態を購読
  const { callAI, callAgent, currentStyle, selectedModel } = useAI();

  const hasSelection = useMemo(
    () =>
      Boolean(
        value &&
          typeof value.text === 'string' &&
          typeof value.start === 'number' &&
          typeof value.end === 'number' &&
          value.start !== value.end
      ),
    [value]
  );

  // スタイル変更のログを出力（デバッグ用）
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('TextEnhancementComponent - currentStyle:', currentStyle);
    }
  }, [currentStyle]);

  useEffect(() => {
    setAIResult(null);
    setThinkingSteps([]);
  }, [hasSelection]);

  // モード変更時にステートをリセット
  useEffect(() => {
    setAIResult(null);
    setThinkingSteps([]);
    setError(null);
  }, [currentMode]);

  const handleProcessWithAI = (option: AIOption) => {
    return async () => {
      console.log(
        'Agentic AI CMS: テキスト強化コンポーネントの処理開始',
        value
      );
      setIsLoading(true);
      setError(null);
      setThinkingSteps([]);

      if (
        !value?.text ||
        typeof value.start !== 'number' ||
        typeof value.end !== 'number' ||
        value.start === value.end
      ) {
        console.log('Agentic AI CMS: テキストが選択されていません');
        setIsLoading(false);
        return;
      }

      try {
        const selectedText = value.text.slice(value.start, value.end);
        console.log('Agentic AI CMS: 選択されたテキスト', selectedText);

        // メッセージを生成
        const messages = generateTextProcessingMessages(
          selectedText,
          option,
          currentStyle
        );

        const result = await callAI({
          messages,
          modelId: selectedModel,
          includeSteps: true, // 思考過程を含める
        });

        console.log(
          'Agentic AI CMS: テキスト強化コンポーネントの処理結果',
          result
        );

        if (result.text) {
          // <output>タグ内のコンテンツを抽出
          const extractedText = extractOutputContent(result.text);
          setAIResult(extractedText);
        }

        // 思考過程が含まれている場合は保存
        if (
          'steps' in result &&
          Array.isArray(result.steps) &&
          result.steps.length > 0
        ) {
          setThinkingSteps(result.steps);
        }
      } catch (err) {
        console.error('テキスト処理エラー:', err);
        setError(
          err instanceof Error
            ? err.message
            : 'テキスト処理中にエラーが発生しました'
        );
      } finally {
        setIsLoading(false);
      }
    };
  };

  const handleProcessWithAgent = (option: AIOption) => {
    return async () => {
      // 検索して執筆の場合は専用モードに切り替え
      if (option.value === 'search_write') {
        setCurrentMode('search');
        return;
      }

      console.log('Agentic AI CMS: Agent処理開始', value);
      setIsLoading(true);
      setError(null);
      setThinkingSteps([]);

      if (
        !value?.text ||
        typeof value.start !== 'number' ||
        typeof value.end !== 'number' ||
        value.start === value.end
      ) {
        console.log('Agentic AI CMS: テキストが選択されていません');
        setIsLoading(false);
        return;
      }

      try {
        const selectedText = value.text.slice(value.start, value.end);
        console.log('Agentic AI CMS: 選択されたテキスト', selectedText);

        // メッセージを生成
        const messages = generateAgentMessages(selectedText, option);

        const result = await callAgent({
          messages,
          modelId: selectedModel,
          includeSteps: true, // 思考過程を含める
        });

        console.log('Agentic AI CMS: Agent処理結果', result);

        if (result.text) {
          // <output>タグ内のコンテンツを抽出
          const extractedText = extractOutputContent(result.text);
          setAIResult(extractedText);
        }

        // 思考過程が含まれている場合は保存
        if (
          'steps' in result &&
          Array.isArray(result.steps) &&
          result.steps.length > 0
        ) {
          setThinkingSteps(result.steps);
        }
      } catch (err) {
        console.error('Agent処理エラー:', err);
        setError(
          err instanceof Error
            ? err.message
            : 'Agent処理中にエラーが発生しました'
        );
      } finally {
        setIsLoading(false);
      }
    };
  };

  const handleCustomPromptExecute = async () => {
    if (!customPrompt.trim()) {
      setError('カスタム指示を入力してください');
      return;
    }

    console.log('Agentic AI CMS: カスタムプロンプト処理開始');
    setIsLoading(true);
    setError(null);
    setThinkingSteps([]);

    if (
      !value?.text ||
      typeof value.start !== 'number' ||
      typeof value.end !== 'number' ||
      value.start === value.end
    ) {
      console.log('Agentic AI CMS: テキストが選択されていません');
      setIsLoading(false);
      return;
    }

    try {
      const selectedText = value.text.slice(value.start, value.end);

      // カスタムAIOptionを作成
      const customOption: AIOption = {
        label: 'カスタム指示',
        value: 'custom',
        systemPrompt: `あなたは文章作成の専門家です。以下の指示に従って、与えられた文章を処理してください：

${customPrompt}

最終的な結果を <output> タグで囲って返答してください。
Output final response within <output> tags.`,
      };

      // メッセージを生成
      const messages = generateTextProcessingMessages(
        selectedText,
        customOption,
        currentStyle
      );

      const result = await callAI({
        messages,
        modelId: selectedModel,
        includeSteps: true,
      });

      if (result.text) {
        const extractedText = extractOutputContent(result.text);
        setAIResult(extractedText);
      }

      if (
        'steps' in result &&
        Array.isArray(result.steps) &&
        result.steps.length > 0
      ) {
        setThinkingSteps(result.steps);
      }
    } catch (err) {
      console.error('カスタム指示処理エラー:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'カスタム指示処理中にエラーが発生しました'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchAndWrite = async () => {
    if (!searchQuery.trim()) {
      setError('検索クエリを入力してください');
      return;
    }

    console.log('Agentic AI CMS: 検索して執筆処理開始');
    setIsLoading(true);
    setError(null);
    setThinkingSteps([]);

    if (
      !value?.text ||
      typeof value.start !== 'number' ||
      typeof value.end !== 'number' ||
      value.start === value.end
    ) {
      console.log('Agentic AI CMS: テキストが選択されていません');
      setIsLoading(false);
      return;
    }

    try {
      const selectedText = value.text.slice(value.start, value.end);

      // 検索機能付きのAgentオプションを作成
      const searchOption: AIOption = {
        label: '検索して執筆',
        value: 'search_write',
        systemPrompt: `あなたは情報収集と文章作成の専門家です。以下の手順で作業してください：

1. まず、以下の検索指示に基づいて情報を検索してください：「${searchQuery}」
2. 検索した情報を基に、選択されたテキストを改善・拡充してください
3. 信頼できる情報源からの内容を含めて、より価値のある文章にしてください

最終的な結果を <output> タグで囲って返答してください。
Output final response within <output> tags.`,
      };

      // Agentを使用して検索付きで処理
      const messages = generateAgentMessages(selectedText, searchOption);

      const result = await callAgent({
        messages,
        modelId: selectedModel,
        includeSteps: true,
      });

      if (result.text) {
        const extractedText = extractOutputContent(result.text);
        setAIResult(extractedText);
      }

      if (
        'steps' in result &&
        Array.isArray(result.steps) &&
        result.steps.length > 0
      ) {
        setThinkingSteps(result.steps);
      }
    } catch (err) {
      console.error('検索して執筆エラー:', err);
      setError(
        err instanceof Error
          ? err.message
          : '検索して執筆中にエラーが発生しました'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // 置換処理
  const handleReplace = () => {
    if (!aiResult) {
      return;
    }
    const selectedText = value.text.slice(value.start, value.end);
    const newValue = replace(value, selectedText, aiResult);
    newValue.start = value.start;
    newValue.end = value.start + aiResult.length;
    onChange(newValue);
    setAIResult(null);
    setThinkingSteps([]);
    setCurrentMode('menu');
  };

  // 挿入処理
  const handleInsert = () => {
    if (!aiResult) {
      return;
    }
    const newValue = insert(value, '\n' + aiResult, value.end);
    onChange(newValue);
    setAIResult(null);
    setThinkingSteps([]);
    setCurrentMode('menu');
  };

  // キャンセル
  const handleCancel = () => {
    setAIResult(null);
    setThinkingSteps([]);
    setCurrentMode('menu');
    setCustomPrompt('');
    setSearchQuery('');
  };

  // メニューに戻る
  const handleBackToMenu = () => {
    setCurrentMode('menu');
    setError(null);
  };

  if (!hasSelection) {
    return <Fragment />;
  }

  return (
    <BlockControls>
      <ToolbarGroup>
        <Dropdown
          renderToggle={({ isOpen, onToggle }) => (
            <ToolbarButton
              icon={<PiMagicWand className="w-6 h-6 text-purple-600" />}
              title={t('editor.text_enhancement_.ai_assistant')}
              onClick={onToggle}
              isActive={isActive || isOpen}
            >
              {isLoading && (
                <Spinner
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    margin: 0,
                  }}
                />
              )}
            </ToolbarButton>
          )}
          renderContent={() => {
            if (aiResult) {
              return (
                <div className="w-[320px]">
                  <div className="">
                    {/* 思考過程表示 - AIによる提案の上に配置 */}
                    <ThinkingProcessComponent steps={thinkingSteps} />

                    <div className="text-xs text-gray-500 mb-2">
                      AI による提案
                    </div>
                    <div
                      className="p-1 text-sm text-gray-800 whitespace-pre-wrap mb-4 max-h-48 overflow-auto"
                      ref={(el) => {
                        if (el) {
                          // Stop wheel event to prevent scrolling the editor
                          el.addEventListener(
                            'wheel',
                            (e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              el.scrollTop += e.deltaY;
                            },
                            { passive: false }
                          );
                        }
                      }}
                    >
                      {aiResult}
                    </div>
                    <div className="border-t border-gray-200 pt-2 flex flex-col gap-2">
                      <button
                        onClick={handleReplace}
                        className="px-3 py-1 hover:bg-gray-100 transition cursor-pointer"
                      >
                        ✔️ 選択範囲を置換
                      </button>
                      <button
                        onClick={handleInsert}
                        className="px-3 py-1 hover:bg-gray-100 transition cursor-pointer"
                      >
                        ⬇️ 下に挿入
                      </button>
                      <button
                        onClick={handleCancel}
                        className="px-3 py-1 hover:bg-gray-100 transition cursor-pointer"
                      >
                        キャンセル
                      </button>
                    </div>

                    {error && (
                      <div className="mt-3 text-red-600 text-xs bg-red-50 rounded p-2 border border-red-200">
                        {error}
                      </div>
                    )}
                  </div>
                </div>
              );
            }

            if (currentMode === 'search') {
              return (
                <div className="w-[320px]">
                  <div className="px-2 py-1 text-xs text-gray-500 border-b flex justify-between items-center">
                    <span>検索して執筆</span>
                    <Button
                      variant="tertiary"
                      onClick={handleBackToMenu}
                      style={{
                        fontSize: '11px',
                        padding: '2px 6px',
                        minHeight: 'auto',
                      }}
                    >
                      ← 戻る
                    </Button>
                  </div>
                  <div className="p-2">
                    <TextareaControl
                      value={searchQuery}
                      onChange={setSearchQuery}
                      placeholder="検索キーワードや指示を入力してください..."
                      rows={3}
                      className="mb-2"
                    />
                    <Button
                      variant="primary"
                      onClick={handleSearchAndWrite}
                      disabled={isLoading || !searchQuery.trim()}
                      className="w-full"
                    >
                      {isLoading ? '検索中...' : '検索して執筆'}
                    </Button>
                  </div>
                </div>
              );
            }

            return (
              <div className="w-[320px]">
                {/* カスタム指示 - 最初から表示 */}
                <div className="px-2 py-2 border-b border-gray-200">
                  <div className="text-xs text-gray-500 mb-1">カスタム指示</div>
                  <div className="flex gap-1">
                    <TextControl
                      value={customPrompt}
                      onChange={setCustomPrompt}
                      placeholder="選択したテキストに対する指示..."
                      className="flex-1"
                      style={{ marginBottom: 0 }}
                    />
                    <Button
                      variant="primary"
                      onClick={handleCustomPromptExecute}
                      disabled={isLoading || !customPrompt.trim()}
                      style={{
                        minWidth: 'auto',
                        padding: '6px 8px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      →
                    </Button>
                  </div>
                </div>

                <div className="px-2 py-1 text-xs text-gray-500 border-b">
                  選択範囲を編集
                </div>
                {TEXT_EDIT_OPTIONS.map((option) => (
                  <MenuItem
                    key={option.value}
                    onClick={handleProcessWithAI(option)}
                    disabled={isLoading}
                  >
                    {option.label}
                  </MenuItem>
                ))}
                <div className="px-2 py-1 text-xs text-gray-500 border-b mt-2">
                  Agentを使う
                </div>
                {AGENT_OPTIONS.map((option) => (
                  <MenuItem
                    key={option.value}
                    onClick={handleProcessWithAgent(option)}
                    disabled={isLoading}
                  >
                    {option.label}
                  </MenuItem>
                ))}
                {error && (
                  <div className="components-notice is-error">{error}</div>
                )}
              </div>
            );
          }}
        />
      </ToolbarGroup>
    </BlockControls>
  );
};

export default TextEnhancementComponent;
