import React, { useEffect } from 'react';
import {
  LayoutDashboard,
  PlaySquare,
  Sigma,
  SlidersHorizontal,
  GitCompare,
  BookOpen,
  FileText,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react';

export type NavSection =
  | 'overview'
  | 'simulation'
  | 'analytics'
  | 'optimizer'
  | 'scenarios'
  | 'math'
  | 'reports';

interface SidebarProps {
  currentSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isBackendConnected: boolean;
  currentScenarioName: string;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const QFlowLogoMark: React.FC = () => (
  <svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-[18px] h-[18px]" aria-hidden="true">
    <rect x="3" y="4" width="5.5" height="20" rx="1.75" fill="currentColor" fillOpacity="0.35" />
    <rect x="11.5" y="4" width="13.5" height="4.75" rx="1.5" fill="currentColor" />
    <rect x="11.5" y="11.6" width="9.5" height="4.75" rx="1.5" fill="#2DD4BF" />
    <rect x="11.5" y="19.25" width="13.5" height="4.75" rx="1.5" fill="currentColor" fillOpacity="0.72" />
  </svg>
);

export const Sidebar: React.FC<SidebarProps> = ({
  currentSection,
  onSelectSection,
  isCollapsed,
  onToggleCollapse,
  isBackendConnected,
  currentScenarioName,
  isMobileOpen = false,
  onCloseMobile
}) => {
  useEffect(() => {
    if (!isMobileOpen || !onCloseMobile) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isMobileOpen, onCloseMobile]);

  const navGroups = [
    {
      label: 'Operations',
      items: [
        { id: 'overview' as NavSection, label: 'Overview', icon: LayoutDashboard, tag: 'KPIs' },
        { id: 'simulation' as NavSection, label: 'Live Simulation', icon: PlaySquare, tag: 'DES' },
        { id: 'analytics' as NavSection, label: 'Queue Analytics', icon: Sigma, tag: 'M/M/c' }
      ]
    },
    {
      label: 'Optimization',
      items: [
        { id: 'optimizer' as NavSection, label: 'Resource Optimizer', icon: SlidersHorizontal, tag: 'Opt' },
        { id: 'scenarios' as NavSection, label: 'Scenario Lab', icon: GitCompare, tag: 'A/B' }
      ]
    },
    {
      label: 'Specification',
      items: [
        { id: 'math' as NavSection, label: 'Mathematical Model', icon: BookOpen, tag: 'Ax ≥ d' },
        { id: 'reports' as NavSection, label: 'Reports & Export', icon: FileText, tag: 'Audit' }
      ]
    }
  ];

  const renderNavGroups = (onItemClick?: () => void, collapsed = false) => (
    <nav className="flex-1 px-3 py-3 space-y-5 overflow-y-auto overscroll-contain" aria-label="Main navigation">
      {navGroups.map((group) => (
        <div key={group.label} className="space-y-1">
          {!collapsed && (
            <div className="px-2.5 pb-1 text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
              {group.label}
            </div>
          )}
          {group.items.map((item) => {
            const Icon = item.icon;
            const isActive = currentSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectSection(item.id);
                  if (onItemClick) onItemClick();
                }}
                aria-current={isActive ? 'page' : undefined}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] transition-colors relative group ${
                  isActive
                    ? 'bg-white/[0.08] text-white font-medium'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                }`}
              >
                {isActive && (
                  <span
                    className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r bg-blue-400"
                    aria-hidden="true"
                  />
                )}
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 transition-colors ${
                      isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'
                    }`}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </div>
                {!collapsed && (
                  <span
                    className={`text-[10px] font-mono transition-colors ${
                      isActive ? 'text-slate-300' : 'text-slate-500 group-hover:text-slate-400'
                    }`}
                  >
                    {item.tag}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <>
      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-sm transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative w-64 max-w-[82vw] h-full bg-[#080D18] border-r border-white/[0.07] flex flex-col z-10 shadow-2xl">
            <div className="h-14 flex items-center justify-between px-4 border-b border-white/[0.06]">
              <div className="flex items-center gap-2.5 text-white">
                <div className="w-7 h-7 rounded-md bg-blue-500/15 border border-blue-400/25 flex items-center justify-center text-blue-400">
                  <QFlowLogoMark />
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-sm tracking-tight leading-none">QFlow</span>
                  <span className="text-[10px] text-slate-500 font-mono mt-0.5">Intelligence</span>
                </div>
              </div>
              <button
                onClick={onCloseMobile}
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.06]"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-3 py-2 mx-3 mt-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Scenario</div>
              <div className="text-xs font-medium text-slate-200 truncate mt-0.5">{currentScenarioName}</div>
            </div>

            {renderNavGroups(onCloseMobile, false)}

            <div className="p-3.5 border-t border-white/[0.06] text-xs text-slate-400 flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full ${isBackendConnected ? 'bg-teal-400' : 'bg-amber-400'}`} />
              <span>{isBackendConnected ? 'Engine Online' : 'Fallback Mode'}</span>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Persistent Midnight Navy Sidebar */}
      <aside
        className={`hidden lg:flex h-screen sticky top-0 bg-[#080D18] border-r border-white/[0.06] flex-col transition-all duration-200 z-30 select-none ${
          isCollapsed ? 'w-[68px]' : 'w-60'
        }`}
      >
        <div className="h-16 flex items-center px-3.5 border-b border-white/[0.06] justify-between">
          <div className="flex items-center gap-2.5 overflow-hidden text-white">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-400/25 flex items-center justify-center flex-shrink-0 text-blue-400">
              <QFlowLogoMark />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-semibold tracking-tight text-slate-50 text-sm leading-tight truncate">
                  QFlow Intelligence
                </span>
                <span className="text-[10px] text-slate-500 font-medium tracking-wide">
                  Queue Optimization
                </span>
              </div>
            )}
          </div>
          <button
            onClick={onToggleCollapse}
            className="text-slate-500 hover:text-slate-200 p-1 rounded-md hover:bg-white/[0.06] transition-colors flex-shrink-0"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {!isCollapsed && (
          <div className="px-3 py-2 mx-3 mt-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 flex items-center justify-between">
              <span>Active Scenario</span>
              <span className="w-1.5 h-1.5 rounded-full bg-teal-400" aria-hidden="true" />
            </div>
            <div className="text-xs font-medium text-slate-200 truncate mt-0.5" title={currentScenarioName}>
              {currentScenarioName}
            </div>
          </div>
        )}

        {renderNavGroups(undefined, isCollapsed)}

        <div className="p-3 border-t border-white/[0.06]">
          <div className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg bg-white/[0.025]">
            <span
              className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                isBackendConnected ? 'bg-teal-400' : 'bg-amber-400'
              }`}
              aria-hidden="true"
            />
            {!isCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="text-[11px] font-medium text-slate-300 truncate">
                  {isBackendConnected ? 'Engine Online' : 'Local Fallback'}
                </span>
                <span className="text-[10px] font-mono text-slate-500 truncate">
                  {isBackendConnected ? 'FastAPI · SciPy' : 'Client M/M/c'}
                </span>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
