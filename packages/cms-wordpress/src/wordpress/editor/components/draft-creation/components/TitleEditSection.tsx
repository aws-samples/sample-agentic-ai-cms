import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, TextControl } from '@wordpress/components';
import { PiPencilSimpleLine } from 'react-icons/pi';
import { TitleEditSectionProps } from '../types';

const TitleEditSection: React.FC<TitleEditSectionProps> = ({
  title,
  isEditing,
  onStartEdit,
  onSave,
  onCancel,
}) => {
  const { t } = useTranslation();
  const [editTitle, setEditTitle] = useState(title);

  useEffect(() => {
    setEditTitle(title);
  }, [title]);

  const handleSave = () => {
    if (editTitle.trim()) {
      onSave(editTitle.trim());
    }
  };

  const handleCancel = () => {
    setEditTitle(title);
    onCancel();
  };

  if (isEditing) {
    return (
      <div className="flex items-center space-x-3">
        <div className="flex-1">
          <TextControl
            value={editTitle}
            onChange={setEditTitle}
            className="text-xl font-semibold"
          />
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="primary"
            size="small"
            onClick={handleSave}
            disabled={!editTitle.trim()}
            className="bg-orange-500 hover:bg-orange-600 border-orange-500"
          >
            {t('editor.title_edit_section.save')}
          </Button>
          <Button variant="tertiary" size="small" onClick={handleCancel}>
            {t('editor.title_edit_section.cancel')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-3">
      <h2 className="text-xl font-semibold text-gray-900 flex-1">{title}</h2>
      <Button
        variant="tertiary"
        size="small"
        onClick={onStartEdit}
        className="text-gray-600 hover:text-gray-800"
      >
        <PiPencilSimpleLine className="w-4 h-4" />
      </Button>
    </div>
  );
};

export default TitleEditSection;
