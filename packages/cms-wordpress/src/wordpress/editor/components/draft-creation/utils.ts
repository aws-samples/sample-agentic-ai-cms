import { useTranslation } from 'react-i18next';

export const getStatusClass = (status: string) => {
  switch (status) {
    case 'completed':
      return 'bg-green-100 text-green-800';
    case 'processing':
      return 'bg-blue-100 text-blue-800';
    case 'failed':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

export const useStatusText = () => {
  const { t } = useTranslation();

  return (status: string) => {
    switch (status) {
      case 'completed':
        return t('editor.utils.complete');
      case 'processing':
        return t('editor.utils.processing');
      case 'failed':
        return t('editor.utils.failure');
      case 'pending':
        return t('editor.utils.pending');
      default:
        return t('editor.utils.unknown');
    }
  };
};
