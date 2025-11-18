import { useState } from '@wordpress/element';
import {
  Button,
  SelectControl,
  TextareaControl,
  Card,
  CardBody,
} from '@wordpress/components';
import { useTranslation } from 'react-i18next';
import '../../../i18n/config';
import { PiCopy, PiArrowClockwise, PiTwitterLogo } from 'react-icons/pi';
import { useAI } from '@agentic-ai-cms/cms-core/hooks/useAI';
import { useEditorContent } from '../../hooks/useEditor';
import { useAIContentSettings } from '@agentic-ai-cms/cms-core/hooks/useAIContentSettings';

const TextGenerationComponent = () => {
  const { t } = useTranslation();

  // ツイート生成タイプの定義
  const TWEET_GENERATION_TYPES = [
    {
      value: 'title_only',
      label: t('editor.text_generation_.title_only'),
      description: t('editor.text_generation_.use_article_title'),
    },
    {
      value: 'short_intro',
      label: t('editor.text_generation_.short_description'),
      description: t('editor.text_generation_.article_summary'),
    },
    {
      value: 'detailed_intro',
      label: t('editor.text_generation_.detailed_introduction'),
      description: t('editor.text_generation_.detailed_article_content'),
    },
    {
      value: 'question_hook',
      label: t('editor.text_generation_.question_hook'),
      description: t('editor.text_generation_.reader_engaging_question'),
    },
    {
      value: 'trending_topic',
      label: t('editor.text_generation_.trending_topic'),
      description: t('editor.text_generation_.focus_on_popularity'),
    },
    {
      value: 'value_proposition',
      label: t('editor.text_generation_.value_proposition'),
      description: t('editor.text_generation_.highlight_article_value'),
    },
  ];

  // ツイートスタイルの定義
  const TWEET_STYLES = [
    {
      value: 'casual',
      label: t('editor.text_generation_.casual_tone'),
      description: t('editor.text_generation_.friendly_tone'),
    },
    {
      value: 'professional',
      label: t('editor.text_generation_.business_formal'),
      description: t('editor.text_generation_.professional_tone'),
    },
    {
      value: 'engaging',
      label: t('editor.text_generation_.engagement_focused'),
      description: t('editor.text_generation_.encourage_likes_shares'),
    },
    {
      value: 'educational',
      label: t('editor.text_generation_.educational'),
      description: t('editor.text_generation_.provide_insights'),
    },
  ];

  const [generationType, setGenerationType] = useState('short_intro');
  const [tweetStyle, setTweetStyle] = useState('casual');
  const [customPrompt, setCustomPrompt] = useState('');
  const [generatedTweet, setGeneratedTweet] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [selectedContentStyle, setSelectedContentStyle] = useState<
    string | null
  >(null);

  const { content, title } = useEditorContent();
  const { callAI } = useAI();
  const { aiContentSettings } = useAIContentSettings();

  // コンテンツスタイルのオプション
  const contentStyleOptions = [
    { value: '', label: t('editor.text_generation_.no_style') },
    ...(aiContentSettings.defaultStyles || []).map((style) => ({
      value: style.id,
      label: style.name,
    })),
    ...(aiContentSettings.styles || []).map((style) => ({
      value: style.id,
      label: style.name,
    })),
  ];

  // ツイート生成プロンプトの作成
  const createTweetPrompt = () => {
    const typeConfig = TWEET_GENERATION_TYPES.find(
      (type) => type.value === generationType
    );
    const styleConfig = TWEET_STYLES.find((s) => s.value === tweetStyle);

    // 選択されたコンテンツスタイルを取得
    const selectedStyle = selectedContentStyle
      ? [
          ...(aiContentSettings.defaultStyles || []),
          ...(aiContentSettings.styles || []),
        ].find((s) => s.id === selectedContentStyle)
      : null;

    let basePrompt = `以下の記事からTwitter投稿用のテキストを生成してください。

【記事タイトル】
${title}

【記事内容】
${content.substring(0, 2000)}${content.length > 2000 ? '...' : ''}

【生成タイプ】
${typeConfig?.description}

【投稿スタイル】
${styleConfig?.description}`;

    if (selectedStyle) {
      basePrompt += `

【文体スタイル】
${selectedStyle.description}`;
    }

    basePrompt += `

【制約条件】
- 文字数: 280文字以内
- ハッシュタグは最大3個まで
- URLやメンション（@）は含めない
- 改行は必要に応じて使用
- 読者の関心を引く内容にする

【出力形式】
ツイート本文のみを出力してください。説明や追加情報は不要です。`;

    if (customPrompt.trim()) {
      basePrompt += `

【追加指示】
${customPrompt}`;
    }

    return basePrompt;
  };

  // ツイート生成
  const generateTweet = async () => {
    if (!title && !content) {
      console.warn('記事のタイトルまたは内容が必要です。');
      return;
    }

    setIsGenerating(true);
    setGeneratedTweet('');

    try {
      const prompt = createTweetPrompt();
      const response = await callAI({
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        modelId: '', // AIフックが内部で適切なモデルIDを使用
      });

      if (response.text) {
        setGeneratedTweet(response.text.trim());
      }
    } catch (error) {
      console.error('Tweet generation error:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  // クリップボードにコピー
  const copyToClipboard = async () => {
    if (!generatedTweet) {
      return;
    }

    try {
      await navigator.clipboard.writeText(generatedTweet);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (error) {
      console.error('Copy failed:', error);
      // フォールバック: テキストエリアを使用
      const textArea = document.createElement('textarea');
      textArea.value = generatedTweet;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  };

  // 文字数カウント
  const characterCount = generatedTweet.length;
  const isOverLimit = characterCount > 280;

  return (
    <div className="space-y-6">
      {/* 記事情報表示 */}
      <Card>
        <CardBody>
          <h3 className="text-lg font-medium mb-3">
            {t('editor.text_generation_.article_info')}
          </h3>
          <div className="space-y-2">
            <div>
              <span className="font-medium text-sm text-gray-600">
                {t('editor.text_generation_.label_title')}
              </span>
              <p className="text-sm">
                {title || t('editor.text_generation_.title_not_set')}
              </p>
            </div>
            <div>
              <span className="font-medium text-sm text-gray-600">
                {t('editor.text_generation_.label_content')}
              </span>
              <p className="text-sm text-gray-700">
                {content
                  ? `${content.substring(0, 100)}${content.length > 100 ? '...' : ''} (${content.length}文字)`
                  : t('editor.text_generation_.content_unavailable')}
              </p>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* 生成設定 */}
      <Card>
        <CardBody>
          <h3 className="text-lg font-medium mb-4">
            {t('editor.text_generation_.generation_settings')}
          </h3>
          <div className="space-y-4">
            <SelectControl
              label={t('editor.text_generation_.generation_type')}
              value={generationType}
              options={TWEET_GENERATION_TYPES.map((type) => ({
                label: `${type.label} - ${type.description}`,
                value: type.value,
              }))}
              onChange={(value) => setGenerationType(value || 'short_intro')}
            />

            <SelectControl
              label={t('editor.text_generation_.post_style')}
              value={tweetStyle}
              options={TWEET_STYLES.map((style) => ({
                label: `${style.label} - ${style.description}`,
                value: style.value,
              }))}
              onChange={(value) => setTweetStyle(value || 'casual')}
            />

            <SelectControl
              label={t('editor.text_generation_.tone_style')}
              value={selectedContentStyle || ''}
              options={contentStyleOptions}
              onChange={(value) => setSelectedContentStyle(value || null)}
              help={t('editor.text_generation_.apply_tone_style')}
            />

            <TextareaControl
              label={t('editor.text_generation_.additional_instructions')}
              value={customPrompt}
              onChange={(value) => setCustomPrompt(value || '')}
              placeholder={t(
                'editor.text_generation_.special_requirements_prompt'
              )}
              rows={3}
              help={t(
                'editor.text_generation_.special_requirements_description'
              )}
            />
          </div>
        </CardBody>
      </Card>

      {/* 生成ボタン */}
      <div className="text-center">
        <Button
          variant="primary"
          onClick={generateTweet}
          isBusy={isGenerating}
          disabled={isGenerating || (!title && !content)}
          className="px-8 py-3"
        >
          <PiTwitterLogo className="w-4 h-4 mr-2" />
          {isGenerating
            ? t('editor.text_generation_.generating')
            : t('editor.text_generation_.generate_tweet')}
        </Button>
      </div>

      {/* 生成結果 */}
      {generatedTweet && (
        <Card>
          <CardBody>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-medium">
                {t('editor.text_generation_.generated_tweet')}
              </h3>
              <div className="flex items-center gap-2">
                <span
                  className={`text-sm ${isOverLimit ? 'text-red-600 font-medium' : 'text-gray-500'}`}
                >
                  {characterCount}/280
                </span>
                <Button
                  variant="secondary"
                  size="small"
                  onClick={generateTweet}
                  disabled={isGenerating}
                >
                  <PiArrowClockwise className="w-3 h-3 mr-1" />
                  {t('editor.text_generation_.regenerate')}
                </Button>
              </div>
            </div>

            <div className="relative">
              <div
                className={`border rounded-lg p-4 bg-gray-50 font-mono text-sm whitespace-pre-wrap ${
                  isOverLimit ? 'border-red-300 bg-red-50' : ''
                }`}
              >
                {generatedTweet}
              </div>

              {isOverLimit && (
                <p className="text-red-600 text-xs mt-2">
                  {t('editor.text_generation_.character_limit_exceeded')}
                </p>
              )}
            </div>

            <div className="flex justify-end mt-4">
              <Button
                variant="primary"
                onClick={copyToClipboard}
                className="flex items-center gap-2"
              >
                <PiCopy className="w-4 h-4" />
                {copySuccess
                  ? t('editor.text_generation_.copy_complete')
                  : t('editor.text_generation_.copy_to_clipboard')}
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* 使用方法のガイド */}
      <Card>
        <CardBody>
          <h4 className="font-medium mb-2">
            {t('editor.text_generation_.usage_tips')}
          </h4>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• {t('editor.text_generation_.usage_step_1')}</li>
            <li>• {t('editor.text_generation_.usage_step_2')}</li>
            <li>• {t('editor.text_generation_.usage_step_3')}</li>
            <li>• {t('editor.text_generation_.usage_step_4')}</li>
          </ul>
        </CardBody>
      </Card>
    </div>
  );
};

export default TextGenerationComponent;
