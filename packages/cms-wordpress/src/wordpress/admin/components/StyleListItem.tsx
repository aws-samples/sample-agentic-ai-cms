import { useTranslation } from 'react-i18next';
import {
  Button,
  Card,
  CardBody,
  Flex,
  FlexItem,
  ToggleControl,
} from '@wordpress/components';
import { StyleSetting } from '@agentic-ai-cms/types';

interface StyleListItemProps {
  style: StyleSetting;
  isDefault?: boolean;
  onEdit: (style: StyleSetting) => void;
  onDelete: (styleId: string) => void;
  onToggleEnabled?: (styleId: string, enabled: boolean) => void;
  onCopy?: (styleId: string) => void;
}

const StyleListItem = ({
  style,
  isDefault = false,
  onEdit,
  onDelete,
  onToggleEnabled,
  onCopy,
}: StyleListItemProps) => {
  const { t } = useTranslation();
  return (
    <Card className="my-3">
      <CardBody>
        <Flex justify="space-between" align="center" gap={4}>
          <FlexItem>
            <h3 className="text-lg font-medium">{style.name}</h3>
            <p className="text-sm text-gray-600">{style.description || '-'}</p>
            <p className="text-xs text-gray-500 mt-1">
              {style.language === 'ja' ? '日本語' : style.language}
            </p>
            {isDefault && (
              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded mt-1 inline-block">
                {t('admin.style_list_item.default')}
              </span>
            )}
          </FlexItem>
          <FlexItem>
            <Flex gap={2} direction="column" justify="center">
              {onToggleEnabled && (
                <ToggleControl
                  label={
                    style.enabled
                      ? t('admin.style_list_item.enabled')
                      : t('admin.style_list_item.disabled')
                  }
                  checked={!!style.enabled}
                  onChange={() => onToggleEnabled(style.id, !style.enabled)}
                />
              )}
              <Flex gap={2}>
                <Button variant="secondary" onClick={() => onEdit(style)}>
                  {t('admin.style_list_item.edit')}
                </Button>
                {onCopy && (
                  <Button variant="secondary" onClick={() => onCopy(style.id)}>
                    {t('admin.style_list_item.copy')}
                  </Button>
                )}
                {!style.isDefault && (
                  <Button
                    variant="tertiary"
                    isDestructive
                    onClick={() => onDelete(style.id)}
                  >
                    {t('admin.style_list_item.delete')}
                  </Button>
                )}
              </Flex>
            </Flex>
          </FlexItem>
        </Flex>
      </CardBody>
    </Card>
  );
};

export default StyleListItem;
