using Microsoft.EntityFrameworkCore;
using RfpEngine.Application.Contracts;
using RfpEngine.Domain.Entities;
using RfpEngine.Domain.Enum;
using RfpEngine.Infrastructure.Persistence;

namespace RfpEngine.Infrastructure.Services;

public sealed class HybridRagAndComplianceService(
    RfpEngineDbContext db,
    ITenantContext tenant)
    : IVaultService, IRagDraftingService, IComplianceMatrixService, IExportOrchestrator
{
    public async Task<IReadOnlyList<VaultDocumentDto>> ListDocumentsAsync(
        VaultLifecycleState? lifecycleState,
        int? expiringWithinDays,
        CancellationToken ct)
    {
        var now = DateTimeOffset.UtcNow;
        var query = db.VaultDocuments.AsNoTracking();

        if (lifecycleState.HasValue)
            query = query.Where(d => d.LifecycleState == lifecycleState.Value);

        if (expiringWithinDays.HasValue)
        {
            var cutoff = now.AddDays(expiringWithinDays.Value);
            query = query.Where(d => d.ExpiresAtUtc != null && d.ExpiresAtUtc <= cutoff);
        }

        var docs = await query.OrderBy(d => d.ExpiresAtUtc ?? DateTimeOffset.MaxValue).ToListAsync(ct);

        return docs.Select(d => new VaultDocumentDto(
            d.Id,
            d.TenantId,
            d.FileName,
            d.Category,
            d.LifecycleState,
            d.TargetSectors,
            d.ClientSizeTier,
            d.DealValueMinUsd,
            d.DealValueMaxUsd,
            d.DomainTags,
            d.ExpiresAtUtc,
            d.DaysUntilExpiry(now)
        )).ToList();
    }

    public async Task<VaultDocumentDto> IngestDocumentAsync(
        IngestVaultDocumentCommand command,
        CancellationToken ct)
    {
        var doc = new VaultDocument
        {
            TenantId = tenant.TenantId,
            FileName = command.FileName,
            EncryptedBlobUri = $"aes256://vault/{tenant.TenantId}/{Guid.NewGuid():N}/{command.FileName}",
            Category = command.Category,
            LifecycleState = command.LifecycleState,
            TargetSectors = command.TargetSectors.ToList(),
            ClientSizeTier = command.ClientSizeTier,
            DealValueMinUsd = command.DealValueMinUsd,
            DealValueMaxUsd = command.DealValueMaxUsd,
            DomainTags = command.DomainTags.ToList(),
            ExpiresAtUtc = command.ExpiresAtUtc,
            ExtractedPlainText = command.ExtractedPlainText
        };

        db.VaultDocuments.Add(doc);
        await db.SaveChangesAsync(ct);

        return new VaultDocumentDto(
            doc.Id,
            doc.TenantId,
            doc.FileName,
            doc.Category,
            doc.LifecycleState,
            doc.TargetSectors,
            doc.ClientSizeTier,
            doc.DealValueMinUsd,
            doc.DealValueMaxUsd,
            doc.DomainTags,
            doc.ExpiresAtUtc,
            doc.DaysUntilExpiry(DateTimeOffset.UtcNow)
        );
    }

    public async Task<RagDraftResponse> GenerateGroundedDraftAsync(
        RagDraftRequest request,
        CancellationToken ct)
    {
        var requirement = await db.ComplianceRequirements
            .Include(r => r.DraftResponse)
            .FirstOrDefaultAsync(r => r.Id == request.RequirementId, ct)
            ?? throw new KeyNotFoundException($"Requirement {request.RequirementId} not found.");

        // Strictly exclude Draft or Deprecated vault documents from RAG retrieval
        var approvedChunks = await db.VaultDocumentChunks
            .Include(c => c.VaultDocument)
            .Where(c => c.VaultDocument != null && c.VaultDocument.LifecycleState == VaultLifecycleState.Approved)
            .ToListAsync(ct);

        var terms = requirement.RequirementText
            .Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Where(t => t.Length > 3)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var ranked = approvedChunks
            .Select(c =>
            {
                var overlap = terms.Count(t => c.Content.Contains(t, StringComparison.OrdinalIgnoreCase));
                var score = terms.Count == 0 ? 0m : Math.Min(0.98m, (decimal)overlap / Math.Max(1, Math.Min(terms.Count, 4)));
                return new { Chunk = c, Score = score };
            })
            .OrderByDescending(x => x.Score)
            .Take(3)
            .ToList();

        var topScore = ranked.FirstOrDefault()?.Score ?? 0m;
        if (topScore < DraftResponse.MinimumRelevanceThreshold)
        {
            return new RagDraftResponse(
                requirement.Id,
                DraftResponse.MissingEvidenceToken,
                topScore,
                true,
                []
            );
        }

        var citations = ranked.Select(x => new CitationFragmentDto(
            x.Chunk.VaultDocument!.FileName,
            x.Chunk.PageNumber,
            x.Chunk.ParagraphNumber,
            x.Score,
            x.Chunk.Content
        )).ToList();

        var stitched = string.Join(" ", citations.Select(c =>
            $"{c.Excerpt} [Source: {c.DocumentName}, Page {c.PageNumber}]"));

        return new RagDraftResponse(
            requirement.Id,
            stitched,
            topScore,
            false,
            citations
        );
    }

    public async Task<IReadOnlyList<ComplianceRequirementDto>> GetMatrixAsync(
        Guid projectId,
        CancellationToken ct)
    {
        return await db.ComplianceRequirements
            .AsNoTracking()
            .Where(r => r.RfpProjectId == projectId)
            .OrderBy(r => r.ReferenceCode)
            .Select(r => new ComplianceRequirementDto(
                r.Id,
                r.ReferenceCode,
                r.SectionType,
                r.RequirementText,
                r.Status,
                r.MatchScorePercent,
                r.MatchedSourceFile,
                r.FlaggedForAddendumReReview
            ))
            .ToListAsync(ct);
    }

    public async Task<IReadOnlyList<ComplianceRequirementDto>> ApplyAddendumDiffAsync(
        Guid projectId,
        string addendumTitle,
        string updatedClauseText,
        string targetReferenceCode,
        CancellationToken ct)
    {
        var req = await db.ComplianceRequirements
            .FirstOrDefaultAsync(r => r.RfpProjectId == projectId && r.ReferenceCode == targetReferenceCode, ct)
            ?? throw new KeyNotFoundException($"Reference {targetReferenceCode} not found.");

        db.AddendumDiffs.Add(new RfpAddendumDiff
        {
            TenantId = tenant.TenantId,
            RfpProjectId = projectId,
            AddendumTitle = addendumTitle,
            ChangeType = "Edited",
            ReferenceCode = targetReferenceCode,
            PreviousClauseText = req.RequirementText,
            UpdatedClauseText = updatedClauseText
        });

        req.RequirementText = updatedClauseText;
        req.FlaggedForAddendumReReview = true;
        req.Status = ComplianceStatus.NeedsVerification;
        await db.SaveChangesAsync(ct);

        return await GetMatrixAsync(projectId, ct);
    }

    public async Task<ExportProposalResult> ExportAsync(
        ExportProposalRequest request,
        CancellationToken ct)
    {
        var project = await db.RfpProjects.FirstOrDefaultAsync(p => p.Id == request.ProjectId, ct)
            ?? throw new KeyNotFoundException($"Project {request.ProjectId} not found.");

        if (project.CurrentGateStage != ApprovalGateStage.ReadyForExport &&
            project.CurrentGateStage != ApprovalGateStage.ExecutiveApprovalGate)
        {
            return new ExportProposalResult(
                false,
                $"Export blocked: project is currently at {project.CurrentGateStage}. Executive Approval Gate is required.",
                null,
                null
            );
        }

        var ext = request.ExportFormat switch
        {
            "XLSX_ORIGINAL" => "xlsx",
            "DOCX_ORIGINAL" => "docx",
            _ => "pdf"
        };

        return new ExportProposalResult(
            true,
            null,
            $"{project.Title.Replace(' ', '_')}_Response.{ext}",
            Guid.NewGuid().ToString("N")
        );
    }
}
