import React, { useState } from 'react';
import { MathStep } from '../../types/queue';
import { ChevronDown, ChevronUp, Copy, Check, Code, Eye } from 'lucide-react';
import { MathSymbol } from './MathSymbol';

interface MathBlockProps {
  steps: MathStep[];
}

function formatReadableMath(latex: string): string {
  if (!latex) return '';
  return latex
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1) / ($2)')
    .replace(/\\lambda/g, 'λ')
    .replace(/\\mu/g, 'μ')
    .replace(/\\rho/g, 'ρ')
    .replace(/\\gamma/g, 'γ')
    .replace(/\\Delta_\{([^}]+)\}/g, 'Δ_$1')
    .replace(/\\Delta/g, 'Δ')
    .replace(/\\cdot/g, ' · ')
    .replace(/\\times/g, ' × ')
    .replace(/\\equiv/g, ' ≡ ')
    .replace(/\\quad/g, '   ')
    .replace(/\\sum_\{([^}]+)\}\^\{([^}]+)\}/g, '∑($1 to $2)')
    .replace(/\\sum/g, '∑')
    .replace(/\\left\[/g, '[')
    .replace(/\\right\]/g, ']')
    .replace(/\\left\(/g, '(')
    .replace(/\\right\)/g, ')')
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/\\/g, '')
    .trim();
}

export const MathBlock: React.FC<MathBlockProps> = ({ steps }) => {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [showRawLatex, setShowRawLatex] = useState<Record<number, boolean>>({});

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const toggleRawMode = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setShowRawLatex((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  return (
    <div className="space-y-2.5">
      {steps.map((step, idx) => {
        const isExpanded = expandedIndex === idx;
        const isRaw = showRawLatex[idx] ?? false;

        return (
          <div
            key={idx}
            className="border border-slate-200/80 dark:border-slate-800 rounded-lg bg-white dark:bg-[#111C2E] overflow-hidden transition-colors"
          >
            <button
              type="button"
              onClick={() => setExpandedIndex(isExpanded ? null : idx)}
              aria-expanded={isExpanded}
              className="w-full px-4 py-3 bg-[#F8FAFC] dark:bg-[#162338]/70 flex items-center justify-between gap-3 text-left hover:bg-slate-100/80 dark:hover:bg-[#162338] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-6 h-6 rounded-md bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 font-mono text-xs flex items-center justify-center font-semibold flex-shrink-0">
                  {idx + 1}
                </span>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2 truncate">
                  <span className="truncate">{step.name}</span>
                  <MathSymbol
                    symbol={step.symbol}
                    className="text-blue-600 dark:text-blue-300 text-[11px] px-1.5 py-0.5 rounded bg-blue-50/70 dark:bg-blue-950/60 flex-shrink-0"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2.5 flex-shrink-0">
                <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 px-2.5 py-0.5 rounded-md num-tabular">
                  {step.result_formatted}
                </span>
                {isExpanded ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </div>
            </button>

            {isExpanded && (
              <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex justify-end">
                  <button
                    onClick={(e) => toggleRawMode(idx, e)}
                    className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono rounded-md bg-[#F1F5F9] dark:bg-[#162338] text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors"
                  >
                    {isRaw ? (
                      <>
                        <Eye className="w-3 h-3 text-blue-500" />
                        <span>Readable View</span>
                      </>
                    ) : (
                      <>
                        <Code className="w-3 h-3 text-slate-400" />
                        <span>LaTeX Source</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="panel-well p-3.5">
                    <div className="text-[10px] uppercase font-mono tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                      Analytical Formula
                    </div>
                    <div className="font-mono text-xs text-blue-700 dark:text-blue-300 font-semibold py-0.5 overflow-x-auto leading-relaxed">
                      {isRaw ? step.formula_latex : formatReadableMath(step.formula_latex)}
                    </div>
                  </div>

                  <div className="panel-well p-3.5 relative group">
                    <div className="text-[10px] uppercase font-mono tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                      Numerical Substitution
                    </div>
                    <div className="font-mono text-xs text-slate-800 dark:text-slate-200 py-0.5 pr-8 overflow-x-auto leading-relaxed font-medium num-tabular">
                      {isRaw ? step.substitution_latex : formatReadableMath(step.substitution_latex)}
                    </div>
                    <button
                      onClick={() => handleCopy(step.substitution_latex, idx)}
                      className="absolute top-2.5 right-2.5 p-1.5 rounded-md bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                      title="Copy formula"
                    >
                      {copiedIndex === idx ? (
                        <Check className="w-3.5 h-3.5 text-teal-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-300 bg-blue-50/50 dark:bg-blue-950/20 p-3 rounded-lg border border-blue-100/80 dark:border-blue-900/40 leading-relaxed">
                  <span className="text-slate-900 dark:text-slate-100 font-semibold">Interpretation: </span>
                  {step.explanation}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
