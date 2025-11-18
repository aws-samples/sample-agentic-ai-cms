/**
 * AIの思考過程を表示するコンポーネント
 */
import { useState } from '@wordpress/element';

interface ThinkingProcessProps {
  steps: any[];
}

// ツール結果の型定義
interface ToolResult {
  type: string;
  toolCallId?: string;
  toolName: string;
  args: {
    query: string;
    [key: string]: any;
  };
  result: any;
}

// ツール呼び出しの型定義
interface ToolCall {
  type: string;
  toolCallId: string;
  toolName: string;
  args: {
    query: string;
    [key: string]: any;
  };
}

// ステップの型定義
interface Step {
  text: string;
  toolCalls?: ToolCall[];
  toolResults?: ToolResult[];
  finishReason?: string;
  [key: string]: any;
}

// 検索結果用の表示コンポーネント
const SearchResultView = ({ result }: { result: ToolResult }) => {
  try {
    // resultプロパティから検索結果を取得
    const searchResult = result.result;
    if (!searchResult || typeof searchResult !== 'string') {
      return (
        <div className="pl-2 text-red-500">
          検索結果のフォーマットが不正です
        </div>
      );
    }

    // 検索結果の文字列をJSONとしてパース
    const parsedResult = JSON.parse(searchResult);

    if (!parsedResult.results || !Array.isArray(parsedResult.results)) {
      return (
        <div className="pl-2 text-gray-800">検索結果はありませんでした</div>
      );
    }

    return (
      <div className="pl-2 text-gray-800 whitespace-pre-wrap">
        {parsedResult.results.map((item: any, sIndex: number) => (
          <a
            key={sIndex}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block mb-1 hover:text-purple-600"
          >
            {item.title}
          </a>
        ))}
      </div>
    );
  } catch {
    return <div className="pl-2 text-red-500">結果の解析に失敗しました</div>;
  }
};

// デフォルトの結果表示用コンポーネント
const DefaultResultView = ({ result }: { result: ToolResult }) => {
  try {
    // 汎用的な結果表示（JSONの場合は整形して表示）
    const content =
      typeof result.result === 'string'
        ? result.result
        : JSON.stringify(result.result);
    let displayContent;

    try {
      // JSONかどうかを確認して整形
      const parsed = JSON.parse(content);
      displayContent = JSON.stringify(parsed, null, 2);
    } catch {
      // JSONでない場合はそのまま表示
      displayContent = content;
    }

    return (
      <div className="pl-2 text-gray-800 whitespace-pre-wrap">
        <pre className="text-xs overflow-x-auto">{displayContent}</pre>
      </div>
    );
  } catch {
    return <div className="pl-2 text-red-500">結果の表示に失敗しました</div>;
  }
};

// ツールタイプに応じた結果表示コンポーネントのマッピング
const ToolResultViewMap: Record<string, React.FC<{ result: ToolResult }>> = {
  search: SearchResultView,
  // 将来的に他のツールタイプを追加する場合はここに追加
  // image: ImageResultView,
  // browse: BrowseResultView,
  // code: CodeResultView,
};

// ツール結果のレンダリングを行う関数
const renderToolResult = (result: ToolResult, index: number) => {
  const ResultComponent =
    ToolResultViewMap[result.toolName] || DefaultResultView;
  return <ResultComponent key={index} result={result} />;
};

/**
 * outputタグで囲まれた部分を削除する
 * @param text テキスト
 */
const removeOutputTagContent = (text: string): string => {
  // outputタグで囲まれた部分を正規表現で削除
  return text.replace(/<output>[\s\S]*?<\/output>/g, '');
};

const ThinkingProcessComponent = ({
  steps,
}: ThinkingProcessProps): JSX.Element | null => {
  const [showThinkingProcess, setShowThinkingProcess] = useState(false);

  // 思考過程がない場合は何も表示しない
  if (!steps || steps.length === 0) {
    return null;
  }

  // 思考過程の表示/非表示を切り替え
  const toggleThinkingProcess = () => {
    setShowThinkingProcess(!showThinkingProcess);
  };

  return (
    <div className="mb-3 border-b border-gray-200 pb-3">
      <button
        onClick={toggleThinkingProcess}
        className="text-xs text-purple-600 hover:text-purple-800 transition"
      >
        {showThinkingProcess ? '思考過程を隠す ▲' : '思考過程を表示 ▼'}
      </button>

      {showThinkingProcess && (
        <div
          className="mt-2 max-h-48 overflow-auto text-xs text-gray-700 bg-gray-50 p-2 rounded"
          ref={(el) => {
            if (el) {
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
          {steps.map((step: Step, index: number) => {
            const hasTools = step.toolResults && step.toolResults.length > 0;

            // finishReasonがstopの場合の処理
            const isFinished = step.finishReason === 'stop';

            // テキスト内容の処理
            let displayText = step.text || '処理中...';
            if (isFinished) {
              // outputタグで囲まれた部分を削除
              displayText = removeOutputTagContent(displayText);
            }

            return (
              <div key={index} className="mb-2 pb-2 border-b border-gray-200">
                <div className="font-semibold text-gray-900">
                  ステップ {index + 1}:
                </div>
                <div className="whitespace-pre-wrap">
                  {displayText}
                  {isFinished && (
                    <div className="mt-2 font-semibold text-green-600">
                      Finish
                    </div>
                  )}
                </div>
                {hasTools && step.toolResults && (
                  <div className="mt-1">
                    {step.toolResults.map(
                      (toolResult: ToolResult, tIndex: number) => (
                        <div key={tIndex} className="mb-2">
                          {/* ツール呼び出し部分 */}
                          <div className="mt-1">
                            <div className="text-xs text-gray-600">
                              ツール呼び出し:
                            </div>
                            <div className="pl-2 text-gray-800">
                              - {toolResult.toolName}: {toolResult.args.query}
                            </div>
                          </div>

                          {/* ツール結果部分 */}
                          <div className="mt-1 pl-4">
                            <div className="text-xs text-gray-600">結果:</div>
                            {renderToolResult(toolResult, tIndex)}
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ThinkingProcessComponent;
