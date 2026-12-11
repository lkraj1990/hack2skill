import { Check, CheckCircle2, Download, Send } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  addAuditComment,
  advanceApprovalGate,
  AppDispatch,
  assignSmeToRequirement,
  RootState,
  selectRequirement,
  syncRequirementToSql,
  toggleGapInSql,
} from '../store/rfpStore';

export function GapsAndWorkflowView() {
  const dispatch = useDispatch<AppDispatch>();
  const { gaps, requirements, selectedRequirementId, activeRole } = useSelector(
    (state: RootState) => state.rfp
  );

  const selected =
    requirements.find((r) => r.id === selectedRequirementId) ?? requirements[0];

  const [commentText, setCommentText] = useState('');

  const handleDownloadGapCsv = () => {
    const header = 'Mandatory Requirement,Identified Vault Match,Expiry / Status,Action Required,Resolved\n';
    const rows = gaps
      .map(
        (g) =>
          `"${g.mandatoryRequirement.replace(/"/g, '""')}","${g.identifiedVaultMatch}","${g.expiryOrStatus}","${g.actionRequired}",${g.resolved ? 'Yes' : 'No'}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Missing_Evidence_Checklist.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCommentSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selected || !commentText.trim()) return;
    const message = commentText.trim();
    const newEntry = {
      id: `aud-${Date.now()}`,
      actor: activeRole === 'Proposal Manager' ? 'Alex Rivera' : activeRole,
      role: activeRole,
      message,
      version: `1.${selected.auditTrail.length}`,
      timestampUtc: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
    };
    dispatch(addAuditComment({ id: selected.id, message }));
    dispatch(
      syncRequirementToSql({
        id: selected.id,
        auditTrail: [...selected.auditTrail, newEntry],
      })
    );
    setCommentText('');
  };

  const handleAdvanceGate = () => {
    if (!selected) return;
    const order = [
      'SME Draft Completion',
      'Compliance / Legal Sign-off',
      'Executive Approval Gate',
      'Ready for Export',
    ] as const;
    const idx = order.indexOf(selected.approvalStage);
    if (idx < 0 || idx >= order.length - 1) return;
    const nextStage = order[idx + 1];
    const gateEntry = {
      id: `aud-${Date.now()}`,
      actor: activeRole,
      role: activeRole,
      message: `Approved gate transition to "${nextStage}".`,
      version: `1.${selected.auditTrail.length}`,
      timestampUtc: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
    };
    dispatch(advanceApprovalGate(selected.id));
    dispatch(
      syncRequirementToSql({
        id: selected.id,
        approvalStage: nextStage,
        flaggedForAddendumReReview: false,
        auditTrail: [...selected.auditTrail, gateEntry],
      })
    );
  };

  return (
    <div className="space-y-8">
      {/* Module 4: Central Compliance Gap Register */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              Compliance Gap Register & Missing Evidence Checklist
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Missing, expired, or low-confidence credentials flagged during tender requirement
              extraction.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadGapCsv}
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 self-start sm:self-auto"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Missing Evidence Checklist (CSV)</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Mandatory Requirement</th>
                <th className="py-3 px-4">Identified Vault Match</th>
                <th className="py-3 px-4">Expiry / Status</th>
                <th className="py-3 px-4">Action Required</th>
                <th className="py-3 px-4 text-right">Resolution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {gaps.map((gap) => (
                <tr key={gap.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4 font-medium text-slate-900">
                    {gap.mandatoryRequirement}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                    {gap.identifiedVaultMatch}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium">
                    <span className={gap.resolved ? 'text-emerald-700' : 'text-rose-700'}>
                      {gap.resolved ? 'Resolved' : gap.expiryOrStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">{gap.actionRequired}</td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => dispatch(toggleGapInSql(gap.id))}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                        gap.resolved
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {gap.resolved ? 'Verified' : 'Mark Resolved'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Module 5: SME Task Allocation, Audit Trail & Multi-Stage Sign-Off Gates */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden self-start">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">SME Task Allocation</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Due dates, escalation alerts, and multi-stage gate ownership
            </p>
          </div>
          <div className="divide-y divide-slate-200">
            {requirements.map((req) => (
              <div
                key={req.id}
                onClick={() => dispatch(selectRequirement(req.id))}
                className={`p-4 cursor-pointer transition-colors ${
                  req.id === selected?.id ? 'bg-slate-100' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-slate-800">
                    Section {req.referenceCode}
                  </span>
                  <span
                    className={`font-mono tabular-nums ${
                      req.escalationTriggered ? 'text-rose-700 font-semibold' : 'text-slate-500'
                    }`}
                  >
                    Due {req.dueDate}
                    {req.escalationTriggered ? ' · Escalated' : ''}
                  </span>
                </div>
                <div className="mt-1 text-sm font-medium text-slate-900 line-clamp-1">
                  {req.requirementText}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                  <span>SME: {req.assignedSme}</span>
                  <span>{req.approvalStage}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {selected && (
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="text-xs font-medium text-slate-500">
                  Question Workflow · Section {selected.referenceCode}
                </div>
                <h2 className="text-base font-semibold text-slate-900 mt-0.5">
                  {selected.requirementText}
                </h2>
              </div>
              <button
                type="button"
                disabled={selected.approvalStage === 'Ready for Export'}
                onClick={handleAdvanceGate}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 self-start sm:self-auto"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {selected.approvalStage === 'Ready for Export'
                    ? 'All Gates Signed Off'
                    : 'Approve & Advance Gate'}
                </span>
              </button>
            </div>

            {/* 3-Stage Sign-Off Progress */}
            <div className="grid grid-cols-3 gap-3 text-xs">
              {(
                [
                  'SME Draft Completion',
                  'Compliance / Legal Sign-off',
                  'Executive Approval Gate',
                ] as const
              ).map((stage, idx) => {
                const order = [
                  'SME Draft Completion',
                  'Compliance / Legal Sign-off',
                  'Executive Approval Gate',
                  'Ready for Export',
                ];
                const currentIdx = order.indexOf(selected.approvalStage);
                const passed = currentIdx > idx;
                const active = currentIdx === idx;
                return (
                  <div
                    key={stage}
                    className={`p-3 rounded-lg border ${
                      passed
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : active
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    <div className="font-mono tabular-nums flex items-center justify-between">
                      <span>Gate 0{idx + 1}</span>
                      {passed && <Check className="w-3.5 h-3.5" />}
                    </div>
                    <div className="mt-1 font-medium">{stage}</div>
                  </div>
                );
              })}
            </div>

            {/* Assignee & Due Date Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-medium text-slate-600 mb-1">Assigned SME</label>
                <select
                  value={selected.assignedSme}
                  onChange={(e) => {
                    const assignedSme = e.target.value;
                    dispatch(
                      assignSmeToRequirement({
                        id: selected.id,
                        assignedSme,
                        dueDate: selected.dueDate,
                      })
                    );
                    dispatch(
                      syncRequirementToSql({
                        id: selected.id,
                        assignedSme,
                        dueDate: selected.dueDate,
                      })
                    );
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Jane Doe">Jane Doe (Cloud & SLA)</option>
                  <option value="Priya Nair">Priya Nair (InfoSec & ISO)</option>
                  <option value="David Chen">David Chen (Logistics Ops)</option>
                  <option value="Elena Rostova">Elena Rostova (Legal Counsel)</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-600 mb-1">Task Due Date</label>
                <input
                  type="date"
                  value={selected.dueDate}
                  onChange={(e) => {
                    const dueDate = e.target.value;
                    dispatch(
                      assignSmeToRequirement({
                        id: selected.id,
                        assignedSme: selected.assignedSme,
                        dueDate,
                      })
                    );
                    dispatch(
                      syncRequirementToSql({
                        id: selected.id,
                        assignedSme: selected.assignedSme,
                        dueDate,
                      })
                    );
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                />
              </div>
            </div>

            {/* History & Audit Trail */}
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="text-xs font-semibold text-slate-700">
                Collaboration Thread & Immutable Audit Trail
              </div>
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {selected.auditTrail.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <div className="flex items-center justify-between text-slate-500">
                      <span className="font-semibold text-slate-800">
                        {entry.actor} · {entry.role}
                      </span>
                      <span className="font-mono tabular-nums">
                        v{entry.version} · {entry.timestampUtc}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-700">{entry.message}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleCommentSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Log review note or SLA modification justification..."
                  className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Log Note</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
