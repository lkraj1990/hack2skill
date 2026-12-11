using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using RfpEngine.Domain.Entities;
using RfpEngine.Domain.Enum;

namespace RfpEngine.Infrastructure.Persistence;

public static class RfpEngineDbInitializer
{
    public static readonly Guid DefaultTenantId = Guid.Parse("11111111-1111-1111-1111-111111111111");
    public static readonly Guid DefaultProjectId = Guid.Parse("22222222-2222-2222-2222-222222222222");
    private static readonly Guid SystemSeedUserId = Guid.Parse("99999999-9999-9999-9999-999999999999");

    public static async Task InitializeAsync(IServiceProvider services, CancellationToken ct = default)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<RfpEngineDbContext>();

        await db.Database.MigrateAsync(ct);

        if (!await db.Tenants.AnyAsync(ct))
        {
            db.Tenants.Add(new TenantOrganization
            {
                Id = DefaultTenantId,
                Name = "Apex Global Systems",
                Slug = "apex-global",
                Tier = SubscriptionTier.Enterprise,
                MaxUserSeats = 100,
                MonthlyRfpParsingLimit = 999,
                MonthlyRfpsParsedCount = 14,
                VaultStorageQuotaBytes = 1024L * 1024 * 1024 * 1024,
                SsoEnabled = true,
                CreatedBy = SystemSeedUserId,
            });
        }

        if (!await db.VaultDocuments.IgnoreQueryFilters().AnyAsync(ct))
        {
            var isoDoc = new VaultDocument
            {
                TenantId = DefaultTenantId,
                FileName = "ISO_27001_Cert_2024.pdf",
                EncryptedBlobUri = $"aes256://vault/{DefaultTenantId}/iso-27001",
                Category = DocumentCategory.Certificate,
                LifecycleState = VaultLifecycleState.Approved,
                TargetSectors = ["IT Services", "Financial Services"],
                ClientSizeTier = ClientSizeTier.Enterprise,
                DealValueMinUsd = 1_000_000m,
                DealValueMaxUsd = 25_000_000m,
                DomainTags = ["ISO 27001", "Information Security"],
                ExpiresAtUtc = DateTimeOffset.UtcNow.AddDays(18),
                ExtractedPlainText = "Active ISO/IEC 27001:2022 Information Security Management System certified across all cloud production clusters.",
                CreatedBy = SystemSeedUserId,
            };

            isoDoc.Chunks.Add(new VaultDocumentChunk
            {
                TenantId = DefaultTenantId,
                PageNumber = 2,
                ParagraphNumber = 1,
                Content = isoDoc.ExtractedPlainText,
                CreatedBy = SystemSeedUserId,
            });

            var secDoc = new VaultDocument
            {
                TenantId = DefaultTenantId,
                FileName = "Security_Overview_2024.pdf",
                EncryptedBlobUri = $"aes256://vault/{DefaultTenantId}/security-overview",
                Category = DocumentCategory.Proposal,
                LifecycleState = VaultLifecycleState.Approved,
                TargetSectors = ["IT Services", "Public Sector"],
                ClientSizeTier = ClientSizeTier.GovernmentPublicTender,
                DealValueMinUsd = 5_000_000m,
                DealValueMaxUsd = 50_000_000m,
                DomainTags = ["AES-256", "TLS 1.3", "Zero Trust"],
                ExtractedPlainText = "All data at rest is encrypted with AES-256 and data in transit enforces TLS 1.3.",
                CreatedBy = SystemSeedUserId,
            };

            secDoc.Chunks.Add(new VaultDocumentChunk
            {
                TenantId = DefaultTenantId,
                PageNumber = 12,
                ParagraphNumber = 3,
                Content = secDoc.ExtractedPlainText,
                CreatedBy = SystemSeedUserId,
            });

            db.VaultDocuments.AddRange(isoDoc, secDoc);
        }

        if (!await db.RfpProjects.IgnoreQueryFilters().AnyAsync(ct))
        {
            var project = new RfpProject
            {
                Id = DefaultProjectId,
                TenantId = DefaultTenantId,
                Title = "Enterprise Cloud & Cold-Chain Telemetry RFP 2026",
                BuyerOrganization = "Meridian Logistics & Financial Corp",
                Sector = "IT Services & Logistics",
                EstimatedDealValueUsd = 4_200_000m,
                SubmissionDeadlineUtc = DateTimeOffset.UtcNow.AddDays(12),
                CurrentGateStage = ApprovalGateStage.ComplianceLegalSignOff,
                CreatedBy = SystemSeedUserId,
            };

            project.Requirements.Add(new ComplianceRequirement
            {
                TenantId = DefaultTenantId,
                ReferenceCode = "3.1",
                SectionType = TenderSectionType.MandatoryQualifications,
                RequirementText = "Vendor must hold an active ISO 27001 certification across all data processing facilities.",
                Status = ComplianceStatus.Compliant,
                MatchScorePercent = 98,
                MatchedSourceFile = "ISO_27001_Cert_2024.pdf",
                CreatedBy = SystemSeedUserId,
            });

            project.Requirements.Add(new ComplianceRequirement
            {
                TenantId = DefaultTenantId,
                ReferenceCode = "4.2",
                SectionType = TenderSectionType.SlaRequirements,
                RequirementText = "Describe encryption at rest and in transit plus 99.95% uptime SLA.",
                Status = ComplianceStatus.PartiallyCompliant,
                MatchScorePercent = 84,
                MatchedSourceFile = "Security_Overview_2024.pdf",
                FlaggedForAddendumReReview = true,
                CreatedBy = SystemSeedUserId,
            });

            db.RfpProjects.Add(project);
        }

        await db.SaveChangesAsync(ct);
    }
}
