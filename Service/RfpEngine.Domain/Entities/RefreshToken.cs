using RfpEngine.Domain.Common;

namespace RfpEngine.Domain.Entities;

public sealed class RefreshToken : BaseEntity, ITenantScoped
{
    public Guid TenantId { get; set; }
    public Guid UserAccountId { get; set; }
    public UserAccount? UserAccount { get; set; }
    public string TokenHash { get; set; } = string.Empty;
    public DateTimeOffset ExpiresAtUtc { get; set; }
    public DateTimeOffset? RevokedAtUtc { get; set; }
    public bool IsActive => RevokedAtUtc is null && DateTimeOffset.UtcNow < ExpiresAtUtc;
}
