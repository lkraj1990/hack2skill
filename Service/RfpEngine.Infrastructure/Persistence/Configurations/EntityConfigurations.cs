using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RfpEngine.Domain.Entities;

namespace RfpEngine.Infrastructure.Persistence.Configurations;

public sealed class VaultDocumentConfiguration : IEntityTypeConfiguration<VaultDocument>
{
    public void Configure(EntityTypeBuilder<VaultDocument> builder)
    {
        builder.ToTable("VaultDocuments");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.TenantId, x.LifecycleState, x.ExpiresAtUtc });
        builder.Property(x => x.FileName).HasMaxLength(260).IsRequired();
        builder.Property(x => x.EncryptedBlobUri).HasMaxLength(512).IsRequired();
        builder.Property(x => x.DealValueMinUsd).HasPrecision(18, 2);
        builder.Property(x => x.DealValueMaxUsd).HasPrecision(18, 2);
        builder.PrimitiveCollection(x => x.TargetSectors);
        builder.PrimitiveCollection(x => x.DomainTags);

        builder.HasMany(x => x.Chunks)
            .WithOne(x => x.VaultDocument)
            .HasForeignKey(x => x.VaultDocumentId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class RfpProjectConfiguration : IEntityTypeConfiguration<RfpProject>
{
    public void Configure(EntityTypeBuilder<RfpProject> builder)
    {
        builder.ToTable("RfpProjects");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.TenantId, x.SubmissionDeadlineUtc });
        builder.Property(x => x.Title).HasMaxLength(300).IsRequired();
        builder.Property(x => x.BuyerOrganization).HasMaxLength(200).IsRequired();
        builder.Property(x => x.EstimatedDealValueUsd).HasPrecision(18, 2);
    }
}

public sealed class ComplianceRequirementConfiguration : IEntityTypeConfiguration<ComplianceRequirement>
{
    public void Configure(EntityTypeBuilder<ComplianceRequirement> builder)
    {
        builder.ToTable("ComplianceRequirements");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.TenantId, x.RfpProjectId, x.ReferenceCode }).IsUnique();
        builder.Property(x => x.ReferenceCode).HasMaxLength(32).IsRequired();
        builder.Property(x => x.RequirementText).HasMaxLength(2000).IsRequired();

        builder.HasOne(x => x.DraftResponse)
            .WithOne(x => x.Requirement)
            .HasForeignKey<DraftResponse>(x => x.ComplianceRequirementId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.WorkflowTask)
            .WithOne()
            .HasForeignKey<WorkflowTask>(x => x.ComplianceRequirementId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class DraftResponseConfiguration : IEntityTypeConfiguration<DraftResponse>
{
    public void Configure(EntityTypeBuilder<DraftResponse> builder)
    {
        builder.ToTable("DraftResponses");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.ConfidenceScore).HasPrecision(5, 4);
    }
}

public sealed class UserAccountConfiguration : IEntityTypeConfiguration<UserAccount>
{
    public void Configure(EntityTypeBuilder<UserAccount> builder)
    {
        builder.ToTable("UserAccounts");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => x.Email).IsUnique();
        builder.HasIndex(x => new { x.TenantId, x.Role });
        builder.Property(x => x.Email).HasMaxLength(256).IsRequired();
        builder.Property(x => x.FullName).HasMaxLength(150).IsRequired();
        builder.Property(x => x.PasswordHash).HasMaxLength(512).IsRequired();

        builder.HasMany(x => x.RefreshTokens)
            .WithOne(x => x.UserAccount)
            .HasForeignKey(x => x.UserAccountId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class RefreshTokenConfiguration : IEntityTypeConfiguration<RefreshToken>
{
    public void Configure(EntityTypeBuilder<RefreshToken> builder)
    {
        builder.ToTable("RefreshTokens");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => x.TokenHash).IsUnique();
        builder.Property(x => x.TokenHash).HasMaxLength(128).IsRequired();
    }
}

