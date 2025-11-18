import { Modal } from '@wordpress/components';

interface AIFlowModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children?: React.ReactNode;
  size?: 'small' | 'medium' | 'large' | 'full';
  showFooter?: boolean;
}

export const AIFlowModal = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'large',
}: AIFlowModalProps) => {
  if (!isOpen) {
    return null;
  }

  // サイズに応じたクラス名を決定
  const getSizeClass = () => {
    switch (size) {
      case 'small':
        return 'agentic-ai-cms-modal--small';
      case 'medium':
        return 'agentic-ai-cms-modal--medium';
      case 'large':
        return 'agentic-ai-cms-modal--large';
      case 'full':
        return 'agentic-ai-cms-modal--full';
      default:
        return 'agentic-ai-cms-modal--large';
    }
  };

  return (
    <Modal
      title={title}
      onRequestClose={onClose}
      className={`agentic-ai-cms-modal ${getSizeClass()}`}
      shouldCloseOnClickOutside={false}
      shouldCloseOnEsc={true}
    >
      <div className="agentic-ai-cms-modal-content">{children}</div>
    </Modal>
  );
};

export default AIFlowModal;
