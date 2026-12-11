using Microsoft.EntityFrameworkCore;
using RfpEngine.Application.Contracts;
using RfpEngine.Domain.Common;
using RfpEngine.Domain.Entities;

namespace RfpEngine.Infrastructure.Persistence;

public sealed class RfpEngineDbContext : DbContext
{
    private readonly ITenantContext _tenantContext;

    public RfpEngineDbContext(
        DbContextOptions<RfpEngineDbContext> options,
        ITenantContext tenantContext) : base(options)
    {
        _tenantContext = tenantContext;
    }

    public DbSet<TenantOrganization> Tenants => Set<TenantOrganization>();
    public DbSet<VaultDocument> VaultDocuments => Set<VaultDocument>();
    public DbSet<VaultDocumentChunk> VaultDocumentChunks => Set<VaultDocumentChunk>();
    public DbSet<RfpProject> RfpProjects => Set<RfpProject>();
    public DbSet<ComplianceRequirement> ComplianceRequirements => Set<ComplianceRequirement>();
    public DbSet<DraftResponse> DraftResponses => Set<DraftResponse>();
    public DbSet<ComplianceGap> ComplianceGaps => Set<ComplianceGap>();
    public DbSet<RfpAddendumDiff> AddendumDiffs => Set<RfpAddendumDiff>();
    public DbSet<WorkflowTask> WorkflowTasks => Set<WorkflowTask>();
    public DbSet<AuditLogEntry> AuditLogs => Set<AuditLogEntry>();
    public DbSet<UserAccount> UserAccounts => Set<UserAccount>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(RfpEngineDbContext).Assembly);

        // Enforce strict multi-tenant logical isolation on every ITenantScoped entity
        modelBuilder.Entity<VaultDocument>().HasQueryFilter(e => e.TenantId == _tenantContext.TenantId);
        modelBuilder.Entity<VaultDocumentChunk>().HasQueryFilter(e => e.TenantId == _tenantContext.TenantId);
        modelBuilder.Entity<RfpProject>().HasQueryFilter(e => e.TenantId == _tenantContext.TenantId);
        modelBuilder.Entity<ComplianceRequirement>().HasQueryFilter(e => e.TenantId == _tenantContext.TenantId);
        modelBuilder.Entity<DraftResponse>().HasQueryFilter(e => e.TenantId == _tenantContext.TenantId);
        modelBuilder.Entity<ComplianceGap>().HasQueryFilter(e => e.TenantId == _tenantContext.TenantId);
        modelBuilder.Entity<RfpAddendumDiff>().HasQueryFilter(e => e.TenantId == _tenantContext.TenantId);
        modelBuilder.Entity<WorkflowTask>().HasQueryFilter(e => e.TenantId == _tenantContext.TenantId);
        modelBuilder.Entity<AuditLogEntry>().HasQueryFilter(e => e.TenantId == _tenantContext.TenantId);
        modelBuilder.Entity<RefreshToken>().HasQueryFilter(e => e.TenantId == _tenantContext.TenantId);
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        foreach (var entry in ChangeTracker.Entries<BaseEntity>())
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.CreateDate = DateTime.UtcNow;
                if (entry.Entity.CreatedBy == Guid.Empty)
                {
                    entry.Entity.CreatedBy = _tenantContext.CurrentUserId;
                }
                if (entry.Entity is ITenantScoped scoped && scoped.TenantId == Guid.Empty)
                {
                    scoped.TenantId = _tenantContext.TenantId;
                }
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdateDate = DateTime.UtcNow;
                entry.Entity.UpdatedBy = _tenantContext.CurrentUserId;
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }
}
