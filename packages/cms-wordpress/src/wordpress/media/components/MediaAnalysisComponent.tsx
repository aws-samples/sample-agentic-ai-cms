import React, { useState, ChangeEvent, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import '../../../i18n/config';
import { useAI } from '@agentic-ai-cms/cms-core/hooks/useAI';
import { generateMediaAnalysisPrompt } from '@agentic-ai-cms/cms-core/prompts/mediaPrompts';
import {
  MediaType,
  StrandsImageBlock,
  StrandsTextBlock,
} from '@agentic-ai-cms/types';
import { AVAILABLE_MODELS } from '@agentic-ai-cms/cms-core';
import { Spinner } from '@wordpress/components';
import { getImageFormatFromMimeType } from '@agentic-ai-cms/cms-core/prompts/contentPrompts';

interface MediaAnalysisProps {
  mediaId?: string | number;
  mediaUrl?: string;
  mediaType?: string;
}

interface GenerationResult {
  alt?: string;
  title?: string;
  caption?: string;
  description?: string;
}

interface AppliedFields {
  alt: boolean;
  title: boolean;
  caption: boolean;
  description: boolean;
}

/**
 * メディア分析コンポーネント
 * @param {Object} props           - コンポーネントのプロパティ
 * @param {number} props.mediaId   - メディアのID
 * @param {string} props.mediaUrl  - メディアのURL
 * @param {string} props.mediaType - メディアのタイプ
 */
const MediaAnalysisComponent: React.FC<MediaAnalysisProps> = (props) => {
  const { mediaUrl, mediaType } = props;
  const { t } = useTranslation();
  const { callAI } = useAI();
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationResult, setGenerationResult] = useState<GenerationResult>(
    {}
  );
  const [error, setError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(true);
  const [selectedModel, setSelectedModel] = useState<string>(
    AVAILABLE_MODELS.bedrock[0].id
  );
  const [selectedLanguage, setSelectedLanguage] = useState<'ja' | 'en'>('ja');
  const [appliedFields, setAppliedFields] = useState<AppliedFields>({
    alt: false,
    title: false,
    caption: false,
    description: false,
  });

  // 初期状態での言語設定確認用のデバッグログ
  useEffect(() => {
    console.log(t('editor.media.initial_language_setting'), selectedLanguage);
  }, [selectedLanguage, t]);

  // 言語設定変更時のデバッグログ
  useEffect(() => {
    console.log(t('editor.media.language_setting_changed'), selectedLanguage);
  }, [selectedLanguage, t]);

  /**
   * 各フィールドに個別に値を適用する関数
   * @param field
   */
  const applyField = (field: keyof GenerationResult) => {
    let selector1 = '',
      selector2 = '';
    const value = generationResult[field] || '';

    // モーダル内の要素を特定するためのセレクター
    const modalRoot = document.querySelector('.media-modal-content');
    const attachmentDetails = modalRoot?.querySelector('.attachment-details');

    switch (field) {
      case 'alt':
        selector1 = 'textarea[id^="attachment-details-alt-text"]';
        selector2 = 'textarea[id^="attachment-details-two-column-alt-text"]';
        break;
      case 'title':
        selector1 = 'input[id^="attachment-details-title"]';
        selector2 = 'input[id^="attachment-details-two-column-title"]';
        break;
      case 'caption':
        selector1 = 'textarea[id^="attachment-details-caption"]';
        selector2 = 'textarea[id^="attachment-details-two-column-caption"]';
        break;
      case 'description':
        selector1 = 'textarea[id^="attachment-details-description"]';
        selector2 = 'textarea[id^="attachment-details-two-column-description"]';
        break;
      default:
        return;
    }

    // モーダル内の要素を優先的に検索
    const field1 =
      attachmentDetails?.querySelector(selector1) ||
      document.querySelector(selector1);
    const field2 =
      attachmentDetails?.querySelector(selector2) ||
      document.querySelector(selector2);

    if (field1) {
      (field1 as HTMLInputElement | HTMLTextAreaElement).value = value;
      field1.dispatchEvent(new Event('change', { bubbles: true }));
      if (field === 'caption') {
        (field1 as HTMLTextAreaElement).focus();
        (field1 as HTMLTextAreaElement).blur();
      }
    }
    if (field2) {
      (field2 as HTMLInputElement | HTMLTextAreaElement).value = value;
      field2.dispatchEvent(new Event('change', { bubbles: true }));
      if (field === 'caption') {
        (field2 as HTMLTextAreaElement).focus();
        (field2 as HTMLTextAreaElement).blur();
      }
    }

    // 適用状態を更新
    setAppliedFields((prev) => ({
      ...prev,
      [field]: true,
    }));

    // 3秒後に適用状態をリセット
    setTimeout(() => {
      setAppliedFields((prev) => ({
        ...prev,
        [field]: false,
      }));
    }, 3000);
  };

  /**
   * AIでメディア分析を実行し、メタデータを生成する
   */
  const handleGenerateMetadata = async () => {
    if (!mediaUrl || !mediaType) {
      setError(t('editor.media.insufficient_media_info'));
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      // 画像の場合は、画像データを取得してBase64エンコード
      let mediaData: string | undefined;

      if (mediaType.startsWith('image/')) {
        try {
          // 画像URLから画像データを取得してBase64エンコード
          const response = await fetch(mediaUrl);
          const blob = await response.blob();

          // BlobをBase64に変換
          const reader = new FileReader();
          mediaData = await new Promise<string>((resolve, reject) => {
            reader.onloadend = () => {
              const result = reader.result as string;
              resolve(result);
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
        } catch (fetchError) {
          console.warn(t('editor.media.image_data_fetch_failed'), fetchError);
          // フォールバック: URLのみを使用
        }
      }

      // LLM直接呼び出し用のリクエスト
      const aiRequest = {
        messages: [
          {
            role: 'user' as const,
            content: [
              {
                text: generateMediaAnalysisPrompt(mediaType as MediaType, {
                  language: selectedLanguage,
                  analysisType: 'full',
                  includeTags: true,
                }),
              } as StrandsTextBlock,
              ...(mediaData
                ? [
                    {
                      image: {
                        format: getImageFormatFromMimeType(mediaType),
                        source: {
                          bytes: mediaData.split(',')[1], // Remove data:image/...;base64, prefix
                        },
                      },
                    } as StrandsImageBlock,
                  ]
                : []),
            ],
          },
        ],
        modelId: selectedModel,
        temperature: 0.7,
        maxTokens: 4000,
      };

      // LLM直接呼び出し
      const result = await callAI(aiRequest);

      console.log(t('editor.media.llm_analysis_result'), {
        hasResult: !!result,
        hasText: !!result?.text,
      });

      // 分析結果から各フィールドを抽出
      if (result?.text) {
        const newGenerationResult: GenerationResult = {};

        if (mediaType.startsWith('image/')) {
          // AI応答の前処理（XMLタグ除去など）
          let cleanText = result.text
            .replace(/<result>/g, '')
            .replace(/<\/result>/g, '')
            .replace(/<output>/g, '')
            .replace(/<\/output>/g, '')
            .trim();

          // JSONブロックの抽出
          const jsonMatch = cleanText.match(/```json\s*([\s\S]*?)\s*```/);
          if (jsonMatch) {
            cleanText = jsonMatch[1];
          }

          // AI応答をJSONとしてパースする場合
          let parsedResult: any;
          try {
            parsedResult = JSON.parse(cleanText);
            console.log(t('editor.media.json_parse_success'), parsedResult);
          } catch (parseError) {
            console.warn(t('editor.media.json_parse_failed'), parseError);
            console.log(
              t('editor.media.parse_target_text'),
              cleanText.substring(0, 500)
            );

            // JSONパースに失敗した場合は、文字列として扱う
            parsedResult = {
              alt: cleanText,
              title: t('editor.media.ai_generated_title'),
              caption: cleanText,
              description: cleanText,
            };
          }

          // Alt text
          newGenerationResult.alt =
            parsedResult.alt ||
            parsedResult.altText ||
            parsedResult.alt_text ||
            '';

          // Title
          newGenerationResult.title = parsedResult.title || '';

          // Caption
          newGenerationResult.caption = parsedResult.caption || '';

          // Description
          newGenerationResult.description = parsedResult.description || '';

          // タグ情報がある場合は説明文に追加
          if (
            parsedResult.tags &&
            Array.isArray(parsedResult.tags) &&
            parsedResult.tags.length > 0
          ) {
            const tagsString = parsedResult.tags.join(', ');
            newGenerationResult.description += `\n\n${t('editor.media.tags')}: ${tagsString}`;
          }

          console.log(t('editor.media.extracted_data'), {
            alt: newGenerationResult.alt?.substring(0, 50),
            title: newGenerationResult.title,
            caption: newGenerationResult.caption?.substring(0, 50),
            description: newGenerationResult.description?.substring(0, 50),
            hasTags: !!(parsedResult.tags && parsedResult.tags.length > 0),
          });
        }

        // 状態を更新
        setGenerationResult(newGenerationResult);
        console.log(t('editor.media.generation_result_set'), {
          generationResult: newGenerationResult,
          language: selectedLanguage,
        });
      } else {
        console.warn(t('editor.media.unexpected_analysis_result'), result);
      }
    } catch (err) {
      console.error(t('editor.media.media_analysis_error'), err);
      setError(
        err instanceof Error
          ? err.message
          : t('editor.media.unexpected_error_during_generation')
      );
    } finally {
      setIsGenerating(false);
    }
  };

  // 生成結果のプレビューをレンダリング
  const renderResults = () => {
    if (!generationResult || Object.keys(generationResult).length === 0) {
      return null;
    }

    return (
      <div className="mt-4 space-y-4">
        {generationResult.alt && (
          <div className="border p-2 rounded bg-gray-50">
            <div className="font-bold text-xs mb-1">
              {t('editor.media.alt_text')}
            </div>
            <div className="mb-2 text-sm text-gray-700 break-words">
              {generationResult.alt}
            </div>
            <button
              className="px-2 py-1 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded text-xs"
              onClick={() => applyField('alt')}
              type="button"
            >
              {appliedFields.alt
                ? t('editor.media.applied')
                : t('editor.media.apply_alt_text')}
            </button>
          </div>
        )}
        {generationResult.title && (
          <div className="border p-2 rounded bg-gray-50">
            <div className="font-bold text-xs mb-1">
              {t('editor.media.title')}
            </div>
            <div className="mb-2 text-sm text-gray-700 break-words">
              {generationResult.title}
            </div>
            <button
              className="px-2 py-1 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded text-xs"
              onClick={() => applyField('title')}
              type="button"
            >
              {appliedFields.title
                ? t('editor.media.applied')
                : t('editor.media.apply_title')}
            </button>
          </div>
        )}
        {generationResult.caption && (
          <div className="border p-2 rounded bg-gray-50">
            <div className="font-bold text-xs mb-1">
              {t('editor.media.caption')}
            </div>
            <div className="mb-2 text-sm text-gray-700 break-words">
              {generationResult.caption}
            </div>
            <button
              className="px-2 py-1 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded text-xs"
              onClick={() => applyField('caption')}
              type="button"
            >
              {appliedFields.caption
                ? t('editor.media.applied')
                : t('editor.media.apply_caption')}
            </button>
          </div>
        )}
        {generationResult.description && (
          <div className="border p-2 rounded bg-gray-50">
            <div className="font-bold text-xs mb-1">
              {t('editor.media.description')}
            </div>
            <div className="mb-2 text-sm text-gray-700 break-words whitespace-pre-line">
              {generationResult.description}
            </div>
            <button
              className="px-2 py-1 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded text-xs"
              onClick={() => applyField('description')}
              type="button"
            >
              {appliedFields.description
                ? t('editor.media.applied')
                : t('editor.media.apply_description')}
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full">
      <div>
        <button
          onClick={handleGenerateMetadata}
          disabled={isGenerating}
          className="w-full py-2 outline outline-2 outline-gray-300 text-gray-700 font-medium rounded text-sm transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
        >
          {isGenerating ? (
            <span className="flex items-center">
              <Spinner className="w-4 h-4" />
              {t('editor.media.generating')}
            </span>
          ) : (
            t('editor.media.generate_metadata_with_ai')
          )}
        </button>
        <button
          className="text-xs text-gray-500 hover:text-gray-700 mt-1 flex items-center"
          onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
            e.preventDefault();
            setShowAdvanced(!showAdvanced);
          }}
        >
          {showAdvanced
            ? t('editor.media.close_advanced_settings')
            : t('editor.media.open_advanced_settings')}
        </button>
      </div>

      {showAdvanced && (
        <div className="p-2 border border-gray-200 rounded mt-2 bg-gray-50">
          <div className="mb-2">
            <label
              className="block text-xs font-medium text-gray-700 mb-1"
              htmlFor="model-select"
            >
              {t('editor.media.model_selection')}
            </label>
            <select
              id="model-select"
              className="w-full text-sm border border-gray-300 rounded px-2 py-1"
              value={selectedModel}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                setSelectedModel(e.target.value)
              }
            >
              {AVAILABLE_MODELS.bedrock.map((model) => (
                <option value={model.id} key={model.id}>
                  {model.name}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-2">
            <label
              className="block text-xs font-medium text-gray-700 mb-1"
              htmlFor="language-select"
            >
              {t('editor.media.language_selection')}
            </label>
            <select
              id="language-select"
              className="w-full text-sm border border-gray-300 rounded px-2 py-1"
              value={selectedLanguage}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                const newLanguage = e.target.value as 'ja' | 'en';
                console.log(t('editor.media.language_change'), newLanguage);
                setSelectedLanguage(newLanguage);
              }}
            >
              <option value="ja">{t('editor.media.japanese')}</option>
              <option value="en">{t('editor.media.english')}</option>
            </select>
          </div>
        </div>
      )}

      {/* 生成結果のプレビュー */}
      {renderResults()}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative mt-2">
          <p className="text-sm">{error}</p>
        </div>
      )}
    </div>
  );
};

export default MediaAnalysisComponent;
