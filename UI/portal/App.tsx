import {
  Archive,
  BarChart3,
  CheckSquare,
  Code2,
  DownloadCloud,
  FileSearch,
  LogOut,
  Menu,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CodebaseExplorerView } from './components/CodebaseExplorerView';
import { ComplianceMatrixView } from './components/ComplianceMatrixView';
import { ExportAndAdminView } from './components/ExportAndAdminView';
import { GapsAndWorkflowView } from './components/GapsAndWorkflowView';
import { KnowledgeVaultView } from './components/KnowledgeVaultView';
import { OverviewAnalyticsView } from './components/OverviewAnalyticsView';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RagDraftingView } from './components/RagDraftingView';
import { authorizedFetch } from './services/apiClient';
import { clearSession } from './store/authSlice';
import {
  ActiveNavSection,
  AppDispatch,
  fetchWorkspaceFromSql,
  RootState,
  setActiveNav,
  setActiveRole,
} from './store/rfpStore';
import type { UserRole } from './types/rfp';

const NAV_ITEMS: Array<{
  id: ActiveNavSection;
  label: string;
  icon: typeof BarChart3;
}> = [
  { id: 'overview', label: 'Overview & Analytics', icon: BarChart3 },
  { id: 'vault', label: 'Knowledge Vault', icon: Archive },
  { id: 'matrix', label: 'Compliance & Diff', icon: FileSearch },
  { id: 'drafting', label: 'Grounded RAG Draft', icon: Sparkles },
  { id: 'gaps-workflow', label: 'Gaps & SME Workflow', icon: CheckSquare },
  { id: 'export-admin', label: 'Export & Tenant Admin', icon: DownloadCloud },
  { id: 'codebase', label: 'Service / UI / Mobile', icon: Code2 },
];

export default function App() {
  const dispatch = useDispatch<AppDispatch>();
  const { activeNav, activeRole, tenant, loadingFromSql, sqlError } = useSelector(
    (state: RootState) => state.rfp
  );
  const { accessToken, user, refreshToken } = useSelector((state: RootState) => state.auth);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (accessToken) {
      dispatch(fetchWorkspaceFromSql());
    }
  }, [accessToken, dispatch]);

  const currentNavLabel =
    NAV_ITEMS.find((n) => n.id === activeNav)?.label ?? 'Overview & Analytics';

  const handleSelectNav = (id: ActiveNavSection) => {
    dispatch(setActiveNav(id));
    setMobileMenuOpen(false);
  };

  const handleSignOut = async () => {
    if (refreshToken) {
      await authorizedFetch('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      }).catch(() => undefined);
    }
    dispatch(clearSession());
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50 text-slate-900 flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200">
          <div className="h-16 px-5 border-b border-slate-200 flex items-center">
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              TenderForge
            </span>
          </div>

          <nav className="flex-1 p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
            <div className="font-medium text-slate-800 truncate">
              {user?.fullName ?? tenant.name}
            </div>
            <div className="truncate">{user?.email ?? tenant.name}</div>
            <div>{tenant.tier} Tier · AES-256 / TLS 1.3</div>
          </div>
        </aside>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative w-72 max-w-full bg-white h-full border-r border-slate-200 flex flex-col">
              <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
                <span className="font-display text-lg font-bold text-slate-900">TenderForge</span>
                <button
                  type="button"
                  aria-label="Close navigation"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 text-slate-600 hover:text-slate-900"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeNav === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectNav(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Content Shell */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="text-sm text-slate-500 flex items-center gap-2 truncate">
                <span className="hidden sm:inline">{tenant.name}</span>
                <span className="hidden sm:inline" aria-hidden="true">
                  /
                </span>
                <span className="font-medium text-slate-900 truncate">{currentNavLabel}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <select
                aria-label="Switch active persona role"
                value={activeRole}
                onChange={(e) => dispatch(setActiveRole(e.target.value as UserRole))}
                className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800 whitespace-nowrap"
              >
                <option value="Proposal Manager">Proposal Manager</option>
                <option value="Subject Matter Expert (SME)">Subject Matter Expert (SME)</option>
                <option value="Compliance / Legal Reviewer">Compliance / Legal Reviewer</option>
                <option value="Executive Approver">Executive Approver</option>
                <option value="Super Admin">Super Admin</option>
              </select>

              <button
                type="button"
                onClick={handleSignOut}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-8 max-w-[1320px] w-full mx-auto">
            {sqlError && (
              <div className="mb-4 p-3 rounded-lg border border-rose-200 bg-rose-50 text-xs text-rose-800">
                {sqlError}
              </div>
            )}
            {loadingFromSql ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-600">
                Loading workspace data from SQL database...
              </div>
            ) : (
              <>
                {activeNav === 'overview' && <OverviewAnalyticsView />}
                {activeNav === 'vault' && <KnowledgeVaultView />}
                {activeNav === 'matrix' && <ComplianceMatrixView />}
                {activeNav === 'drafting' && <RagDraftingView />}
                {activeNav === 'gaps-workflow' && <GapsAndWorkflowView />}
                {activeNav === 'export-admin' && <ExportAndAdminView />}
                {activeNav === 'codebase' && <CodebaseExplorerView />}
              </>
            )}
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
