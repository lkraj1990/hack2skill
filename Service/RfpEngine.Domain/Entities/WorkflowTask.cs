using RfpEngine.Domain.Common;
using RfpEngine.Domain.Enum;

namespace RfpEngine.Domain.Entities;

public sealed class WorkflowTask : BaseEntity, ITenantScoped
{
    public Guid TenantId { get; set; }
    public Guid ComplianceRequirementId { get; set; }
    public string AssignedSmeName { get; set; } = string.Empty;
    public string AssignedSmeEmail { get; set; } = string.Empty;
    public DateTimeOffset DueDateUtc { get; set; }
    public ApprovalGateStage Stage { get; set; } = ApprovalGateStage.SmeDraftCompletion;
    public bool EscalationAlertTriggered { get; set; }
    public ICollection<AuditLogEntry> AuditTrail { get; set; } = new List<AuditLogEntry>();
}
