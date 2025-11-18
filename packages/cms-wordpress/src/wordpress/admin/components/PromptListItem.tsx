import {
  Button,
  Card,
  CardBody,
  Flex,
  FlexItem,
  ToggleControl,
} from '@wordpress/components';
import { useTranslation } from 'react-i18next';
import { PromptSetting } from '@agentic-ai-cms/types';

interface PromptListItemProps {
  prompt: PromptSetting;
  isDefault?: boolean;
  onEdit: (prompt: PromptSetting) => void;
  onDelete: (promptId: string) => void;
  onToggleEnabled?: (promptId: string, enabled: boolean) => void;
  onCopy?: (promptId: string) => void;
}

// カテゴリーに応じた色とラベルを返す関数
const getCategoryDisplay = (category: string) => {
  const categoryMap = {
    editor: { label: 'エディター', color: 'blue' },
    toolbar: { label: 'ツールバー', color: 'green' },
    workflow: { label: 'ワークフロー', color: 'purple' },
    media: { label: 'メディア', color: 'orange' },
    custom: { label: 'カスタム', color: 'gray' },
  };

  return (
    categoryMap[category as keyof typeof categoryMap] || {
      label: category,
      color: 'gray',
    }
  );
};

const PromptListItem = ({
  prompt,
  isDefault = false,
  onEdit,
  onDelete,
  onToggleEnabled,
  onCopy,
}: PromptListItemProps) => {
  const { t } = useTranslation();
  const categoryInfo = getCategoryDisplay(prompt.category);

  return (
    <Card className="my-3">
      <CardBody>
        <Flex justify="space-between" align="center" gap={4}>
          <FlexItem>
            <Flex align="center" gap={2}>
              <h3 className="text-lg font-medium">{prompt.name}</h3>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-sm font-medium bg-${categoryInfo.color}-100 text-${categoryInfo.color}-800`}
              >
                {categoryInfo.label}
              </span>
              {prompt.useAgent && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-sm font-medium bg-yellow-100 text-yellow-800">
                  Agent
                </span>
              )}
              {isDefault && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-sm font-medium bg-blue-100 text-blue-800">
                  {t('admin.prompt_list_item.default')}
                </span>
              )}
            </Flex>
            <p className="text-sm text-gray-600 mt-1">
              {prompt.description || '-'}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {prompt.modelId
                ? `Model: ${prompt.modelId
                    .split(':')[0]
                    .split('-')
                    .slice(-2)
                    .join(' ')}`
                : ''}
            </p>
          </FlexItem>
          <FlexItem>
            <Flex gap={2} direction="column" justify="center">
              {onToggleEnabled && (
                <ToggleControl
                  label={
                    prompt.enabled
                      ? t('admin.prompt_list_item.enabled')
                      : t('admin.prompt_list_item.disabled')
                  }
                  checked={!!prompt.enabled}
                  onChange={() => onToggleEnabled(prompt.id, !prompt.enabled)}
                />
              )}
              <Flex gap={2}>
                <Button variant="secondary" onClick={() => onEdit(prompt)}>
                  {t('admin.prompt_list_item.edit')}
                </Button>
                {onCopy && (
                  <Button variant="secondary" onClick={() => onCopy(prompt.id)}>
                    {t('admin.prompt_list_item.copy')}
                  </Button>
                )}
                {!prompt.isDefault && (
                  <Button
                    variant="tertiary"
                    isDestructive
                    onClick={() => onDelete(prompt.id)}
                  >
                    {t('admin.prompt_list_item.delete')}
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

export default PromptListItem;
