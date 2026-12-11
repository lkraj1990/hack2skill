using RfpEngine.Domain.Common;
using RfpEngine.Domain.Enum;

namespace RfpEngine.Domain.Entities;

public sealed class VaultDocument : BaseEntity, ITenantScoped
{
    public Guid TenantId { get; set; }
    public string FileName { get; set; } = string.Empty;
    public string EncryptedBlobUri { get; set; } = string.Empty;
    public DocumentCategory Category { get; set; }
    public VaultLifecycleState LifecycleState { get; set; } = VaultLifecycleState.Draft;
    public List<string> TargetSectors { get; set; } = [];
    public ClientSizeTier ClientSizeTier { get; set; } = ClientSizeTier.Enterprise;
    public decimal DealValueMinUsd { get; set; }
    public decimal DealValueMaxUsd { get; set; }
    public List<string> DomainTags { get; set; } = [];
    public DateTimeOffset? ExpiresAtUtc { get; set; }
    public string ExtractedPlainText { get; set; } = string.Empty;
    public ICollection<VaultDocumentChunk> Chunks { get; set; } = new List<VaultDocumentChunk>();

    public int? DaysUntilExpiry(DateTimeOffset now) =>
        ExpiresAtUtc.HasValue ? (int)Math.Ceiling((ExpiresAtUtc.Value - now).TotalDays) : null;
}
