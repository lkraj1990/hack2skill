using RfpEngine.Domain.Common;
using RfpEngine.Domain.Enum;

namespace RfpEngine.Domain.Entities;

public sealed class ComplianceRequirement : BaseEntity, ITenantScoped
{
    public Guid TenantId { get; set; }
    public Guid RfpProjectId { get; set; }
    public RfpProject? RfpProject { get; set; }
    public string ReferenceCode { get; set; } = string.Empty;
    public TenderSectionType SectionType { get; set; }
    public string RequirementText { get; set; } = string.Empty;
    public ComplianceStatus Status { get; set; } = ComplianceStatus.NeedsVerification;
    public int MatchScorePercent { get; set; }
    public string? MatchedSourceFile { get; set; }
    public bool FlaggedForAddendumReReview { get; set; }
    public DraftResponse? DraftResponse { get; set; }
    public WorkflowTask? WorkflowTask { get; set; }
}
