import { AlertCircle, FileDiff, Loader2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { authorizedFetch } from '../services/apiClient';
import {
  AppDispatch,
  appendParsedRequirements,
  applyAddendumDiffInSql,
  RootState,
  selectRequirement,
  setActiveNav,
} from '../store/rfpStore';
import type { ComplianceStatus } from '../types/rfp';

export function ComplianceMatrixView() {
  const dispatch = useDispatch<AppDispatch>();
  const { requirements, addendumDiffs, vaultDocuments } = useSelector(
    (state: RootState) => state.rfp
  );

  const [statusFilter, setStatusFilter] = useState<'ALL' | ComplianceStatus>('ALL');
  const [rawTenderText, setRawTenderText] = useState(
    '5.1 Vendor must provide SOC 2 Type II attestation covering availability and confidentiality.\n5.2 Vendor must maintain 24/7 incident response SLA with 15-minute P1 acknowledgment.'
  );
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const filtered = requirements.filter((r) =>
    statusFilter === 'ALL' ? true : r.status === statusFilter
  );

  const handleParseTender = async () => {
    if (!rawTenderText.trim()) return;
    setIsParsing(true);
    setParseError(null);
    try {
      const approvedDocs = vaultDocuments
        .filter((d) => d.lifecycleState === 'Approved')
        .map((d) => ({ fileName: d.fileName, category: d.category, excerpt: d.excerpt }));

      const res = await authorizedFetch('/api/rfp/parse', {
        method: 'POST',
        body: JSON.stringify({ rawTenderText, approvedDocs }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to parse tender requirements.');
      }
      if (Array.isArray(data.items) && data.items.length > 0) {
        dispatch(appendParsedRequirements(data.items));
      }
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'RFP parser encountered an error.');
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Tender Ingestion Parser */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              RFP / Tender Parser & Automated Compliance Matrix
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Extract structured requirements into Technical Specifications, Mandatory Qualifications,
              Commercial Terms, and SLA Requirements.
            </p>
          </div>
          <button
            type="button"
            disabled={isParsing}
            onClick={handleParseTender}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 self-start sm:self-auto"
          >
            {isParsing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{isParsing ? 'Parsing Tender...' : 'Parse & Extract Rows'}</span>
          </button>
        </div>

        <textarea
          rows={3}
          value={rawTenderText}
          onChange={(e) => setRawTenderText(e.target.value)}
          placeholder="Paste raw RFP clauses, spreadsheet rows, or OCR text to extract and score against Approved Vault assets..."
          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg font-sans focus:outline-none focus:ring-2 focus:ring-slate-900"
        />

        {parseError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{parseError}</span>
          </div>
        )}
      </div>

      {/* Compliance Matrix Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">Compliance Matrix Extractor</h2>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                'ALL',
                'Compliant',
                'Partially Compliant',
                'Non-Compliant',
                'Needs Verification',
              ] as const
            ).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status === 'ALL' ? 'All Rows' : status}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Ref</th>
                <th className="py-3 px-4">Section</th>
                <th className="py-3 px-4">Tender Requirement</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Score</th>
                <th className="py-3 px-4">Matched Source</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filtered.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3.5 px-4 font-mono tabular-nums text-xs font-semibold text-slate-800">
                    {row.referenceCode}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {row.section}
                  </td>
                  <td className="py-3.5 px-4 text-slate-900 max-w-md">
                    <div>{row.requirementText}</div>
                    {row.flaggedForAddendumReReview && (
                      <div className="text-xs font-medium text-amber-700 mt-1">
                        Flagged for Addendum Re-Review
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                    <span
                      className={
                        row.status === 'Compliant'
                          ? 'text-emerald-700'
                          : row.status === 'Partially Compliant'
                          ? 'text-amber-700'
                          : 'text-rose-700'
                      }
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-semibold text-slate-900">
                    {row.matchScore}%
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono text-slate-600 whitespace-nowrap">
                    {row.matchedSource}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        dispatch(selectRequirement(row.id));
                        dispatch(setActiveNav('drafting'));
                      }}
                      className="text-xs font-medium text-blue-700 hover:text-blue-800"
                    >
                      Draft Response
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Addendum & Corrigendum Side-by-Side Visual Diff Checker */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <FileDiff className="w-4 h-4 text-slate-700" />
              <span>Addendum & Corrigendum Visual Diff Engine</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare modified buyer clauses side-by-side and flag affected answers for mandatory
              SME re-review.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {addendumDiffs.map((diff) => (
            <div
              key={diff.id}
              className="border border-slate-200 rounded-lg overflow-hidden"
            >
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="font-medium text-slate-800">
                  {diff.addendumTitle} · Ref {diff.referenceCode} · Change: {diff.changeType}
                </div>
                <button
                  type="button"
                  disabled={diff.applied}
                  onClick={() => dispatch(applyAddendumDiffInSql(diff.id))}
                  className="px-3 py-1 font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:bg-emerald-700 disabled:opacity-90 transition-colors"
                >
                  {diff.applied ? 'Synced & Flagged in Matrix' : 'Sync & Flag Affected Row'}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 text-sm">
                <div className="p-4 bg-rose-50/40">
                  <div className="text-xs font-medium text-rose-800 mb-1">
                    Previous Tender Clause
                  </div>
                  <p className="text-slate-700">{diff.previousText}</p>
                </div>
                <div className="p-4 bg-emerald-50/40">
                  <div className="text-xs font-medium text-emerald-800 mb-1">
                    Updated Corrigendum Clause
                  </div>
                  <p className="text-slate-900">{diff.updatedText}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
