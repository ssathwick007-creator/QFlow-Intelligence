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
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-5 h-5"
    aria-hidden="true"
  >
    <rect x="3" y="4" width="6" height="20" rx="2" fill="currentColor" fillOpacity="0.35" />
    <rect x="12" y="4" width="13" height="5" rx="2" fill="currentColor" />
    <rect x="12" y="11.5" width="9.5" height="5" rx="2" fill="#22D3EE" />
    <rect x="12" y="19" width="13" height="5" rx="2" fill="currentColor" fillOpacity="0.75" />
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

  const navItems = [
    { id: 'overview' as NavSection, label: 'Overview', icon: LayoutDashboard, badge: 'KPIs' },
    { id: 'simulation' as NavSection, label: 'Live Simulation', icon: PlaySquare, badge: 'DES' },
    { id: 'analytics' as NavSection, label: 'Queue Analytics', icon: Sigma, badge: 'M/M/c' },
    { id: 'optimizer' as NavSection, label: 'Resource Optimizer', icon: SlidersHorizontal, badge: 'Opt' },
    { id: 'scenarios' as NavSection, label: 'Scenario Lab', icon: GitCompare, badge: 'A/B' },
    { id: 'math' as NavSection, label: 'Mathematical Model', icon: BookOpen, badge: 'Theory' },
    { id: 'reports' as NavSection, label: 'Reports & Export', icon: FileText, badge: 'Audit' }
  ];

  const renderNavButtons = (onItemClick?: () => void, collapsed = false) => (
    <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto overscroll-contain" aria-label="Main navigation">
      {navItems.map((item) => {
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
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors relative group ${
              isActive
                ? 'bg-[#17253B] text-white font-semibold'
                : 'text-slate-400 hover:text-slate-100 hover:bg-[#131F33]'
            }`}
            title={collapsed ? item.label : undefined}
          >
            {isActive && (
              <span
                className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-blue-500"
                aria-hidden="true"
              />
            )}
            <div className="flex items-center gap-3 min-w-0">
              <Icon
                className={`w-4 h-4 flex-shrink-0 transition-colors ${
                  isActive ? 'text-cyan-400' : 'text-slate-400 group-hover:text-slate-200'
                }`}
                aria-hidden="true"
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </div>
            {!collapsed && (
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-medium ${
                  isActive
                    ? 'bg-blue-500/20 text-blue-300'
                    : 'bg-slate-800/70 text-slate-400'
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative w-72 max-w-[82vw] h-full bg-[#0B1220] border-r border-slate-800/80 flex flex-col z-10 shadow-2xl">
            <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800/70">
              <div className="flex items-center gap-2.5 text-white">
                <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                  <QFlowLogoMark />
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-sm tracking-tight leading-none">QFlow Intelligence</span>
                  <span className="text-[10px] text-slate-400 font-mono mt-0.5">Queue Optimization</span>
                </div>
              </div>
              <button
                onClick={onCloseMobile}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#162338]"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-3.5 py-2.5 mx-3 mt-3 rounded-lg bg-[#111C2E] border border-slate-800/80">
              <div className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Active Scenario</div>
              <div className="text-xs font-medium text-slate-100 truncate mt-0.5">{currentScenarioName}</div>
            </div>

            {renderNavButtons(onCloseMobile, false)}

            <div className="p-3.5 border-t border-slate-800/70 text-xs text-slate-400 flex items-center gap-2.5">
              <span className={`w-2 h-2 rounded-full ${isBackendConnected ? 'bg-teal-400' : 'bg-amber-400'}`} />
              <span>{isBackendConnected ? 'FastAPI Engine Online' : 'Local Solver Fallback'}</span>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Persistent Sidebar */}
      <aside
        className={`hidden lg:flex h-screen sticky top-0 bg-[#0B1220] border-r border-slate-800/75 flex-col transition-all duration-200 z-30 select-none ${
          isCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center px-4 border-b border-slate-800/70 justify-between">
          <div className="flex items-center gap-2.5 overflow-hidden text-white">
            <div className="w-9 h-9 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center flex-shrink-0 text-blue-400">
              <QFlowLogoMark />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-semibold tracking-tight text-white text-[15px] leading-tight truncate">
                  QFlow Intelligence
                </span>
                <span className="text-[10px] text-slate-400 font-mono tracking-wider uppercase">
                  Operations Analytics
                </span>
              </div>
            )}
          </div>
          <button
            onClick={onToggleCollapse}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-[#162338] transition-colors flex-shrink-0"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Active Scenario Well */}
        {!isCollapsed && (
          <div className="px-3.5 py-2.5 mx-3 mt-3 rounded-lg bg-[#111C2E] border border-slate-800/80">
            <div className="text-[10px] uppercase font-mono tracking-wider text-slate-400 flex items-center justify-between">
              <span>Active Scenario</span>
              <span className="w-1.5 h-1.5 rounded-full bg-teal-400" aria-hidden="true" />
            </div>
            <div className="text-xs font-medium text-slate-100 truncate mt-0.5" title={currentScenarioName}>
              {currentScenarioName}
            </div>
          </div>
        )}

        {/* Navigation Links */}
        {renderNavButtons(undefined, isCollapsed)}

        {/* Engine Status Footer */}
        <div className="p-3.5 border-t border-slate-800/70">
          <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg bg-[#111C2E]/80 border border-slate-800/70">
            <span
              className={`w-2 h-2 rounded-full flex-shrink-0 ${
                isBackendConnected ? 'bg-teal-400' : 'bg-amber-400'
              }`}
              aria-hidden="true"
            />
            {!isCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-medium text-slate-200 truncate">
                  {isBackendConnected ? 'Engine Online' : 'Fallback Mode'}
                </span>
                <span className="text-[10px] font-mono text-slate-400 truncate">
                  {isBackendConnected ? 'FastAPI + SciPy' : 'Client M/M/c Engine'}
                </span>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
