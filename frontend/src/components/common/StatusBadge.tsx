import React from 'react';
import { QueueStatus } from '../../types/queue';
import { CheckCircle2, AlertTriangle, AlertOctagon, Flame } from 'lucide-react';

interface StatusBadgeProps {
  status: QueueStatus;
  size?: 'sm' | 'md' | 'lg';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const configs = {
    STABLE: {
      label: 'Optimal Flow',
      icon: CheckCircle2,
      bg: 'bg-teal-500/10 dark:bg-teal-400/10',
      border: 'border-teal-600/20 dark:border-teal-400/20',
      text: 'text-teal-700 dark:text-teal-300'
    },
    HIGH_LOAD: {
      label: 'High Load',
      icon: AlertTriangle,
      bg: 'bg-amber-500/10 dark:bg-amber-400/10',
      border: 'border-amber-600/20 dark:border-amber-400/20',
      text: 'text-amber-700 dark:text-amber-300'
    },
    CRITICAL_CONGESTION: {
      label: 'Critical Congestion',
      icon: Flame,
      bg: 'bg-orange-500/10 dark:bg-orange-400/10',
      border: 'border-orange-600/25 dark:border-orange-400/25',
      text: 'text-orange-700 dark:text-orange-300'
    },
    UNSTABLE: {
      label: 'Unstable Overload',
      icon: AlertOctagon,
      bg: 'bg-rose-500/10 dark:bg-rose-400/15',
      border: 'border-rose-600/25 dark:border-rose-400/25',
      text: 'text-rose-700 dark:text-rose-300'
    }
  };

  const conf = configs[status] || configs.STABLE;
  const Icon = conf.icon;

  const sizeClasses = {
    sm: 'text-[11px] px-2 py-0.5 gap-1.5',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-xs px-3 py-1 gap-1.5 font-semibold'
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border font-medium ${conf.bg} ${conf.border} ${conf.text} ${sizeClasses[size]}`}
    >
      <Icon
        className={`w-3.5 h-3.5 flex-shrink-0 ${status === 'UNSTABLE' ? 'animate-pulse' : ''}`}
        strokeWidth={2}
        aria-hidden="true"
      />
      <span>{conf.label}</span>
    </span>
  );
};
