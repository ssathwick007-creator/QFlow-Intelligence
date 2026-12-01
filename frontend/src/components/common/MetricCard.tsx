import React from 'react';
import { LucideIcon } from 'lucide-react';
import { MathSymbol } from './MathSymbol';

interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  subValue?: string;
  icon: LucideIcon;
  status?: 'normal' | 'good' | 'warning' | 'danger' | 'info';
  formulaSymbol?: string;
  description?: string;
  tier?: 'primary' | 'secondary';
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  unit,
  subValue,
  icon: Icon,
  status = 'normal',
  formulaSymbol,
  description,
  tier = 'primary'
}) => {
  const statusStyles = {
    normal: {
      dot: 'bg-slate-400',
      iconColor: 'text-slate-500 dark:text-slate-400',
      iconBg: 'bg-slate-100/80 dark:bg-white/[0.05]',
      valueColor: 'text-slate-900 dark:text-slate-50'
    },
    good: {
      dot: 'bg-teal-500',
      iconColor: 'text-teal-600 dark:text-teal-400',
      iconBg: 'bg-teal-500/10',
      valueColor: 'text-teal-700 dark:text-teal-300'
    },
    warning: {
      dot: 'bg-amber-500',
      iconColor: 'text-amber-600 dark:text-amber-400',
      iconBg: 'bg-amber-500/10',
      valueColor: 'text-amber-700 dark:text-amber-300'
    },
    danger: {
      dot: 'bg-rose-500',
      iconColor: 'text-rose-600 dark:text-rose-400',
      iconBg: 'bg-rose-500/10',
      valueColor: 'text-rose-700 dark:text-rose-300'
    },
    info: {
      dot: 'bg-blue-500',
      iconColor: 'text-blue-600 dark:text-blue-400',
      iconBg: 'bg-blue-500/10',
      valueColor: 'text-slate-900 dark:text-slate-50'
    }
  };

  const currentStyle = statusStyles[status];

  if (tier === 'secondary') {
    return (
      <div className="px-5 py-3.5 flex items-center justify-between gap-3 min-w-0" title={description}>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span className="truncate">{label}</span>
            {formulaSymbol && (
              <MathSymbol
                symbol={formulaSymbol}
                className="text-[10px] text-slate-400 dark:text-slate-500 font-medium"
              />
            )}
          </div>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-[17px] font-semibold tracking-tight num-tabular text-slate-900 dark:text-slate-100">
              {value}
            </span>
            {unit && <span className="text-[11px] text-slate-500 dark:text-slate-400">{unit}</span>}
          </div>
          {subValue && (
            <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 truncate num-tabular">
              {subValue}
            </div>
          )}
        </div>

        <div className={`w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 ${currentStyle.iconBg} ${currentStyle.iconColor}`}>
          <Icon className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
        </div>
      </div>
    );
  }

  return (
    <div className="panel-card panel-interactive p-5 flex flex-col h-full">
      <div className="flex items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${currentStyle.dot}`} aria-hidden="true" />
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
            {label}
          </span>
          {formulaSymbol && (
            <MathSymbol
              symbol={formulaSymbol}
              className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100/90 dark:bg-white/[0.06] text-slate-500 dark:text-slate-400 font-medium flex-shrink-0"
            />
          )}
        </div>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${currentStyle.iconBg} ${currentStyle.iconColor}`}>
          <Icon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        </div>
      </div>

      <div className="mb-3">
        <div className="flex items-baseline gap-1.5">
          <span className={`text-[28px] leading-none font-semibold tracking-tight num-tabular ${currentStyle.valueColor}`}>
            {value}
          </span>
          {unit && <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{unit}</span>}
        </div>
        {subValue && (
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 num-tabular">
            {subValue}
          </div>
        )}
      </div>

      {description && (
        <div className="mt-auto pt-3 border-t border-slate-100 dark:border-white/[0.06] text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {description}
        </div>
      )}
    </div>
  );
};
