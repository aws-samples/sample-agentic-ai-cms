import {
  PanelBody,
  Button,
  SelectControl,
  Spinner,
} from '@wordpress/components';
import { useTranslation } from 'react-i18next';
import { useState, useEffect } from '@wordpress/element';
import { PiMagnifyingGlass, PiGear } from 'react-icons/pi';
import AIFlowModal from './AIFlowModal';
import FactCheckComponent from './FactCheckComponent';
import { useAI } from '@agentic-ai-cms/cms-core/hooks/useAI';
import { useAIContentSettings } from '@agentic-ai-cms/cms-core/hooks/useAIContentSettings';
import { AVAILABLE_MODELS } from '@agentic-ai-cms/cms-core';

export const AssistanceComponent = () => {
  const { t } = useTranslation();
  const [isProofreadModalOpen, setIsProofreadModalOpen] = useState(false);
  const [isFactCheckModalOpen, setIsFactCheckModalOpen] = useState(false);
  const [isStyleModalOpen, setIsStyleModalOpen] = useState(false);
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
      <div className="agentic-ai-cms-assistance">
        <div className="flex justify-center items-center p-4">
          <Spinner />
        </div>
      </div>
    );
  }

  return (
    <div className="agentic-ai-cms-assistance">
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

      {/* <PanelBody
				title={t('editor.assistance_.proofreading')}
				initialOpen={true}
				icon={<PiPencilLine />}
			>
				<p className="text-sm text-gray-600 mb-4">
					{t('editor.assistance_.proofread_and_improve_article')}
				</p>
				<Button
					variant="secondary"
					className="w-full justify-center"
					onClick={() => setIsProofreadModalOpen(true)}
				>
					{t('editor.assistance_.start_proofreading')}
				</Button>
			</PanelBody> */}

      <PanelBody
        title={t('editor.assistance_.fact_checking')}
        initialOpen={true}
        icon={<PiMagnifyingGlass />}
      >
        <p className="text-sm text-gray-600 mb-4">
          {t('editor.assistance_.verify_article_content_and_sources')}
        </p>
        <Button
          variant="secondary"
          className="w-full justify-center"
          onClick={() => setIsFactCheckModalOpen(true)}
        >
          {t('editor.assistance_.start_fact_checking')}
        </Button>
      </PanelBody>

      {/* <PanelBody
				title={t('editor.assistance_.style_unification')}
				initialOpen={true}
				icon={<PiTextT />}
			>
				<p className="text-sm text-gray-600 mb-4">
					{t('editor.assistance_.check_tone_and_expression_consistency')}
				</p>
				<Button
					variant="secondary"
					className="w-full justify-center"
					onClick={() => setIsStyleModalOpen(true)}
				>
					{t('editor.assistance_.start_style_check')}
				</Button>
			</PanelBody> */}

      <AIFlowModal
        isOpen={isProofreadModalOpen}
        onClose={() => setIsProofreadModalOpen(false)}
        title={t('editor.assistance_.proofreading_support')}
      >
        <p>{t('editor.assistance_.implement_proofreading_support')}</p>
      </AIFlowModal>

      <AIFlowModal
        isOpen={isFactCheckModalOpen}
        onClose={() => setIsFactCheckModalOpen(false)}
        title={t('editor.assistance_.fact_checking')}
        size="large"
      >
        <FactCheckComponent />
      </AIFlowModal>

      <AIFlowModal
        isOpen={isStyleModalOpen}
        onClose={() => setIsStyleModalOpen(false)}
        title={t('editor.assistance_.style_unification')}
      >
        <p>{t('editor.assistance_.implement_style_unification')}</p>
      </AIFlowModal>
    </div>
  );
};

export default AssistanceComponent;
