using System.Reflection;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using RfpEngine.Api.Endpoints;
using RfpEngine.Application.Contracts;
using RfpEngine.Domain.Enum;
using RfpEngine.Infrastructure.Persistence;
using RfpEngine.Infrastructure.Services;
using Scalar.AspNetCore;
using Swashbuckle.AspNetCore.SwaggerGen;

var builder = WebApplication.CreateBuilder(args);

// Resolve JWT signing key from configuration/environment; generate ephemeral CSPRNG key only in Development if unset
var configuredSigningKey = builder.Configuration["Jwt:SigningKey"]
    ?? Environment.GetEnvironmentVariable("JWT_SIGNING_KEY");
if (string.IsNullOrWhiteSpace(configuredSigningKey))
{
    if (!builder.Environment.IsDevelopment())
        throw new InvalidOperationException("JWT signing key must be configured in production via Jwt:SigningKey or JWT_SIGNING_KEY.");
    configuredSigningKey = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
}

builder.Services.Configure<JwtOptions>(opts =>
{
    builder.Configuration.GetSection(JwtOptions.SectionName).Bind(opts);
    opts.SigningKey = configuredSigningKey;
});

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        var issuer = builder.Configuration["Jwt:Issuer"] ?? "TenderForge.Api";
        var audience = builder.Configuration["Jwt:Audience"] ?? "TenderForge.Clients";
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = issuer,
            ValidateAudience = true,
            ValidAudience = audience,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(configuredSigningKey)),
            ClockSkew = TimeSpan.FromSeconds(30),
        };
    });

builder.Services.AddAuthorizationBuilder()
    .AddPolicy("RequireProposalManager", p => p.RequireRole(nameof(UserRole.ProposalManager), nameof(UserRole.SuperAdmin)))
    .AddPolicy("RequireComplianceReviewer", p => p.RequireRole(nameof(UserRole.ComplianceLegalReviewer), nameof(UserRole.ProposalManager), nameof(UserRole.SuperAdmin)))
    .AddPolicy("RequireExecutiveApprover", p => p.RequireRole(nameof(UserRole.ExecutiveApprover), nameof(UserRole.SuperAdmin)));

// OpenAPI + Swashbuckle Swagger configuration with XML comments, custom DTO schemas, and Bearer Auth header
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddOpenApi();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "TenderForge Automated RFP & Proposal Response Engine API",
        Version = "v1",
        Description = "Multi-tenant .NET 10 Minimal API secured with JWT Bearer Authentication and EF Core Code-First SQL isolation.",
    });

    // Include XML documentation from both Api and Application assemblies
    foreach (var asm in new[] { Assembly.GetExecutingAssembly(), typeof(IAuthService).Assembly })
    {
        var xmlFile = $"{asm.GetName().Name}.xml";
        var xmlPath = Path.Combine(AppContext.BaseDirectory, xmlFile);
        if (File.Exists(xmlPath))
            options.IncludeXmlComments(xmlPath, includeControllerXmlComments: true);
    }

    // Use clean, collision-free schema names for custom DTOs
    options.CustomSchemaIds(type => type.FullName?.Replace("+", ".") ?? type.Name);
    options.OperationFilter<TenantHeaderOperationFilter>();

    // Configure JWT Bearer Authorization header in Swagger UI
    var bearerScheme = new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Description = "Enter JWT Bearer token as: Bearer {your_token}",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Reference = new OpenApiReference
        {
            Type = ReferenceType.SecurityScheme,
            Id = "Bearer"
        }
    };

    options.AddSecurityDefinition("Bearer", bearerScheme);
    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        { bearerScheme, Array.Empty<string>() }
    });
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("UiOrigins", policy =>
    {
        var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
            ?? ["http://localhost:5173", "http://localhost:3000"];
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ITenantContext, JwtTenantContext>();

builder.Services.AddDbContext<RfpEngineDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("RfpEngineSql")
        ?? "Server=(localdb)\\mssqllocaldb;Database=RfpEngineDb;Trusted_Connection=True;Encrypt=True;"));

builder.Services.AddScoped<IAuthService, JwtAuthService>();
builder.Services.AddScoped<HybridRagAndComplianceService>();
builder.Services.AddScoped<IVaultService>(sp => sp.GetRequiredService<HybridRagAndComplianceService>());
builder.Services.AddScoped<IRagDraftingService>(sp => sp.GetRequiredService<HybridRagAndComplianceService>());
builder.Services.AddScoped<IComplianceMatrixService>(sp => sp.GetRequiredService<HybridRagAndComplianceService>());
builder.Services.AddScoped<IExportOrchestrator>(sp => sp.GetRequiredService<HybridRagAndComplianceService>());

var app = builder.Build();

await RfpEngineDbInitializer.InitializeAsync(app.Services);

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseSwagger();
    app.UseSwaggerUI(ui =>
    {
        ui.SwaggerEndpoint("/swagger/v1/swagger.json", "TenderForge API v1");
        ui.EnablePersistAuthorization();
        ui.DisplayRequestDuration();
    });
    app.MapScalarApiReference();
}

app.UseHttpsRedirection();
app.UseCors("UiOrigins");
app.UseAuthentication();
app.UseAuthorization();

app.MapAuthEndpoints();
app.MapRfpEngineEndpoints();

app.Run();

internal sealed class JwtTenantContext(IHttpContextAccessor accessor) : ITenantContext
{
    public Guid TenantId
    {
        get
        {
            var claim = accessor.HttpContext?.User.FindFirstValue("tenant_id");
            if (Guid.TryParse(claim, out var claimTenant))
                return claimTenant;

            var header = accessor.HttpContext?.Request.Headers["X-Tenant-Id"].FirstOrDefault();
            return Guid.TryParse(header, out var headerTenant)
                ? headerTenant
                : Guid.Parse("11111111-1111-1111-1111-111111111111");
        }
    }

    public Guid CurrentUserId
    {
        get
        {
            var sub = accessor.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? accessor.HttpContext?.User.FindFirstValue("sub");
            return Guid.TryParse(sub, out var userId) ? userId : Guid.Empty;
        }
    }

    public string CurrentUserName =>
        accessor.HttpContext?.User.FindFirstValue(ClaimTypes.Email)
        ?? accessor.HttpContext?.User.Identity?.Name
        ?? "anonymous@tenderforge.local";

    public UserRole CurrentUserRole =>
        Enum.TryParse<UserRole>(accessor.HttpContext?.User.FindFirstValue(ClaimTypes.Role), out var role)
            ? role
            : UserRole.SubjectMatterExpert;
}

internal sealed class TenantHeaderOperationFilter : IOperationFilter
{
    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        operation.Parameters ??= [];
        operation.Parameters.Add(new OpenApiParameter
        {
            Name = "X-Tenant-Id",
            In = ParameterLocation.Header,
            Required = false,
            Description = "Optional tenant organization UUID override when testing multi-tenant isolation.",
            Schema = new OpenApiSchema { Type = "string", Format = "uuid" }
        });
    }
}
