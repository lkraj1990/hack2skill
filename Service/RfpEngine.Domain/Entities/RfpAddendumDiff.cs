using RfpEngine.Domain.Common;

namespace RfpEngine.Domain.Entities;

public sealed class RfpAddendumDiff : BaseEntity, ITenantScoped
{
    public Guid TenantId { get; set; }
    public Guid RfpProjectId { get; set; }
    public string AddendumTitle { get; set; } = string.Empty;
    public string ChangeType { get; set; } = "Edited";
    public string ReferenceCode { get; set; } = string.Empty;
    public string PreviousClauseText { get; set; } = string.Empty;
    public string UpdatedClauseText { get; set; } = string.Empty;
}
