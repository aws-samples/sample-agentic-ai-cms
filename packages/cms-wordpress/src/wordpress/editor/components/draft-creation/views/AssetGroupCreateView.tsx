import React, { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Button,
  Card,
  CardBody,
  TextControl,
  TextareaControl,
} from '@wordpress/components';
import { PiArrowLeft } from 'react-icons/pi';
import { AssetGroupCreateViewProps } from '../types';

const AssetGroupCreateView: React.FC<AssetGroupCreateViewProps> = ({
  loading,
  onBack,
  onSubmit,
}) => {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (title.trim()) {
        onSubmit(title.trim(), description.trim());
      }
    },
    [title, description, onSubmit]
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button
          variant="tertiary"
          onClick={onBack}
          className="text-gray-600 hover:text-gray-800"
        >
          <PiArrowLeft className="w-4 h-4 mr-1" />
          {t('editor.asset_group_create_view.back')}
        </Button>
        <h2 className="text-xl font-semibold text-gray-900">
          {t('editor.asset_group_create_view.create_new_asset_group')}
        </h2>
      </div>

      <Card>
        <CardBody>
          <form onSubmit={handleSubmit} className="space-y-4">
            <TextControl
              label={t('editor.asset_group_create_view.title')}
              value={title}
              onChange={setTitle}
              required
              placeholder={t(
                'editor.asset_group_create_view.title_placeholder'
              )}
            />

            <TextareaControl
              label={t('editor.asset_group_create_view.description')}
              value={description}
              onChange={setDescription}
              placeholder={t(
                'editor.asset_group_create_view.description_placeholder'
              )}
              rows={3}
            />

            <div className="flex items-center space-x-3 pt-4">
              <Button
                type="submit"
                variant="primary"
                disabled={!title.trim() || loading}
                className="bg-orange-500 hover:bg-orange-600 border-orange-500"
              >
                {loading
                  ? t('editor.asset_group_create_view.creating')
                  : t('editor.asset_group_create_view.create')}
              </Button>
              <Button variant="tertiary" onClick={onBack} disabled={loading}>
                {t('editor.asset_group_create_view.cancel')}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
};

export default AssetGroupCreateView;
