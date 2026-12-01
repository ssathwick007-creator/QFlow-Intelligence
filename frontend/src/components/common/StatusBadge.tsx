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
      label: 'Stable',
      icon: CheckCircle2,
      bg: 'bg-teal-50/90 dark:bg-teal-950/60',
      border: 'border-teal-200/80 dark:border-teal-800/60',
      text: 'text-teal-700 dark:text-teal-300 font-medium',
      indicator: 'bg-teal-500'
    },
    HIGH_LOAD: {
      label: 'High Load',
      icon: AlertTriangle,
      bg: 'bg-amber-50/90 dark:bg-amber-950/60',
      border: 'border-amber-200/80 dark:border-amber-800/60',
      text: 'text-amber-700 dark:text-amber-300 font-medium',
      indicator: 'bg-amber-500'
    },
    CRITICAL_CONGESTION: {
      label: 'Critical Congestion',
      icon: Flame,
      bg: 'bg-orange-50/90 dark:bg-orange-950/60',
      border: 'border-orange-200/80 dark:border-orange-800/60',
      text: 'text-orange-700 dark:text-orange-300 font-medium',
      indicator: 'bg-orange-500'
    },
    UNSTABLE: {
      label: 'Unstable Overload',
      icon: AlertOctagon,
      bg: 'bg-rose-50/90 dark:bg-rose-950/70',
      border: 'border-rose-200/90 dark:border-rose-800/60',
      text: 'text-rose-700 dark:text-rose-300 font-semibold',
      indicator: 'bg-rose-500 animate-pulse'
    }
  };

  const conf = configs[status] || configs.STABLE;
  const Icon = conf.icon;

  const sizeClasses = {
    sm: 'text-xs px-2.5 py-0.5 gap-1.5',
    md: 'text-xs px-3 py-1 gap-2',
    lg: 'text-xs px-3.5 py-1.5 gap-2 font-semibold'
  };

  return (
    <div
      className={`inline-flex items-center rounded-full border ${conf.bg} ${conf.border} ${conf.text} ${sizeClasses[size]}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${conf.indicator}`} aria-hidden="true" />
      <Icon className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
      <span>{conf.label}</span>
    </div>
  );
};
