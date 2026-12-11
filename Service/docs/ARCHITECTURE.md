# Automated RFP, Tender & Proposal Response Engine — Service Architecture

## 1. Clean Architecture Layering (.NET 10)

| Layer | Project | Responsibility |
|---|---|---|
| **Domain** | `RfpEngine.Domain` | Core enterprise entities (`Tenant`, `VaultDocument`, `RfpProject`, `ComplianceRequirement`, `DraftResponse`, `ComplianceGap`, `WorkflowTask`, `AuditLogEntry`), multi-tenant invariants (`ITenantScoped`), lifecycle enums (`Draft`, `Approved`, `Deprecated`), and zero-hallucination thresholds ($S_{thresh} \ge 0.70$). |
| **Application** | `RfpEngine.Application` | Use-case interfaces (`IVaultService`, `IRfpParserService`, `IRagDraftingService`, `IWorkflowService`, `IExportService`), DTO contracts, hybrid search orchestration contracts, and approval gate rules (`SME Draft -> Compliance/Legal -> Executive`). |
| **Infrastructure** | `RfpEngine.Infrastructure` | Entity Framework Core 10 Code-First `RfpEngineDbContext` targeting SQL Server (`nvarchar`, `datetimeoffset`, `decimal(18,2)`, JSON columns), global multi-tenant query filters (`HasQueryFilter`), AES-256 encrypted blob abstractions, and Hybrid Dense+BM25 RRF retrieval service. |
| **API** | `RfpEngine.Api` | .NET 10 Minimal APIs organized into typed `MapGroup` endpoints, built-in `Microsoft.AspNetCore.OpenApi` + Scalar UI, RBAC authorization policies, and tenant-context middleware (`X-Tenant-Id`). |

## 2. Multi-Tenant SQL Database Isolation (EF Core Code-First)

- Every tenant-owned entity implements `ITenantScoped` with a mandatory indexed `TenantId` (`Guid`).
- `RfpEngineDbContext` enforces `modelBuilder.Entity<T>().HasQueryFilter(e => e.TenantId == _tenantContext.TenantId)` globally across all queries.
- Vector chunks and full-text indices are partitioned by `TenantId` AND filtered strictly to `VaultLifecycleState.Approved` so `Draft` or `Deprecated` assets never leak into RAG context generation.

## 3. Zero-Hallucination RAG & Citation Pipeline

1. **Dual Retrieval**: Dense vector cosine similarity + SQL full-text / BM25 lexical search over `VaultDocumentChunks` (`LifecycleState == Approved`).
2. **Reciprocal Rank Fusion (RRF)**: Combines dense and sparse ranks (`1 / (k + rank)`), followed by cross-encoder reranking.
3. **Threshold Gate ($S_{thresh} = 0.70$)**: If `Max(RelevanceScore) < 0.70`, `RagDraftingService` abstains and injects `[MISSING EVIDENCE GAP FLAGGED]`, automatically creating a `ComplianceGap` entry.
4. **Mandatory Inline Citations**: Every drafted statement must append `[Source: <FileName>, Page <PageNumber>]`.

## 4. Security & Compliance Threat Model

- **Data Privacy Guarantee**: Zero customer tender or vault data is transmitted to shared model training endpoints.
- **Encryption**: AES-256 at rest for SQL Transparent Data Encryption (TDE) + blob storage; TLS 1.3 enforced on Kestrel.
- **RBAC Personas**: `ProposalManager`, `SubjectMatterExpert`, `ComplianceLegalReviewer`, `ExecutiveApprover`, `SuperAdmin`.
- **EF Core Migration Commands**:
  ```bash
  dotnet ef migrations add InitialRfpEngineSchema --project RfpEngine.Infrastructure --startup-project RfpEngine.Api
  dotnet ef database update --project RfpEngine.Infrastructure --startup-project RfpEngine.Api
  ```
