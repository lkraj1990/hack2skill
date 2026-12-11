using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using RfpEngine.Application.Contracts;
using RfpEngine.Domain.Entities;
using RfpEngine.Infrastructure.Persistence;

namespace RfpEngine.Infrastructure.Services;

public sealed class JwtOptions
{
    public const string SectionName = "Jwt";
    public string Issuer { get; set; } = "TenderForge.Api";
    public string Audience { get; set; } = "TenderForge.Clients";
    public string SigningKey { get; set; } = string.Empty;
    public int AccessTokenMinutes { get; set; } = 30;
    public int RefreshTokenDays { get; set; } = 7;
}

public sealed class JwtAuthService(
    RfpEngineDbContext db,
    IOptions<JwtOptions> jwtOptions) : IAuthService
{
    private readonly JwtOptions _options = jwtOptions.Value;

    public async Task<AuthTokenResponse> RegisterAsync(RegisterUserRequest request, CancellationToken ct)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var exists = await db.UserAccounts
            .IgnoreQueryFilters()
            .AnyAsync(u => u.Email == normalizedEmail, ct);

        if (exists)
            throw new InvalidOperationException("An account with this email already exists.");

        var tenantId = request.TenantId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var userId = Guid.NewGuid();
        var user = new UserAccount
        {
            Id = userId,
            TenantId = tenantId,
            Email = normalizedEmail,
            FullName = request.FullName.Trim(),
            PasswordHash = HashPassword(request.Password),
            Role = request.Role,
            IsActive = true,
            CreatedBy = userId,
        };

        db.UserAccounts.Add(user);
        await db.SaveChangesAsync(ct);

        return await IssueTokensAsync(user, ct);
    }

    public async Task<AuthTokenResponse> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await db.UserAccounts
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(u => u.Email == normalizedEmail && u.IsActive, ct);

        if (user is null || !VerifyPassword(request.Password, user.PasswordHash))
            throw new UnauthorizedAccessException("Invalid email or password.");

        return await IssueTokensAsync(user, ct);
    }

    public async Task<AuthTokenResponse> RefreshAsync(RefreshTokenRequest request, CancellationToken ct)
    {
        var tokenHash = Sha256Hex(request.RefreshToken);
        var existing = await db.RefreshTokens
            .IgnoreQueryFilters()
            .Include(r => r.UserAccount)
            .FirstOrDefaultAsync(r => r.TokenHash == tokenHash, ct);

        if (existing is null || !existing.IsActive || existing.UserAccount is null || !existing.UserAccount.IsActive)
            throw new UnauthorizedAccessException("Refresh token is invalid or expired.");

        existing.RevokedAtUtc = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);

        return await IssueTokensAsync(existing.UserAccount, ct);
    }

    public async Task RevokeAsync(Guid userId, string refreshToken, CancellationToken ct)
    {
        var tokenHash = Sha256Hex(refreshToken);
        var existing = await db.RefreshTokens
            .FirstOrDefaultAsync(r => r.UserAccountId == userId && r.TokenHash == tokenHash, ct);

        if (existing is not null && existing.RevokedAtUtc is null)
        {
            existing.RevokedAtUtc = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync(ct);
        }
    }

    public async Task<AuthenticatedUserDto?> GetCurrentUserAsync(Guid userId, CancellationToken ct)
    {
        var user = await db.UserAccounts
            .AsNoTracking()
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(u => u.Id == userId && u.IsActive, ct);

        return user is null
            ? null
            : new AuthenticatedUserDto(user.Id, user.TenantId, user.Email, user.FullName, user.Role);
    }

    private async Task<AuthTokenResponse> IssueTokensAsync(UserAccount user, CancellationToken ct)
    {
        var now = DateTimeOffset.UtcNow;
        var expiresAt = now.AddMinutes(_options.AccessTokenMinutes);

        var keyBytes = Encoding.UTF8.GetBytes(_options.SigningKey);
        var signingKey = new SymmetricSecurityKey(keyBytes);
        var credentials = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new(ClaimTypes.Name, user.FullName),
            new(ClaimTypes.Role, user.Role.ToString()),
            new("tenant_id", user.TenantId.ToString()),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString("N")),
        };

        var jwt = new JwtSecurityToken(
            issuer: _options.Issuer,
            audience: _options.Audience,
            claims: claims,
            notBefore: now.UtcDateTime,
            expires: expiresAt.UtcDateTime,
            signingCredentials: credentials);

        var accessToken = new JwtSecurityTokenHandler().WriteToken(jwt);

        var rawRefreshToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(48));
        db.RefreshTokens.Add(new RefreshToken
        {
            TenantId = user.TenantId,
            UserAccountId = user.Id,
            TokenHash = Sha256Hex(rawRefreshToken),
            ExpiresAtUtc = now.AddDays(_options.RefreshTokenDays),
            CreatedBy = user.Id,
        });
        await db.SaveChangesAsync(ct);

        return new AuthTokenResponse(
            accessToken,
            rawRefreshToken,
            expiresAt,
            "Bearer",
            new AuthenticatedUserDto(user.Id, user.TenantId, user.Email, user.FullName, user.Role)
        );
    }

    private static string HashPassword(string password)
    {
        var salt = RandomNumberGenerator.GetBytes(16);
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, 100_000, HashAlgorithmName.SHA256, 32);
        return $"{Convert.ToBase64String(salt)}.{Convert.ToBase64String(hash)}";
    }

    private static bool VerifyPassword(string password, string storedHash)
    {
        var parts = storedHash.Split('.');
        if (parts.Length != 2) return false;
        var salt = Convert.FromBase64String(parts[0]);
        var expected = Convert.FromBase64String(parts[1]);
        var actual = Rfc2898DeriveBytes.Pbkdf2(password, salt, 100_000, HashAlgorithmName.SHA256, 32);
        return CryptographicOperations.FixedTimeEquals(actual, expected);
    }

    private static string Sha256Hex(string input) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(input)));
}
