import React, { useState, useEffect } from 'react';
import {
  QueueParameters,
  QueueMetrics,
  OptimizerResult,
  OptimizerConstraints,
  AuditReportData
} from '../types/queue';
import { api } from '../services/api';
import { MathSymbol } from '../components/common/MathSymbol';
import { FileText, Printer, AlertTriangle, CheckCircle2, Calendar, FileSpreadsheet } from 'lucide-react';

interface ReportsProps {
  scenarioTitle: string;
  params: QueueParameters;
  metrics: QueueMetrics;
  optimizerResult: OptimizerResult | null;
  optimizerConstraints: OptimizerConstraints;
}

export const Reports: React.FC<ReportsProps> = ({
  scenarioTitle,
  params,
  metrics,
  optimizerConstraints
}) => {
  const [report, setReport] = useState<AuditReportData | null>(null);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [fallbackDateLabel] = useState<string>(() => new Date().toLocaleDateString());

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const rep = await api.generateReport(scenarioTitle, params, optimizerConstraints);
        setReport(rep);
      } catch (err) {
        console.error(err);
      }
    };
    fetchReport();
  }, [scenarioTitle, params, optimizerConstraints]);

  const handleDownloadCsv = async () => {
    setIsDownloading(true);
    setExportError(null);
    try {
      await api.downloadCsv(params, optimizerConstraints);
    } catch (err) {
      setExportError((err as Error).message || 'CSV download failed. Ensure backend service is active.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="panel-card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Operations Intelligence Audit &amp; Technical Report
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Executive decision summary aligned with current SLA targets ({optimizerConstraints.target_max_wait_time_minutes}m wait cap)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleDownloadCsv}
            disabled={isDownloading}
            className="py-2 px-3.5 rounded-lg bg-[#F1F5F9] hover:bg-slate-200/80 dark:bg-[#162338] dark:hover:bg-[#1D2E49] text-slate-800 dark:text-slate-200 font-medium text-xs flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>{isDownloading ? 'Exporting...' : 'Export CSV Matrix'}</span>
          </button>

          <button
            onClick={() => window.print()}
            className="py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs flex items-center gap-2 transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {exportError && (
        <div className="panel-card p-3.5 border-rose-300 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-300 print:hidden">
          {exportError}
        </div>
      )}

      {/* Printable Report Canvas */}
      <div className="panel-card p-6 sm:p-8 space-y-6 print:border-none print:p-0 print:bg-white print:text-black">
        <div className="border-b border-slate-200/80 dark:border-slate-800 pb-5 print:border-gray-300">
          <div className="flex flex-wrap justify-between items-start gap-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-blue-600 dark:text-blue-400 font-semibold block">
                QFlow Operations Intelligence Briefing
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
                {scenarioTitle} — Capacity &amp; Queue Performance Audit
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Analytical Basis: M/M/c First-Come-First-Served (FCFS) Steady-State Queueing Model
              </p>
            </div>

            <div className="text-left sm:text-right text-xs font-mono text-slate-500 dark:text-slate-400 num-tabular">
              <div>Report ID: {report?.report_id ?? 'QFLOW-AUDIT'}</div>
              <div className="flex items-center gap-1.5 sm:justify-end mt-1 font-medium text-slate-700 dark:text-slate-300">
                <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>{report ? new Date(report.timestamp).toLocaleDateString() : fallbackDateLabel}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Executive Summary */}
        <div className="space-y-2">
          <h3 className="text-xs font-mono uppercase font-semibold text-slate-600 dark:text-slate-300 tracking-wider">
            1. Executive Summary
          </h3>
          <div className="panel-well p-4 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            {report?.executive_summary ??
              `Operational evaluation under demand lambda = ${params.lambda_rate}/hr and counter speed mu = ${params.mu_rate}/hr.`}
          </div>
        </div>

        {/* Parameters Table */}
        <div className="space-y-2">
          <h3 className="text-xs font-mono uppercase font-semibold text-slate-600 dark:text-slate-300 tracking-wider">
            2. System Parameters &amp; Steady-State Results
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono num-tabular border border-slate-200/80 dark:border-slate-800 rounded-lg overflow-hidden">
              <thead className="bg-[#F1F5F9] dark:bg-[#162338] text-slate-700 dark:text-slate-300">
                <tr>
                  <th className="py-2.5 px-3 font-sans">Metric</th>
                  <th className="py-2.5 px-3">Symbol</th>
                  <th className="py-2.5 px-3">Value</th>
                  <th className="py-2.5 px-3 font-sans">Operational Unit / Law</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                <tr>
                  <td className="py-2.5 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">Arrival Rate</td>
                  <td className="py-2.5 px-3 text-blue-600 dark:text-blue-400"><MathSymbol symbol="\lambda" /></td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{metrics.lambda_rate}</td>
                  <td className="py-2.5 px-3 font-sans text-slate-500">customers / hour</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">Service Rate per Counter</td>
                  <td className="py-2.5 px-3 text-blue-600 dark:text-blue-400"><MathSymbol symbol="\mu" /></td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{metrics.mu_rate}</td>
                  <td className="py-2.5 px-3 font-sans text-slate-500">customers / hour / counter</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">Active Counters</td>
                  <td className="py-2.5 px-3 text-blue-600 dark:text-blue-400">c</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{metrics.c_servers}</td>
                  <td className="py-2.5 px-3 font-sans text-slate-500">parallel FCFS channels</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">Traffic Intensity</td>
                  <td className="py-2.5 px-3 text-blue-600 dark:text-blue-400"><MathSymbol symbol="\rho" /></td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                    {metrics.traffic_intensity_percent.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3 font-sans text-slate-500">utilization (requires &rho; &lt; 1)</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">Avg Waiting Time</td>
                  <td className="py-2.5 px-3 text-blue-600 dark:text-blue-400"><MathSymbol symbol="W_q" /></td>
                  <td className="py-2.5 px-3 font-semibold text-teal-700 dark:text-teal-300">
                    {metrics.wq_minutes !== null ? `${metrics.wq_minutes.toFixed(2)} min` : 'Unstable'}
                  </td>
                  <td className="py-2.5 px-3 font-sans text-slate-500">Little&rsquo;s Law: <MathSymbol symbol="W_q = L_q / \lambda" /></td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">Average Queue Length</td>
                  <td className="py-2.5 px-3 text-blue-600 dark:text-blue-400"><MathSymbol symbol="L_q" /></td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                    {metrics.lq !== null ? metrics.lq.toFixed(2) : '∞'}
                  </td>
                  <td className="py-2.5 px-3 font-sans text-slate-500">customers waiting in line</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">Delay Probability</td>
                  <td className="py-2.5 px-3 text-blue-600 dark:text-blue-400"><MathSymbol symbol="P(W > 0)" /></td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                    {metrics.erlang_c !== null ? `${(metrics.erlang_c * 100).toFixed(1)}%` : '100%'}
                  </td>
                  <td className="py-2.5 px-3 font-sans text-slate-500">Erlang C probability</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Risks & Action Items */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-lg bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/40 space-y-2">
            <h4 className="text-xs font-mono uppercase font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              Identified Operational Risks
            </h4>
            <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 list-disc list-inside">
              {(report?.operational_risks && report.operational_risks.length > 0
                ? report.operational_risks
                : ['No immediate structural overload risks detected within current demand window.']
              ).map((risk, idx) => (
                <li key={idx}>{risk}</li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-lg bg-teal-50/50 dark:bg-teal-950/20 border border-teal-200/70 dark:border-teal-800/40 space-y-2">
            <h4 className="text-xs font-mono uppercase font-semibold text-teal-800 dark:text-teal-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              Prescriptive Action Items
            </h4>
            <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 list-disc list-inside">
              {(report?.action_items ?? []).map((act, idx) => (
                <li key={idx}>{act}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-5 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap justify-between items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
          <div>Platform: QFlow Intelligence v1.0</div>
          <div>Capstone: Probability &amp; Linear Algebra</div>
        </div>
      </div>
    </div>
  );
};
