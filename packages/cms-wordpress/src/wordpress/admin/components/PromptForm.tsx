import { useState, useEffect } from '@wordpress/element';
import {
  Button,
  TextControl,
  TextareaControl,
  SelectControl,
  CheckboxControl,
  Modal,
  Flex,
  FlexItem,
} from '@wordpress/components';
import {
  PromptSetting,
  PromptCategory,
  StyleSetting,
} from '@agentic-ai-cms/types';
import { AVAILABLE_MODELS } from '@agentic-ai-cms/cms-core';
import { useTranslation } from 'react-i18next';

interface PromptFormProps {
  prompt?: PromptSetting;
  styles: StyleSetting[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (
    prompt: Omit<PromptSetting, 'id' | 'createdAt' | 'updatedAt'>
  ) => void;
  isProcessing: boolean;
}

const defaultPrompt: Omit<PromptSetting, 'id' | 'createdAt' | 'updatedAt'> = {
  name: '',
  description: '',
  category: 'custom',
  promptText: '',
  modelId: 'global.anthropic.claude-haiku-4-5-20251001-v1:0',
  useAgent: false,
  order: 0,
};

const MODELS = AVAILABLE_MODELS.bedrock.map((model) => {
  return {
    label: model.name,
    value: model.id,
  };
});

const PromptForm = ({
  prompt,
  styles,
  isOpen,
  onClose,
  onSave,
  isProcessing,
}: PromptFormProps) => {
  const { t } = useTranslation();
  const [formData, setFormData] =
    useState<Omit<PromptSetting, 'id' | 'createdAt' | 'updatedAt'>>(
      defaultPrompt
    );
  const isEditing = !!prompt?.id;

  useEffect(() => {
    if (prompt) {
      const { id, createdAt, updatedAt, ...rest } = prompt;
      setFormData(rest);
    } else {
      setFormData(defaultPrompt);
    }
  }, [prompt]);

  const handleChange = (
    key: keyof typeof formData,
    value: string | boolean
  ) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleCategoryChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      category: value as PromptCategory,
    }));
  };

  const handleSubmit = () => {
    onSave(formData);
  };

  if (!isOpen) {
    return null;
  }

  return (
    <Modal
      title={isEditing ? t('admin.prompt_.edit') : t('admin.prompt_.create')}
      onRequestClose={onClose}
      className="agentic-ai-cms-modal"
    >
      <div className="p-4">
        <TextControl
          label={t('admin.prompt_.label_name')}
          value={formData.name}
          onChange={(value) => handleChange('name', value)}
          className="mb-4"
          required
        />

        <TextControl
          label={t('admin.prompt_.label_description')}
          value={formData.description || ''}
          onChange={(value) => handleChange('description', value)}
          className="mb-4"
        />

        <SelectControl
          label={t('admin.prompt_.label_category')}
          value={formData.category}
          options={[
            { label: 'エディター', value: 'editor' },
            { label: 'ツールバー', value: 'toolbar' },
            { label: 'ワークフロー', value: 'workflow' },
            { label: 'メディア', value: 'media' },
            { label: 'カスタム', value: 'custom' },
          ]}
          onChange={handleCategoryChange}
          className="mb-4"
        />

        <SelectControl
          label={t('admin.prompt_.label_model')}
          value={formData.modelId || ''}
          options={MODELS}
          onChange={(value) => handleChange('modelId', value)}
          className="mb-4"
        />

        {styles.length > 0 && (
          <SelectControl
            label={t('admin.prompt_.label_style')}
            value={formData.styleId || ''}
            options={[
              { label: '選択なし', value: '' },
              ...styles.map((style) => ({
                label: style.name,
                value: style.id,
              })),
            ]}
            onChange={(value) => handleChange('styleId', value)}
            className="mb-4"
          />
        )}

        <CheckboxControl
          label={t('admin.prompt_.use_agent')}
          help={t('admin.prompt_.msg_use_agent')}
          checked={!!formData.useAgent}
          onChange={(checked) => handleChange('useAgent', checked)}
          className="mb-4"
        />

        <TextareaControl
          label={t('admin.prompt_.label_prompt_text')}
          help={t('admin.prompt_.placeholder_prompt_text')}
          value={formData.promptText}
          onChange={(value) => handleChange('promptText', value)}
          rows={8}
          className="mb-4"
          required
        />

        <Flex justify="flex-end" gap={2} className="mt-6">
          <FlexItem>
            <Button variant="tertiary" onClick={onClose}>
              {t('admin.prompt_.btn_cancel')}
            </Button>
          </FlexItem>
          <FlexItem>
            <Button
              variant="primary"
              onClick={handleSubmit}
              disabled={isProcessing || !formData.name || !formData.promptText}
            >
              {isProcessing
                ? t('admin.prompt_.msg_saving')
                : t('admin.prompt_.btn_save')}
            </Button>
          </FlexItem>
        </Flex>
      </div>
    </Modal>
  );
};

export default PromptForm;
