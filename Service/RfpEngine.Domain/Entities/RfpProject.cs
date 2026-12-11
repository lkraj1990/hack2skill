using RfpEngine.Domain.Common;
using RfpEngine.Domain.Enum;

namespace RfpEngine.Domain.Entities;

public sealed class RfpProject : BaseEntity, ITenantScoped
{
    public Guid TenantId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string BuyerOrganization { get; set; } = string.Empty;
    public string Sector { get; set; } = string.Empty;
    public decimal EstimatedDealValueUsd { get; set; }
    public DateTimeOffset SubmissionDeadlineUtc { get; set; }
    public ApprovalGateStage CurrentGateStage { get; set; } = ApprovalGateStage.SmeDraftCompletion;
    public int CurrentVersion { get; set; } = 1;
    public ICollection<ComplianceRequirement> Requirements { get; set; } = new List<ComplianceRequirement>();
    public ICollection<ComplianceGap> Gaps { get; set; } = new List<ComplianceGap>();
    public ICollection<RfpAddendumDiff> AddendumDiffs { get; set; } = new List<RfpAddendumDiff>();
}
