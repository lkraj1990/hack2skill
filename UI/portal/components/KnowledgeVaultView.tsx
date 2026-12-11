import { AlertTriangle, CheckCircle2, Plus, Search } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  AppDispatch,
  ingestVaultDocToSql,
  RootState,
  updateVaultLifecycleInSql,
} from '../store/rfpStore';
import type {
  ClientSizeTier,
  DocumentCategory,
  VaultLifecycleState,
} from '../types/rfp';

export function KnowledgeVaultView() {
  const dispatch = useDispatch<AppDispatch>();
  const documents = useSelector((state: RootState) => state.rfp.vaultDocuments);

  const [lifecycleFilter, setLifecycleFilter] = useState<'ALL' | VaultLifecycleState>('ALL');
  const [expiryWindow, setExpiryWindow] = useState<'ALL' | 7 | 30 | 60>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showIngestForm, setShowIngestForm] = useState(false);

  const [fileName, setFileName] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('Certificate');
  const [clientSizeTier, setClientSizeTier] = useState<ClientSizeTier>('Enterprise');
  const [sector, setSector] = useState('IT Services');
  const [domainTags, setDomainTags] = useState('Cloud Migration, ISO 27001');
  const [expiresAt, setExpiresAt] = useState('2027-01-05');
  const [excerpt, setExcerpt] = useState('');

  const filtered = documents.filter((doc) => {
    if (lifecycleFilter !== 'ALL' && doc.lifecycleState !== lifecycleFilter) return false;
    if (expiryWindow !== 'ALL') {
      if (doc.daysUntilExpiry === undefined || doc.daysUntilExpiry > expiryWindow) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const haystack = `${doc.fileName} ${doc.category} ${doc.domainTags.join(' ')} ${doc.excerpt}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const handleIngest = (e: FormEvent) => {
    e.preventDefault();
    if (!fileName.trim() || !excerpt.trim()) return;
    const expiryDate = expiresAt ? new Date(expiresAt) : undefined;
    const daysLeft = expiryDate
      ? Math.max(1, Math.ceil((expiryDate.getTime() - new Date('2026-12-10').getTime()) / 86400000))
      : undefined;

    dispatch(
      ingestVaultDocToSql({
        id: `v-${Date.now()}`,
        fileName: fileName.trim(),
        category,
        lifecycleState: 'Approved',
        targetSectors: [sector],
        clientSizeTier,
        dealValueRange: '$1M - $25M',
        domainTags: domainTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        expiresAt: expiresAt || undefined,
        daysUntilExpiry: daysLeft,
        pageNumber: 1,
        paragraphNumber: 1,
        excerpt: excerpt.trim(),
      })
    );
    setFileName('');
    setExcerpt('');
    setShowIngestForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Company Knowledge Vault & Certificate Repository
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            RAG retrieval indexes only Approved assets. Draft and Deprecated documents are strictly
            excluded from AI generation.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowIngestForm((prev) => !prev)}
          className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{showIngestForm ? 'Close Ingestion Form' : 'Ingest Vault Asset'}</span>
        </button>
      </div>

      {showIngestForm && (
        <form
          onSubmit={handleIngest}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900">
            Ingest & Semantically Tag Repository Document
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                File Name (.pdf, .docx, .xlsx)
              </label>
              <input
                type="text"
                required
                placeholder="e.g. ISO_9001_Quality_2026.pdf"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Document Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Proposal">Proposal</option>
                <option value="Certificate">Certificate</option>
                <option value="CV">CV</option>
                <option value="Case Study">Case Study</option>
                <option value="Financial">Financial</option>
                <option value="Legal SLA">Legal SLA</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Client Size Tier
              </label>
              <select
                value={clientSizeTier}
                onChange={(e) => setClientSizeTier(e.target.value as ClientSizeTier)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="SMB">SMB</option>
                <option value="Mid-Market">Mid-Market</option>
                <option value="Enterprise">Enterprise</option>
                <option value="Government / Public Tender">Government / Public Tender</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Target Sector</label>
              <select
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="IT Services">IT Services</option>
                <option value="Construction">Construction</option>
                <option value="Logistics">Logistics</option>
                <option value="Public Sector">Public Sector</option>
                <option value="Financial Services">Financial Services</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Domain Tags (comma-separated)
              </label>
              <input
                type="text"
                value={domainTags}
                onChange={(e) => setDomainTags(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Expiry Date (for 60/30/7d alerts)
              </label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Extracted Grounded Text Fragment (Indexed into Vector + BM25 Store)
            </label>
            <textarea
              required
              rows={3}
              placeholder="Paste verified statutory or technical text to ground future AI drafting..."
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowIngestForm(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
            >
              Encrypt & Index Asset
            </button>
          </div>
        </form>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['ALL', 'Approved', 'Draft', 'Deprecated'] as const).map((state) => (
              <button
                key={state}
                type="button"
                onClick={() => setLifecycleFilter(state)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  lifecycleFilter === state
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {state === 'ALL' ? 'All Lifecycle' : state}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['ALL', 60, 30, 7] as const).map((days) => (
              <button
                key={String(days)}
                type="button"
                onClick={() => setExpiryWindow(days)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  expiryWindow === days
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {days === 'ALL' ? 'All Expiry' : `Expiring ≤ ${days}d`}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search files, domain tags, text..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>
      </div>

      {/* Vault Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Asset & Taxonomy</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Lifecycle & RAG Scope</th>
                <th className="py-3 px-4">Expiry Window</th>
                <th className="py-3 px-4 text-right">Governance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filtered.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-slate-900">{doc.fileName}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {doc.targetSectors.join(', ')} · {doc.clientSizeTier} · {doc.dealValueRange}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Tags: {doc.domainTags.join(' / ')}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                    {doc.category}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    {doc.lifecycleState === 'Approved' ? (
                      <div className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approved (RAG Active)</span>
                      </div>
                    ) : (
                      <div className="text-xs font-medium text-slate-600">
                        {doc.lifecycleState} (Excluded from RAG)
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap text-xs font-mono tabular-nums">
                    {doc.daysUntilExpiry !== undefined ? (
                      <span
                        className={
                          doc.daysUntilExpiry <= 7
                            ? 'text-rose-700 font-semibold inline-flex items-center gap-1'
                            : doc.daysUntilExpiry <= 30
                            ? 'text-amber-700 font-semibold inline-flex items-center gap-1'
                            : 'text-slate-600'
                        }
                      >
                        {doc.daysUntilExpiry <= 30 && <AlertTriangle className="w-3.5 h-3.5" />}
                        <span>
                          {doc.daysUntilExpiry}d ({doc.expiresAt})
                        </span>
                      </span>
                    ) : (
                      <span className="text-slate-400">Perpetual</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <select
                      aria-label={`Change lifecycle state for ${doc.fileName}`}
                      value={doc.lifecycleState}
                      onChange={(e) =>
                        dispatch(
                          updateVaultLifecycleInSql({
                            id: doc.id,
                            lifecycleState: e.target.value as VaultLifecycleState,
                          })
                        )
                      }
                      className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-md bg-white text-slate-800"
                    >
                      <option value="Approved">Approved</option>
                      <option value="Draft">Draft</option>
                      <option value="Deprecated">Deprecated</option>
                    </select>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                    No Knowledge Vault assets match the active lifecycle or expiry filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
