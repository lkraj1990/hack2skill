using RfpEngine.Domain.Common;

namespace RfpEngine.Domain.Entities;

public sealed class VaultDocumentChunk : BaseEntity, ITenantScoped
{
    public Guid TenantId { get; set; }
    public Guid VaultDocumentId { get; set; }
    public VaultDocument? VaultDocument { get; set; }
    public int PageNumber { get; set; }
    public int ParagraphNumber { get; set; }
    public string Content { get; set; } = string.Empty;
    public string VectorEmbeddingJson { get; set; } = "[]";
}
