using RfpEngine.Domain.Enum;

namespace RfpEngine.Domain.Entities;

public sealed class TenantOrganization : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public SubscriptionTier Tier { get; set; } = SubscriptionTier.Professional;
    public int MaxUserSeats { get; set; } = 20;
    public int MonthlyRfpParsingLimit { get; set; } = 25;
    public int MonthlyRfpsParsedCount { get; set; }
    public long VaultStorageQuotaBytes { get; set; } = 100L * 1024 * 1024 * 1024;
    public bool SsoEnabled { get; set; } = true;
    public string? CustomKmsKeyArn { get; set; }
}
