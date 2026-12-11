using RfpEngine.Domain.Common;
using RfpEngine.Domain.Enum;

namespace RfpEngine.Domain.Entities;

public sealed class DraftResponse : BaseEntity, ITenantScoped
{
    public const decimal MinimumRelevanceThreshold = 0.70m;
    public const string MissingEvidenceToken = "[MISSING EVIDENCE GAP FLAGGED]";

    public Guid TenantId { get; set; }
    public Guid ComplianceRequirementId { get; set; }
    public ComplianceRequirement? Requirement { get; set; }
    public ResponseTonePreset Tone { get; set; } = ResponseTonePreset.DetailedTechnical;
    public string DraftedText { get; set; } = string.Empty;
    public decimal ConfidenceScore { get; set; }
    public bool IsAbstained { get; set; }
    public string CitationsJson { get; set; } = "[]";
    public int VersionNumber { get; set; } = 1;
}
