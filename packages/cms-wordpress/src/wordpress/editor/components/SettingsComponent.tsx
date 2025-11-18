import { PanelBody, SelectControl, Spinner } from '@wordpress/components';
import { useTranslation } from 'react-i18next';
import { useEffect } from '@wordpress/element';
import { PiGear } from 'react-icons/pi';
import { useAI } from '@agentic-ai-cms/cms-core/hooks/useAI';
import { useAIContentSettings } from '@agentic-ai-cms/cms-core/hooks/useAIContentSettings';
import { AVAILABLE_MODELS } from '@agentic-ai-cms/cms-core';

export const SettingsComponent = () => {
  const { t } = useTranslation();
  const { getEnabledSettings, loadAIContentSettings, isLoading } =
    useAIContentSettings();
  const { selectedStyle, setSelectedStyle, selectedModel, setSelectedModel } =
    useAI();

  // 設定の読み込み
  useEffect(() => {
    loadAIContentSettings().catch(console.error);
  }, [loadAIContentSettings]);

  // 有効なスタイルのみを取得
  const enabledSettings = getEnabledSettings();

  // スタイルの選択肢を作成
  const styleOptions = [
    { label: '選択なし', value: '' },
    ...enabledSettings.styles.map((style: any) => ({
      label: style.name,
      value: style.id,
    })),
  ];

  // モデルの選択肢を作成
  const modelOptions = Object.entries(AVAILABLE_MODELS).flatMap(
    ([provider, models]) =>
      models.map((model) => ({
        label: `${model.name} (${provider})`,
        value: model.id,
      }))
  );

  if (isLoading) {
    return (
      <div className="agentic-ai-cms-settings">
        <div className="flex justify-center items-center p-4">
          <Spinner />
        </div>
      </div>
    );
  }

  return (
    <div className="agentic-ai-cms-settings">
      <PanelBody
        title={t('editor.assistance_.writing_settings')}
        initialOpen={true}
        icon={<PiGear />}
      >
        <p className="text-sm text-gray-600 mb-4">
          {t('editor.assistance_.adjust_article_writing_style_and_settings')}
        </p>
        <div className="space-y-4">
          <SelectControl
            label={t('editor.assistance_.text_style')}
            value={selectedStyle || ''}
            options={styleOptions}
            onChange={(value) => setSelectedStyle(value || null)}
          />
          <SelectControl
            label={t('editor.assistance_.model_used')}
            value={selectedModel}
            options={modelOptions}
            onChange={(value) => setSelectedModel(value)}
            help={t('editor.assistance_.select_ai_model')}
          />
        </div>
      </PanelBody>
    </div>
  );
};

export default SettingsComponent;
