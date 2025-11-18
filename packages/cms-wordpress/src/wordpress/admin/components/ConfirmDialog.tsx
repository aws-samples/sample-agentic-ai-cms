import { useTranslation } from 'react-i18next';
import { Button, Modal, Flex, FlexItem } from '@wordpress/components';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isProcessing?: boolean;
  isDestructive?: boolean;
}

const ConfirmDialog = ({
  isOpen,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  isProcessing = false,
  isDestructive = false,
}: ConfirmDialogProps) => {
  const { t } = useTranslation();

  if (!isOpen) {
    return null;
  }

  return (
    <Modal
      title={title}
      onRequestClose={onCancel}
      className="agentic-ai-cms-confirm-modal"
    >
      <div className="p-4">
        <p className="mb-6">{message}</p>

        <Flex justify="flex-end" gap={2}>
          <FlexItem>
            <Button
              variant="tertiary"
              onClick={onCancel}
              disabled={isProcessing}
            >
              {cancelLabel}
            </Button>
          </FlexItem>
          <FlexItem>
            <Button
              variant="primary"
              onClick={onConfirm}
              disabled={isProcessing}
              isDestructive={isDestructive}
            >
              {isProcessing
                ? t('admin.confirm_dialog.processing')
                : confirmLabel}
            </Button>
          </FlexItem>
        </Flex>
      </div>
    </Modal>
  );
};

export default ConfirmDialog;
