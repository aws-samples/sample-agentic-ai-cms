import { useState, useEffect } from '@wordpress/element';
import { useTranslation } from 'react-i18next';
import {
  Button,
  TextControl,
  TextareaControl,
  SelectControl,
  Modal,
  Flex,
  FlexItem,
} from '@wordpress/components';
import { StyleSetting, Language } from '@agentic-ai-cms/types';

interface StyleFormProps {
  style?: StyleSetting;
  isOpen: boolean;
  onClose: () => void;
  onSave: (style: Omit<StyleSetting, 'id' | 'createdAt' | 'updatedAt'>) => void;
  isProcessing: boolean;
}

const defaultStyle: Omit<StyleSetting, 'id' | 'createdAt' | 'updatedAt'> = {
  name: '',
  language: 'ja',
  description: '',
  systemPrompt: '',
};

const StyleForm = ({
  style,
  isOpen,
  onClose,
  onSave,
  isProcessing,
}: StyleFormProps) => {
  const { t } = useTranslation();
  const [formData, setFormData] =
    useState<Omit<StyleSetting, 'id' | 'createdAt' | 'updatedAt'>>(
      defaultStyle
    );
  const isEditing = !!style?.id;

  useEffect(() => {
    if (style) {
      const { id, createdAt, updatedAt, ...rest } = style;
      setFormData(rest);
    } else {
      setFormData(defaultStyle);
    }
  }, [style]);

  const handleChange = (key: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = () => {
    onSave(formData);
  };

  if (!isOpen) {
    console.log('Agentic AI CMS: StyleForm is not open');
    return null;
  }
  console.log('Agentic AI CMS: StyleForm is open');

  return (
    <Modal
      title={isEditing ? t('admin.style_.edit') : t('admin.style_.create_new')}
      onRequestClose={onClose}
      className="agentic-ai-cms-modal"
    >
      <div className="p-4">
        <TextControl
          label={t('admin.style_.label_name')}
          value={formData.name}
          onChange={(value) => handleChange('name', value)}
          className="mb-4"
          required
        />

        <SelectControl
          label={t('admin.style_.label_language')}
          value={formData.language}
          options={[
            { label: '日本語', value: 'ja' },
            { label: '英語', value: 'en' },
          ]}
          onChange={(value) => handleChange('language', value as Language)}
          className="mb-4"
        />

        <TextControl
          label={t('admin.style_.label_description')}
          value={formData.description || ''}
          onChange={(value) => handleChange('description', value)}
          className="mb-4"
        />

        <TextareaControl
          label={t('admin.style_.label_system_prompt')}
          help={t('admin.style_.prompt_system_prompt')}
          value={formData.systemPrompt}
          onChange={(value) => handleChange('systemPrompt', value)}
          rows={6}
          className="mb-4"
          required
        />

        <Flex justify="flex-end" gap={2} className="mt-6">
          <FlexItem>
            <Button variant="tertiary" onClick={onClose}>
              {t('admin.style_.action_cancel')}
            </Button>
          </FlexItem>
          <FlexItem>
            <Button
              variant="primary"
              onClick={handleSubmit}
              disabled={
                isProcessing || !formData.name || !formData.systemPrompt
              }
            >
              {isProcessing
                ? t('admin.style_.message_saving')
                : t('admin.style_.action_save')}
            </Button>
          </FlexItem>
        </Flex>
      </div>
    </Modal>
  );
};

export default StyleForm;
