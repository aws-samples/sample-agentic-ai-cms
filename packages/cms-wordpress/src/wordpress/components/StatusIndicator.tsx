import { Button, Spinner } from '@wordpress/components';
import { useState, useEffect } from '@wordpress/element';
import { useTranslation } from 'react-i18next';
import {
  PiArrowClockwise,
  PiCircle,
  PiCheckCircle,
  PiXCircle,
  PiClock,
} from 'react-icons/pi';

interface StatusIndicatorProps {
  status: 'pending' | 'processing' | 'completed' | 'error';
  loading?: boolean;
  autoRefresh?: boolean;
  lastRefresh?: Date | null;
  onRefresh?: () => void;
  onToggleAutoRefresh?: () => void;
  className?: string;
}

const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  status,
  loading = false,
  autoRefresh = false,
  lastRefresh = null,
  onRefresh,
  onToggleAutoRefresh,
  className = '',
}) => {
  const { t } = useTranslation();
  const [timeAgo, setTimeAgo] = useState<string>('');

  const getStatusIcon = (
    currentStatus: 'pending' | 'processing' | 'completed' | 'error'
  ) => {
    switch (currentStatus) {
      case 'completed':
        return <PiCheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <PiXCircle className="w-4 h-4 text-red-500" />;
      case 'processing':
        return <PiClock className="w-4 h-4 text-blue-500 animate-pulse" />;
      case 'pending':
        return <PiCircle className="w-4 h-4 text-gray-400" />;
      default:
        return <PiCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusText = (
    currentStatus: 'pending' | 'processing' | 'completed' | 'error'
  ) => {
    switch (currentStatus) {
      case 'completed':
        return t('common.status_indicator.completed');
      case 'error':
        return t('common.status_indicator.error');
      case 'processing':
        return t('common.status_indicator.processing');
      case 'pending':
        return t('common.status_indicator.pending');
      default:
        return t('common.status_indicator.unknown');
    }
  };

  const getStatusColor = (
    currentStatus: 'pending' | 'processing' | 'completed' | 'error'
  ) => {
    switch (currentStatus) {
      case 'completed':
        return 'text-green-600';
      case 'error':
        return 'text-red-600';
      case 'processing':
        return 'text-blue-600';
      case 'pending':
        return 'text-gray-600';
      default:
        return 'text-gray-600';
    }
  };

  // 最終更新時刻の表示を更新
  useEffect(() => {
    if (!lastRefresh) {
      return;
    }

    const updateTimeAgo = () => {
      const now = new Date();
      const diff = now.getTime() - lastRefresh.getTime();
      const seconds = Math.floor(diff / 1000);
      const minutes = Math.floor(seconds / 60);
      const hours = Math.floor(minutes / 60);

      if (hours > 0) {
        setTimeAgo(`${hours}時間前`);
      } else if (minutes > 0) {
        setTimeAgo(`${minutes}分前`);
      } else {
        setTimeAgo(`${seconds}秒前`);
      }
    };

    updateTimeAgo();
    const interval = setInterval(updateTimeAgo, 1000);

    return () => clearInterval(interval);
  }, [lastRefresh]);

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* ステータスアイコンとテキスト */}
      <div className="flex items-center gap-1">
        {getStatusIcon(status)}
        <span className={`text-sm font-medium ${getStatusColor(status)}`}>
          {getStatusText(status)}
        </span>
      </div>

      {/* 最終更新時刻 */}
      {lastRefresh && <span className="text-xs text-gray-500">{timeAgo}</span>}

      {/* リロードボタン */}
      {onRefresh && (
        <Button
          variant="tertiary"
          size="small"
          onClick={onRefresh}
          disabled={loading}
          className="p-1"
          title={t('common.status_indicator.manual_update')}
        >
          {loading ? (
            <Spinner className="w-4 h-4" />
          ) : (
            <PiArrowClockwise className="w-4 h-4" />
          )}
        </Button>
      )}

      {/* 自動更新トグル */}
      {onToggleAutoRefresh && (
        <Button
          variant={autoRefresh ? 'primary' : 'secondary'}
          size="small"
          onClick={onToggleAutoRefresh}
          className="text-xs px-2 py-1"
        >
          {autoRefresh
            ? t('common.status_indicator.auto_updating')
            : t('common.status_indicator.auto_update')}
        </Button>
      )}
    </div>
  );
};

export default StatusIndicator;
