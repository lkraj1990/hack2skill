using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RfpEngine.Application.Contracts;
using RfpEngine.Domain.Enum;
using RfpEngine.Infrastructure.Persistence;

namespace RfpEngine.Api.Endpoints;

public static class RfpEngineEndpoints
{
    public static IEndpointRouteBuilder MapRfpEngineEndpoints(this IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("/api/v1")
            .WithTags("TenderForge RFP Engine")
            .RequireAuthorization();

        // Module 1: Knowledge Vault & Certificate Repository
        var vault = api.MapGroup("/vault").WithTags("Module 1 - Knowledge Vault");

        /// <summary>Lists tenant Knowledge Vault documents filtered by lifecycle state or expiry horizon.</summary>
        vault.MapGet("/documents", async (
            [FromQuery] VaultLifecycleState? lifecycleState,
            [FromQuery] int? expiringWithinDays,
            IVaultService service,
            CancellationToken ct) =>
            Results.Ok(await service.ListDocumentsAsync(lifecycleState, expiringWithinDays, ct)))
            .WithSummary("List tenant Knowledge Vault documents with lifecycle and 60/30/7-day expiry alerts")
            .Produces<IReadOnlyList<VaultDocumentDto>>(StatusCodes.Status200OK)
            .Produces<ApiErrorResponse>(StatusCodes.Status401Unauthorized);

        /// <summary>Updates lifecycle state (Draft, Approved, Deprecated) in SQL database.</summary>
        vault.MapPatch("/documents/{id:guid}/lifecycle", async (
            Guid id,
            [FromBody] UpdateLifecycleRequest body,
            RfpEngineDbContext db,
            CancellationToken ct) =>
        {
            var doc = await db.VaultDocuments.FirstOrDefaultAsync(d => d.Id == id, ct);
            if (doc is null) return Results.NotFound();
            doc.LifecycleState = body.LifecycleState;
            await db.SaveChangesAsync(ct);
            return Results.Ok(new { doc.Id, doc.LifecycleState });
        })
        .WithSummary("Update Knowledge Vault document lifecycle state");

        /// <summary>Ingests and semantically tags a new Knowledge Vault document into encrypted storage.</summary>
        vault.MapPost("/documents", async (
            [FromBody] IngestVaultDocumentCommand command,
            IVaultService service,
            CancellationToken ct) =>
        {
            var created = await service.IngestDocumentAsync(command, ct);
            return Results.Created($"/api/v1/vault/documents/{created.Id}", created);
        })
        .RequireAuthorization("RequireProposalManager")
        .WithSummary("Ingest and semantically tag a Knowledge Vault asset")
        .Produces<VaultDocumentDto>(StatusCodes.Status201Created)
        .Produces<ApiErrorResponse>(StatusCodes.Status403Forbidden);

        // Module 2: RFP Parser, Compliance Matrix & Addendum Diff
        var rfp = api.MapGroup("/rfp").WithTags("Module 2 - Compliance Matrix & Diff");

        /// <summary>Lists active RFP projects from SQL database for the authenticated tenant.</summary>
        rfp.MapGet("/projects", async (RfpEngineDbContext db, CancellationToken ct) =>
            Results.Ok(await db.RfpProjects
                .AsNoTracking()
                .OrderBy(p => p.SubmissionDeadlineUtc)
                .Select(p => new
                {
                    p.Id,
                    p.Title,
                    p.BuyerOrganization,
                    p.Sector,
                    p.EstimatedDealValueUsd,
                    p.SubmissionDeadlineUtc,
                    p.CurrentGateStage
                })
                .ToListAsync(ct)))
            .WithSummary("List tenant RFP projects from SQL Server");

        /// <summary>Retrieves the structured Compliance Matrix for a given RFP project.</summary>
        rfp.MapGet("/projects/{projectId:guid}/compliance-matrix", async (
            Guid projectId,
            IComplianceMatrixService service,
            CancellationToken ct) =>
            Results.Ok(await service.GetMatrixAsync(projectId, ct)))
            .WithSummary("Retrieve structured Compliance Matrix rows")
            .Produces<IReadOnlyList<ComplianceRequirementDto>>(StatusCodes.Status200OK);

        /// <summary>Applies an Addendum or Corrigendum diff and flags affected answers for re-review.</summary>
        rfp.MapPost("/projects/{projectId:guid}/addendum-diff", async (
            Guid projectId,
            [FromBody] AddendumDiffCommand command,
            IComplianceMatrixService service,
            CancellationToken ct) =>
            Results.Ok(await service.ApplyAddendumDiffAsync(
                projectId,
                command.AddendumTitle,
                command.UpdatedClauseText,
                command.TargetReferenceCode,
                ct)))
            .RequireAuthorization("RequireComplianceReviewer")
            .WithSummary("Apply Addendum/Corrigendum diff and flag impacted requirements for re-review")
            .Produces<IReadOnlyList<ComplianceRequirementDto>>(StatusCodes.Status200OK);

        // Module 3: Grounded RAG Drafting Engine
        /// <summary>Generates a zero-hallucination RAG response with inline citations or abstention gap flag.</summary>
        api.MapPost("/drafting/generate", async (
            [FromBody] RagDraftRequest request,
            IRagDraftingService service,
            CancellationToken ct) =>
            Results.Ok(await service.GenerateGroundedDraftAsync(request, ct)))
            .WithTags("Module 3 - Grounded RAG Drafting")
            .WithSummary("Generate zero-hallucination RAG response with inline citations or gap flag")
            .Produces<RagDraftResponse>(StatusCodes.Status200OK);

        // Module 6: Multi-Format Export Engine
        /// <summary>Exports layout-preserved XLSX/DOCX or branded PDF once Executive Approval Gate passes.</summary>
        api.MapPost("/export/projects/{projectId:guid}", async (
            Guid projectId,
            [FromBody] ExportProposalRequest request,
            IExportOrchestrator orchestrator,
            CancellationToken ct) =>
        {
            var result = await orchestrator.ExportAsync(request with { ProjectId = projectId }, ct);
            return result.Allowed ? Results.Ok(result) : Results.Conflict(result);
        })
        .RequireAuthorization("RequireExecutiveApprover")
        .WithTags("Module 6 - Proposal Export")
        .WithSummary("Export layout-preserved XLSX/DOCX or branded PDF once Executive Approval Gate passes")
        .Produces<ExportProposalResult>(StatusCodes.Status200OK)
        .Produces<ExportProposalResult>(StatusCodes.Status409Conflict);

        return app;
    }

    /// <summary>Command payload to apply an Addendum or Corrigendum clause change.</summary>
    public sealed record AddendumDiffCommand(
        string AddendumTitle,
        string TargetReferenceCode,
        string UpdatedClauseText
    );

    public sealed record UpdateLifecycleRequest(VaultLifecycleState LifecycleState);
}
