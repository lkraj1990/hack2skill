using RfpEngine.Domain.Common;
using RfpEngine.Domain.Enum;

namespace RfpEngine.Domain.Entities;

public sealed class AuditLogEntry : BaseEntity, ITenantScoped
{
    public Guid TenantId { get; set; }
    public Guid WorkflowTaskId { get; set; }
    public string ActorName { get; set; } = string.Empty;
    public UserRole ActorRole { get; set; }
    public string ActionSummary { get; set; } = string.Empty;
    public string VersionTag { get; set; } = "1.0";
}
