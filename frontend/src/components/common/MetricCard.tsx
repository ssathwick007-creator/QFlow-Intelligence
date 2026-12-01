import React from 'react';
import { LucideIcon, Info } from 'lucide-react';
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
      accent: 'bg-slate-300 dark:bg-slate-600',
      iconBg: 'bg-slate-100 text-slate-600 dark:bg-[#162338] dark:text-slate-300',
      valueColor: 'text-slate-900 dark:text-slate-100'
    },
    good: {
      accent: 'bg-teal-500',
      iconBg: 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300',
      valueColor: 'text-teal-700 dark:text-teal-300'
    },
    warning: {
      accent: 'bg-amber-500',
      iconBg: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
      valueColor: 'text-amber-700 dark:text-amber-300'
    },
    danger: {
      accent: 'bg-rose-500',
      iconBg: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
      valueColor: 'text-rose-700 dark:text-rose-300'
    },
    info: {
      accent: 'bg-blue-500',
      iconBg: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300',
      valueColor: 'text-blue-700 dark:text-blue-300'
    }
  };

  const currentStyle = statusStyles[status];

  if (tier === 'secondary') {
    return (
      <div
        className="panel-card px-4 py-3.5 flex items-center justify-between gap-3 group relative"
        title={description}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="truncate">{label}</span>
            {formulaSymbol && (
              <MathSymbol
                symbol={formulaSymbol}
                className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-[#162338] px-1.5 py-0.5 rounded"
              />
            )}
          </div>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className={`text-lg font-semibold tracking-tight num-tabular ${currentStyle.valueColor}`}>
              {value}
            </span>
            {unit && <span className="text-xs text-slate-500 dark:text-slate-400">{unit}</span>}
          </div>
          {subValue && (
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">{subValue}</div>
          )}
        </div>

        <div className={`p-2 rounded-lg flex-shrink-0 ${currentStyle.iconBg}`}>
          <Icon className="w-4 h-4" aria-hidden="true" />
        </div>
      </div>
    );
  }

  return (
    <div className="panel-card p-5 flex flex-col justify-between relative overflow-hidden group">
      <div className={`absolute top-0 left-0 right-0 h-0.5 ${currentStyle.accent} opacity-75`} />
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
            {label}
          </span>
          {formulaSymbol && (
            <MathSymbol
              symbol={formulaSymbol}
              className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#162338] text-blue-600 dark:text-blue-300 font-medium flex-shrink-0"
            />
          )}
        </div>
        <div className={`p-2 rounded-lg flex-shrink-0 ${currentStyle.iconBg}`}>
          <Icon className="w-4 h-4" aria-hidden="true" />
        </div>
      </div>

      <div>
        <div className="flex items-baseline gap-1.5">
          <span className={`text-2xl sm:text-[26px] font-bold tracking-tight num-tabular ${currentStyle.valueColor}`}>
            {value}
          </span>
          {unit && <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{unit}</span>}
        </div>
        {subValue && (
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 num-tabular">
            {subValue}
          </div>
        )}
      </div>

      {description && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{description}</span>
        </div>
      )}
    </div>
  );
};
