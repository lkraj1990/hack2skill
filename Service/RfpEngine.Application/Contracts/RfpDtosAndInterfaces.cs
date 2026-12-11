using RfpEngine.Domain.Enum;

namespace RfpEngine.Application.Contracts;

public interface ITenantContext
{
    Guid TenantId { get; }
    Guid CurrentUserId { get; }
    string CurrentUserName { get; }
    UserRole CurrentUserRole { get; }
}

public sealed record VaultDocumentDto(
    Guid Id,
    Guid TenantId,
    string FileName,
    DocumentCategory Category,
    VaultLifecycleState LifecycleState,
    IReadOnlyList<string> TargetSectors,
    ClientSizeTier ClientSizeTier,
    decimal DealValueMinUsd,
    decimal DealValueMaxUsd,
    IReadOnlyList<string> DomainTags,
    DateTimeOffset? ExpiresAtUtc,
    int? DaysUntilExpiry
);

public sealed record IngestVaultDocumentCommand(
    string FileName,
    DocumentCategory Category,
    VaultLifecycleState LifecycleState,
    IReadOnlyList<string> TargetSectors,
    ClientSizeTier ClientSizeTier,
    decimal DealValueMinUsd,
    decimal DealValueMaxUsd,
    IReadOnlyList<string> DomainTags,
    DateTimeOffset? ExpiresAtUtc,
    string ExtractedPlainText
);

public sealed record ComplianceRequirementDto(
    Guid Id,
    string ReferenceCode,
    TenderSectionType SectionType,
    string RequirementText,
    ComplianceStatus Status,
    int MatchScorePercent,
    string? MatchedSourceFile,
    bool FlaggedForAddendumReReview
);

public sealed record CitationFragmentDto(
    string DocumentName,
    int PageNumber,
    int ParagraphNumber,
    decimal RelevanceScore,
    string Excerpt
);

public sealed record RagDraftRequest(
    Guid RequirementId,
    ResponseTonePreset Tone,
    int? MaxCharacters = null
);

public sealed record RagDraftResponse(
    Guid RequirementId,
    string DraftedText,
    decimal ConfidenceScore,
    bool AbstainedDueToLowRelevance,
    IReadOnlyList<CitationFragmentDto> Citations
);

public sealed record ExportProposalRequest(
    Guid ProjectId,
    string ExportFormat, // "XLSX_ORIGINAL", "DOCX_ORIGINAL", "PDF_BRANDED"
    bool IncludeCertificateAnnexures
);

public sealed record ExportProposalResult(
    bool Allowed,
    string? BlockedReason,
    string? DownloadFileName,
    string? ContentHashSha256
);

public interface IVaultService
{
    Task<IReadOnlyList<VaultDocumentDto>> ListDocumentsAsync(
        VaultLifecycleState? lifecycleState,
        int? expiringWithinDays,
        CancellationToken ct);

    Task<VaultDocumentDto> IngestDocumentAsync(
        IngestVaultDocumentCommand command,
        CancellationToken ct);
}

public interface IRagDraftingService
{
    Task<RagDraftResponse> GenerateGroundedDraftAsync(
        RagDraftRequest request,
        CancellationToken ct);
}

public interface IComplianceMatrixService
{
    Task<IReadOnlyList<ComplianceRequirementDto>> GetMatrixAsync(
        Guid projectId,
        CancellationToken ct);

    Task<IReadOnlyList<ComplianceRequirementDto>> ApplyAddendumDiffAsync(
        Guid projectId,
        string addendumTitle,
        string updatedClauseText,
        string targetReferenceCode,
        CancellationToken ct);
}

public interface IExportOrchestrator
{
    Task<ExportProposalResult> ExportAsync(
        ExportProposalRequest request,
        CancellationToken ct);
}
