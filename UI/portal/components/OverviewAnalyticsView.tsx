import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  Play,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { authorizedFetch } from '../services/apiClient';
import { RootState, selectRequirement, setActiveNav } from '../store/rfpStore';

export function OverviewAnalyticsView() {
  const dispatch = useDispatch();
  const {
    activeProjectTitle,
    buyerOrganization,
    submissionDeadline,
    vaultDocuments,
    requirements,
    gaps,
    tenant,
  } = useSelector((state: RootState) => state.rfp);

  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [demoVideoUrl, setDemoVideoUrl] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (demoVideoUrl) URL.revokeObjectURL(demoVideoUrl);
    };
  }, [demoVideoUrl]);

  const handleOpenDemo = async () => {
    setDemoModalOpen(true);
    if (demoVideoUrl) return;
    setDemoLoading(true);
    setDemoError(null);
    try {
      const res = await authorizedFetch('/api/demo-video');
      if (!res.ok) throw new Error('Unable to load demo video.');
      const blob = await res.blob();
      setDemoVideoUrl(URL.createObjectURL(blob));
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : 'Unable to load demo video.');
    } finally {
      setDemoLoading(false);
    }
  };

  const compliantCount = requirements.filter((r) => r.status === 'Compliant').length;
  const complianceRate =
    requirements.length === 0 ? 0 : Math.round((compliantCount / requirements.length) * 100);
  const openGapsCount = gaps.filter((g) => !g.resolved).length;
  const expiringSoonCount = vaultDocuments.filter(
    (d) => d.daysUntilExpiry !== undefined && d.daysUntilExpiry <= 30
  ).length;
  const approvedVaultCount = vaultDocuments.filter(
    (d) => d.lifecycleState === 'Approved'
  ).length;

  return (
    <div className="space-y-8">
      {/* Project Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
            <span>Active Bid Workspace</span>
            <span aria-hidden="true">·</span>
            <span>{buyerOrganization}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Due {submissionDeadline}</span>
          </div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight text-balance">
            {activeProjectTitle}
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Zero-hallucination RAG drafting grounded strictly against {approvedVaultCount} approved
            enterprise vault assets. Tenant isolation active for {tenant.name}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => dispatch(setActiveNav('drafting'))}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <span>Open Drafting Workspace</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => dispatch(setActiveNav('matrix'))}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            Inspect Matrix
          </button>
          <button
            type="button"
            onClick={handleOpenDemo}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <Play className="w-4 h-4 text-slate-900" />
            <span>Watch Demo Video</span>
          </button>
        </div>
      </div>

      {demoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-4xl bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  TenderForge Product Demo Walkthrough
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 font-mono">
                  Document/TenderForge_Demo_Walkthrough.mp4 · 1920x1080 H.264
                </p>
              </div>
              <div className="flex items-center gap-2">
                {demoVideoUrl && (
                  <a
                    href={demoVideoUrl}
                    download="TenderForge_Demo_Walkthrough.mp4"
                    className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download MP4</span>
                  </a>
                )}
                <button
                  type="button"
                  aria-label="Close demo video"
                  onClick={() => setDemoModalOpen(false)}
                  className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-4 bg-slate-950">
              {demoLoading && (
                <div className="py-20 text-center text-sm text-slate-300">
                  Loading demo video from Document folder...
                </div>
              )}
              {demoError && (
                <div className="py-12 text-center text-sm text-rose-300">{demoError}</div>
              )}
              {demoVideoUrl && (
                <video
                  controls
                  autoPlay
                  src={demoVideoUrl}
                  className="w-full rounded-lg aspect-video bg-black"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Compliance Readiness</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-semibold text-slate-900 font-mono tabular-nums">
              {complianceRate}%
            </span>
            <span className="text-xs font-medium text-emerald-700 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {compliantCount}/{requirements.length} verified
              </span>
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">Go/No-Go threshold target: 85%</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Open Compliance Gaps</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-semibold text-slate-900 font-mono tabular-nums">
              {openGapsCount}
            </span>
            <span className="text-xs font-medium text-amber-700 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Action required</span>
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">Flagged from missing or low-confidence matches</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">RAG Content Reusability</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-semibold text-slate-900 font-mono tabular-nums">
              78.4%
            </span>
            <span className="text-xs font-medium text-blue-700 flex items-center gap-1">
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>42 hrs saved</span>
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">Drafted clauses accepted with minimal edits</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Vault Expiry Alerts (≤30d)</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-semibold text-slate-900 font-mono tabular-nums">
              {expiringSoonCount}
            </span>
            <span className="text-xs font-medium text-rose-700 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>Renewal window</span>
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">60 / 30 / 7-day automated notifications</p>
        </div>
      </div>

      {/* Bid Pipeline & Reusability Analytics + Active Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Active Requirements & Sign-Off Gates
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Select any row to open grounded citation drafting and audit history
              </p>
            </div>
            <button
              type="button"
              onClick={() => dispatch(setActiveNav('gaps-workflow'))}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              Manage SME Queue
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Ref</th>
                  <th className="py-3 px-4">Requirement</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4 text-right">Match</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {requirements.map((req) => (
                  <tr
                    key={req.id}
                    onClick={() => {
                      dispatch(selectRequirement(req.id));
                      dispatch(setActiveNav('drafting'));
                    }}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono tabular-nums text-xs font-medium text-slate-700">
                      {req.referenceCode}
                    </td>
                    <td className="py-3 px-4 text-slate-900 max-w-xs truncate">
                      {req.requirementText}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs font-medium">
                      <span
                        className={
                          req.status === 'Compliant'
                            ? 'text-emerald-700'
                            : req.status === 'Partially Compliant'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }
                      >
                        {req.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {req.approvalStage}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs font-semibold text-slate-900">
                      {req.matchScore}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Bid Pipeline & Win/Loss Analytics
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Quarter-to-date efficiency, reusability, and sector win-rate performance
            </p>
          </div>

          <div className="space-y-4">
            {[
              {
                label: 'IT Services & Cloud Migration',
                winRate: 68,
                avgHoursSaved: '54 hrs / RFP',
                dealSize: '$4.2M avg',
              },
              {
                label: 'Logistics & Cold Chain',
                winRate: 54,
                avgHoursSaved: '38 hrs / RFP',
                dealSize: '$2.8M avg',
              },
              {
                label: 'Public Sector & Gov Tenders',
                winRate: 47,
                avgHoursSaved: '61 hrs / RFP',
                dealSize: '$6.5M avg',
              },
            ].map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800">{row.label}</span>
                  <span className="font-mono tabular-nums text-slate-600">
                    {row.winRate}% win · {row.avgHoursSaved} · {row.dealSize}
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-900 rounded-full"
                    style={{ width: `${row.winRate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-200 grid grid-cols-2 gap-4 text-xs">
            <div>
              <div className="text-slate-500">Avg Turnaround / Item</div>
              <div className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-900">
                1.8 hours
              </div>
            </div>
            <div>
              <div className="text-slate-500">SME Response Latency</div>
              <div className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-900">
                4.2 hours
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
