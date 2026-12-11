import { AlertCircle, BookOpenCheck, Loader2, ShieldAlert, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { authorizedFetch } from '../services/apiClient';
import {
  AppDispatch,
  applyRagDraftResult,
  RootState,
  selectRequirement,
  setRequirementTone,
  syncRequirementToSql,
  updateDraftTextManual,
} from '../store/rfpStore';
import type { ResponseTone } from '../types/rfp';

export function RagDraftingView() {
  const dispatch = useDispatch<AppDispatch>();
  const { requirements, selectedRequirementId, vaultDocuments } = useSelector(
    (state: RootState) => state.rfp
  );
  const selected =
    requirements.find((r) => r.id === selectedRequirementId) ?? requirements[0];

  const [isDrafting, setIsDrafting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const approvedVaultChunks = vaultDocuments
    .filter((d) => d.lifecycleState === 'Approved')
    .map((d) => ({
      fileName: d.fileName,
      pageNumber: d.pageNumber,
      paragraphNumber: d.paragraphNumber,
      category: d.category,
      excerpt: d.excerpt,
    }));

  const handleGenerateGroundedDraft = async () => {
    if (!selected) return;
    setIsDrafting(true);
    setErrorMsg(null);
    try {
      const res = await authorizedFetch('/api/rag/draft', {
        method: 'POST',
        body: JSON.stringify({
          requirementId: selected.id,
          requirementText: selected.requirementText,
          referenceCode: selected.referenceCode,
          tone: selected.tone,
          approvedChunks: approvedVaultChunks,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'RAG drafting failed.');
      }
      dispatch(
        applyRagDraftResult({
          id: selected.id,
          draftedText: data.draftedText,
          confidenceScore: data.confidenceScore,
          abstained: data.abstained,
          citations: data.citations ?? [],
        })
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach drafting API.');
    } finally {
      setIsDrafting(false);
    }
  };

  if (!selected) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Queue */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden self-start">
        <div className="px-4 py-3.5 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">Tender Requirements</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a line item to run hybrid RAG retrieval
          </p>
        </div>
        <div className="divide-y divide-slate-200">
          {requirements.map((req) => (
            <button
              key={req.id}
              type="button"
              onClick={() => dispatch(selectRequirement(req.id))}
              className={`w-full text-left px-4 py-3.5 transition-colors ${
                req.id === selected.id ? 'bg-slate-100' : 'hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono tabular-nums font-semibold text-slate-800">
                  Ref {req.referenceCode} · {req.section}
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-600">
                  {Math.round(req.confidenceScore * 100)}%
                </span>
              </div>
              <div className="mt-1 text-sm text-slate-900 line-clamp-2">
                {req.requirementText}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Right Drafting Workspace */}
      <div className="lg:col-span-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-medium text-slate-500">
                Drafting Workspace · Ref {selected.referenceCode} · {selected.section}
              </div>
              <h1 className="text-lg font-semibold text-slate-900">
                {selected.requirementText}
              </h1>
            </div>
            <button
              type="button"
              disabled={isDrafting}
              onClick={handleGenerateGroundedDraft}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2"
            >
              {isDrafting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{isDrafting ? 'Retrieving & Drafting...' : 'Generate Grounded Draft'}</span>
            </button>
          </div>

          {/* Tone & Format Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <div className="text-xs font-medium text-slate-600">Tone & Format Preset</div>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                ['Executive Summary', 'Detailed Technical', 'Structured Matrix Cell'] as ResponseTone[]
              ).map((tone) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => {
                    dispatch(setRequirementTone({ id: selected.id, tone }));
                    dispatch(syncRequirementToSql({ id: selected.id, tone }));
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    selected.tone === tone
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tone}
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Grounded Response Editor */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">
                Drafted Response (Mandatory Inline Source Attribution)
              </span>
              <span className="font-mono tabular-nums font-semibold text-slate-800">
                Confidence Score: {Math.round(selected.confidenceScore * 100)}% ·{' '}
                {selected.abstained ? (
                  <span className="text-rose-700">Threshold &lt; 70% Abstention</span>
                ) : (
                  <span className="text-emerald-700">Approved Source Grounding</span>
                )}
              </span>
            </div>

            {selected.abstained && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  Zero-Hallucination Control Active: No approved vault fragment exceeded the 0.70
                  relevance threshold. Engine abstained and injected [MISSING EVIDENCE GAP FLAGGED].
                </span>
              </div>
            )}

            <textarea
              rows={6}
              value={selected.draftedResponse}
              onChange={(e) =>
                dispatch(
                  updateDraftTextManual({
                    id: selected.id,
                    draftedResponse: e.target.value,
                  })
                )
              }
              onBlur={() =>
                dispatch(
                  syncRequirementToSql({
                    id: selected.id,
                    draftedResponse: selected.draftedResponse,
                  })
                )
              }
              placeholder="Click Generate Grounded Draft to synthesize an inline-cited response from Approved Vault assets..."
              className="w-full px-3.5 py-3 text-sm text-slate-900 border border-slate-300 rounded-lg leading-relaxed focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          {/* Inline Source Verification List */}
          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <BookOpenCheck className="w-4 h-4 text-emerald-700" />
              <span>Retrieved Grounding Citations ({selected.citations.length})</span>
            </div>
            {selected.citations.length === 0 ? (
              <p className="text-xs text-slate-500">
                No qualifying citations above the 0.70 relevance floor for this requirement.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                {selected.citations.map((cite, idx) => (
                  <div
                    key={`${cite.fileName}-${idx}`}
                    className="px-4 py-2.5 flex items-center justify-between text-xs"
                  >
                    <div className="font-mono text-slate-800">
                      {cite.fileName} · Page {cite.pageNumber}, Paragraph {cite.paragraphNumber}
                    </div>
                    <div className="font-mono tabular-nums font-semibold text-emerald-700">
                      {Math.round(cite.relevanceScore * 100)}% relevance
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
