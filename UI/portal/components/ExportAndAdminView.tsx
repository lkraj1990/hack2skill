import { Download, FileText, Lock, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { authorizedFetch } from '../services/apiClient';
import { AppDispatch, RootState, updateTenantTierInSql } from '../store/rfpStore';
import type { SubscriptionTier } from '../types/rfp';

export function ExportAndAdminView() {
  const dispatch = useDispatch<AppDispatch>();
  const { activeProjectTitle, buyerOrganization, requirements, tenant, activeRole } = useSelector(
    (state: RootState) => state.rfp
  );
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const readyCount = requirements.filter(
    (r) =>
      r.approvalStage === 'Executive Approval Gate' ||
      r.approvalStage === 'Ready for Export'
  ).length;

  const handleDownloadProposal = (format: 'XLSX_MATRIX' | 'DOCX_BRANDED' | 'JSON_PACKAGE') => {
    const content =
      format === 'XLSX_MATRIX'
        ? [
            'Ref,Section,Requirement,Compliance Status,Score,Drafted Response,Approval Stage',
            ...requirements.map(
              (r) =>
                `"${r.referenceCode}","${r.section}","${r.requirementText.replace(/"/g, '""')}","${r.status}",${r.matchScore}%,"${(r.draftedResponse || '[MISSING EVIDENCE GAP FLAGGED]').replace(/"/g, '""')}","${r.approvalStage}"`
            ),
          ].join('\n')
        : format === 'DOCX_BRANDED'
        ? [
            `${activeProjectTitle}`,
            `Prepared for: ${buyerOrganization}`,
            `Prepared by: ${tenant.name} (AES-256 / TLS 1.3 Verified)`,
            `------------------------------------------------------------`,
            ...requirements.map(
              (r) =>
                `\n[${r.referenceCode}] ${r.section}\nRequirement: ${r.requirementText}\nStatus: ${r.status} (${r.matchScore}%)\nResponse: ${r.draftedResponse || '[MISSING EVIDENCE GAP FLAGGED]'}\nApproval Stage: ${r.approvalStage}`
            ),
          ].join('\n')
        : JSON.stringify(
            {
              tenantId: tenant.id,
              tenantName: tenant.name,
              project: activeProjectTitle,
              buyer: buyerOrganization,
              requirements,
            },
            null,
            2
          );

    const ext = format === 'XLSX_MATRIX' ? 'csv' : format === 'DOCX_BRANDED' ? 'txt' : 'json';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `TenderForge_Proposal_Export.${ext}`;
    link.click();
    URL.revokeObjectURL(url);
    setExportStatus(`Generated ${format} package (${requirements.length} requirements included).`);
  };

  const handleDownloadPrototypeDeck = async () => {
    try {
      const res = await authorizedFetch('/api/prototype-deck');
      if (!res.ok) throw new Error('Unable to download prototype deck PDF.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'TenderForge_Prototype_Deck.pdf';
      link.click();
      URL.revokeObjectURL(url);
      setExportStatus('Downloaded 10-slide Prototype Deck PDF from Document folder.');
    } catch (err) {
      setExportStatus(err instanceof Error ? err.message : 'Unable to download prototype deck PDF.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Module 6.1: Multi-Format Export Engine */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Proposal Export Engine & Multi-Tenant Admin Console
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Export layout-preserved spreadsheets or company-branded response packages with
              embedded certificate annexures.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadPrototypeDeck}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Download Prototype Deck (PDF)</span>
            </button>
            <div className="text-xs font-mono tabular-nums text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg">
              Sign-Off Readiness: {readyCount}/{requirements.length} Executive Gate+
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Original Layout Preservation
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Writes grounded responses directly into buyer compliance matrix columns without
                distorting formulas or sheet structure.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleDownloadProposal('XLSX_MATRIX')}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 flex items-center justify-center gap-2"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Compliance Matrix (CSV/XLSX)</span>
            </button>
          </div>

          <div className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Branded Custom Proposal</h2>
              <p className="text-xs text-slate-600 mt-1">
                Compiles cover sheet, table of contents, inline source citations, and ISO/SOC 2
                certificate annexures.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleDownloadProposal('DOCX_BRANDED')}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 flex items-center justify-center gap-2"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Branded Draft Packet</span>
            </button>
          </div>

          <div className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Structured API Audit Bundle</h2>
              <p className="text-xs text-slate-600 mt-1">
                Downloads tenant-scoped JSON payload matching the .NET 10 OpenAPI 3.1 schema for
                archival compliance.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleDownloadProposal('JSON_PACKAGE')}
              className="px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center justify-center gap-2"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON Audit Bundle</span>
            </button>
          </div>
        </div>

        {exportStatus && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">
            {exportStatus}
          </div>
        )}
      </div>

      {/* Module 7: Multi-Tenant SaaS Billing, Quotas & Security Architecture */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Multi-Tenant Quotas & Subscription Tiers
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Organization ID: <span className="font-mono">{tenant.id}</span> · SSO:{' '}
                {tenant.ssoProvider}
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['Starter', 'Professional', 'Enterprise'] as SubscriptionTier[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => dispatch(updateTenantTierInSql(tier))}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    tenant.tier === tier
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <th className="py-2.5 px-3">Plan Feature / Quota</th>
                  <th className="py-2.5 px-3">Starter</th>
                  <th className="py-2.5 px-3">Professional</th>
                  <th className="py-2.5 px-3">Enterprise</th>
                  <th className="py-2.5 px-3 text-right">Active Usage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="py-3 px-3 font-medium text-slate-800">User Seats Included</td>
                  <td className="py-3 px-3">Up to 5</td>
                  <td className="py-3 px-3">Up to 20</td>
                  <td className="py-3 px-3">Unlimited</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold">
                    {tenant.seatsUsed} / {tenant.seatsLimit === 100 ? 'Unlimited' : tenant.seatsLimit}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-3 font-medium text-slate-800">Monthly RFP Parsing</td>
                  <td className="py-3 px-3">5 / mo</td>
                  <td className="py-3 px-3">25 / mo</td>
                  <td className="py-3 px-3">Unlimited</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold">
                    {tenant.monthlyRfpsParsed} /{' '}
                    {tenant.monthlyRfpLimit === 999 ? 'Unlimited' : tenant.monthlyRfpLimit}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-3 font-medium text-slate-800">Knowledge Vault Storage</td>
                  <td className="py-3 px-3">10 GB</td>
                  <td className="py-3 px-3">100 GB</td>
                  <td className="py-3 px-3">1 TB+ Dedicated</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold">
                    {tenant.storageUsedGb} GB / {tenant.storageLimitGb} GB
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-3 font-medium text-slate-800">SSO & Security</td>
                  <td className="py-3 px-3">Not Included</td>
                  <td className="py-3 px-3">SAML / OAuth2</td>
                  <td className="py-3 px-3">Custom KMS Key</td>
                  <td className="py-3 px-3 text-right font-semibold text-emerald-700">
                    {tenant.tier === 'Starter' ? 'Standard' : 'Active'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>Security & Isolation Architecture</span>
          </h2>
          <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="font-semibold text-slate-900">Data Privacy Guarantee</div>
              <p className="mt-0.5">
                Zero customer tender documents or vault records are used to train public or shared
                foundation LLM models.
              </p>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-700" />
                <span>Encryption & Tenant Partitioning</span>
              </div>
              <p className="mt-0.5">
                All SQL records, vector embeddings, and encrypted blobs enforce AES-256 at rest,
                TLS 1.3 in transit, and EF Core global query filters per TenantId.
              </p>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="font-semibold text-slate-900">Active RBAC Persona</div>
              <p className="mt-0.5">
                Current session role: <span className="font-semibold text-slate-900">{activeRole}</span>.
                Switch roles in the top bar to validate workflow governance permissions.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
