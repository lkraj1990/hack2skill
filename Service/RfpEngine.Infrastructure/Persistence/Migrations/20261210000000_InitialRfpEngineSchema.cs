using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RfpEngine.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class InitialRfpEngineSchema : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Tenants",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                Slug = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                Tier = table.Column<int>(type: "int", nullable: false),
                MaxUserSeats = table.Column<int>(type: "int", nullable: false),
                MonthlyRfpParsingLimit = table.Column<int>(type: "int", nullable: false),
                MonthlyRfpsParsedCount = table.Column<int>(type: "int", nullable: false),
                VaultStorageQuotaBytes = table.Column<long>(type: "bigint", nullable: false),
                SsoEnabled = table.Column<bool>(type: "bit", nullable: false),
                CustomKmsKeyArn = table.Column<string>(type: "nvarchar(max)", nullable: true),
                CreateDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                CreatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UpdateDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                UpdatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true)
            },
            constraints: table => table.PrimaryKey("PK_Tenants", x => x.Id));

        migrationBuilder.CreateTable(
            name: "UserAccounts",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                TenantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Email = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: false),
                FullName = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                PasswordHash = table.Column<string>(type: "nvarchar(512)", maxLength: 512, nullable: false),
                Role = table.Column<int>(type: "int", nullable: false),
                IsActive = table.Column<bool>(type: "bit", nullable: false),
                CreateDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                CreatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UpdateDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                UpdatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true)
            },
            constraints: table => table.PrimaryKey("PK_UserAccounts", x => x.Id));

        migrationBuilder.CreateTable(
            name: "VaultDocuments",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                TenantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                FileName = table.Column<string>(type: "nvarchar(260)", maxLength: 260, nullable: false),
                EncryptedBlobUri = table.Column<string>(type: "nvarchar(512)", maxLength: 512, nullable: false),
                Category = table.Column<int>(type: "int", nullable: false),
                LifecycleState = table.Column<int>(type: "int", nullable: false),
                TargetSectors = table.Column<string>(type: "nvarchar(max)", nullable: false),
                ClientSizeTier = table.Column<int>(type: "int", nullable: false),
                DealValueMinUsd = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                DealValueMaxUsd = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                DomainTags = table.Column<string>(type: "nvarchar(max)", nullable: false),
                ExpiresAtUtc = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true),
                ExtractedPlainText = table.Column<string>(type: "nvarchar(max)", nullable: false),
                CreateDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                CreatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UpdateDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                UpdatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true)
            },
            constraints: table => table.PrimaryKey("PK_VaultDocuments", x => x.Id));

        migrationBuilder.CreateTable(
            name: "RfpProjects",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                TenantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Title = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                BuyerOrganization = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                Sector = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                EstimatedDealValueUsd = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                SubmissionDeadlineUtc = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                CurrentGateStage = table.Column<int>(type: "int", nullable: false),
                CurrentVersion = table.Column<int>(type: "int", nullable: false),
                CreateDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                CreatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UpdateDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                UpdatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true)
            },
            constraints: table => table.PrimaryKey("PK_RfpProjects", x => x.Id));

        migrationBuilder.CreateTable(
            name: "RefreshTokens",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                TenantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UserAccountId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                TokenHash = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                ExpiresAtUtc = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                RevokedAtUtc = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true),
                CreateDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                CreatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UpdateDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                UpdatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_RefreshTokens", x => x.Id);
                table.ForeignKey("FK_RefreshTokens_UserAccounts_UserAccountId", x => x.UserAccountId, "UserAccounts", "Id", onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "VaultDocumentChunks",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                TenantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                VaultDocumentId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                PageNumber = table.Column<int>(type: "int", nullable: false),
                ParagraphNumber = table.Column<int>(type: "int", nullable: false),
                Content = table.Column<string>(type: "nvarchar(max)", nullable: false),
                VectorEmbeddingJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                CreateDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                CreatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UpdateDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                UpdatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_VaultDocumentChunks", x => x.Id);
                table.ForeignKey("FK_VaultDocumentChunks_VaultDocuments_VaultDocumentId", x => x.VaultDocumentId, "VaultDocuments", "Id", onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "ComplianceRequirements",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                TenantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                RfpProjectId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                ReferenceCode = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                SectionType = table.Column<int>(type: "int", nullable: false),
                RequirementText = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                Status = table.Column<int>(type: "int", nullable: false),
                MatchScorePercent = table.Column<int>(type: "int", nullable: false),
                MatchedSourceFile = table.Column<string>(type: "nvarchar(max)", nullable: true),
                FlaggedForAddendumReReview = table.Column<bool>(type: "bit", nullable: false),
                CreateDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                CreatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UpdateDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                UpdatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ComplianceRequirements", x => x.Id);
                table.ForeignKey("FK_ComplianceRequirements_RfpProjects_RfpProjectId", x => x.RfpProjectId, "RfpProjects", "Id", onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "ComplianceGaps",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                TenantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                RfpProjectId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                MandatoryRequirement = table.Column<string>(type: "nvarchar(max)", nullable: false),
                IdentifiedVaultMatch = table.Column<string>(type: "nvarchar(max)", nullable: true),
                ExpiryOrStatus = table.Column<string>(type: "nvarchar(max)", nullable: false),
                ActionRequired = table.Column<string>(type: "nvarchar(max)", nullable: false),
                IsResolved = table.Column<bool>(type: "bit", nullable: false),
                CreateDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                CreatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UpdateDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                UpdatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ComplianceGaps", x => x.Id);
                table.ForeignKey("FK_ComplianceGaps_RfpProjects_RfpProjectId", x => x.RfpProjectId, "RfpProjects", "Id", onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AddendumDiffs",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                TenantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                RfpProjectId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                AddendumTitle = table.Column<string>(type: "nvarchar(max)", nullable: false),
                ChangeType = table.Column<string>(type: "nvarchar(max)", nullable: false),
                ReferenceCode = table.Column<string>(type: "nvarchar(max)", nullable: false),
                PreviousClauseText = table.Column<string>(type: "nvarchar(max)", nullable: false),
                UpdatedClauseText = table.Column<string>(type: "nvarchar(max)", nullable: false),
                CreateDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                CreatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UpdateDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                UpdatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AddendumDiffs", x => x.Id);
                table.ForeignKey("FK_AddendumDiffs_RfpProjects_RfpProjectId", x => x.RfpProjectId, "RfpProjects", "Id", onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "DraftResponses",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                TenantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                ComplianceRequirementId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Tone = table.Column<int>(type: "int", nullable: false),
                DraftedText = table.Column<string>(type: "nvarchar(max)", nullable: false),
                ConfidenceScore = table.Column<decimal>(type: "decimal(5,4)", precision: 5, scale: 4, nullable: false),
                IsAbstained = table.Column<bool>(type: "bit", nullable: false),
                CitationsJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                VersionNumber = table.Column<int>(type: "int", nullable: false),
                CreateDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                CreatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UpdateDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                UpdatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_DraftResponses", x => x.Id);
                table.ForeignKey("FK_DraftResponses_ComplianceRequirements_ComplianceRequirementId", x => x.ComplianceRequirementId, "ComplianceRequirements", "Id", onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "WorkflowTasks",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                TenantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                ComplianceRequirementId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                AssignedSmeName = table.Column<string>(type: "nvarchar(max)", nullable: false),
                AssignedSmeEmail = table.Column<string>(type: "nvarchar(max)", nullable: false),
                DueDateUtc = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                Stage = table.Column<int>(type: "int", nullable: false),
                EscalationAlertTriggered = table.Column<bool>(type: "bit", nullable: false),
                CreateDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                CreatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UpdateDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                UpdatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_WorkflowTasks", x => x.Id);
                table.ForeignKey("FK_WorkflowTasks_ComplianceRequirements_ComplianceRequirementId", x => x.ComplianceRequirementId, "ComplianceRequirements", "Id", onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AuditLogs",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                TenantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                WorkflowTaskId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                ActorName = table.Column<string>(type: "nvarchar(max)", nullable: false),
                ActorRole = table.Column<int>(type: "int", nullable: false),
                ActionSummary = table.Column<string>(type: "nvarchar(max)", nullable: false),
                VersionTag = table.Column<string>(type: "nvarchar(max)", nullable: false),
                CreateDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                CreatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UpdateDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                UpdatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AuditLogs", x => x.Id);
                table.ForeignKey("FK_AuditLogs_WorkflowTasks_WorkflowTaskId", x => x.WorkflowTaskId, "WorkflowTasks", "Id", onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex("IX_UserAccounts_Email", "UserAccounts", "Email", unique: true);
        migrationBuilder.CreateIndex("IX_RefreshTokens_TokenHash", "RefreshTokens", "TokenHash", unique: true);
        migrationBuilder.CreateIndex("IX_VaultDocuments_TenantId_LifecycleState_ExpiresAtUtc", "VaultDocuments", new[] { "TenantId", "LifecycleState", "ExpiresAtUtc" });
        migrationBuilder.CreateIndex("IX_ComplianceRequirements_TenantId_RfpProjectId_ReferenceCode", "ComplianceRequirements", new[] { "TenantId", "RfpProjectId", "ReferenceCode" }, unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable("AuditLogs");
        migrationBuilder.DropTable("WorkflowTasks");
        migrationBuilder.DropTable("DraftResponses");
        migrationBuilder.DropTable("AddendumDiffs");
        migrationBuilder.DropTable("ComplianceGaps");
        migrationBuilder.DropTable("ComplianceRequirements");
        migrationBuilder.DropTable("VaultDocumentChunks");
        migrationBuilder.DropTable("RefreshTokens");
        migrationBuilder.DropTable("RfpProjects");
        migrationBuilder.DropTable("VaultDocuments");
        migrationBuilder.DropTable("UserAccounts");
        migrationBuilder.DropTable("Tenants");
    }
}
