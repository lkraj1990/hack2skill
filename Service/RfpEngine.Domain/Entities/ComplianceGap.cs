using RfpEngine.Domain.Common;

namespace RfpEngine.Domain.Entities;

public sealed class ComplianceGap : BaseEntity, ITenantScoped
{
    public Guid TenantId { get; set; }
    public Guid RfpProjectId { get; set; }
    public string MandatoryRequirement { get; set; } = string.Empty;
    public string? IdentifiedVaultMatch { get; set; }
    public string ExpiryOrStatus { get; set; } = "Missing";
    public string ActionRequired { get; set; } = string.Empty;
    public bool IsResolved { get; set; }
}
