using System.ComponentModel.DataAnnotations;
using RfpEngine.Domain.Enum;

namespace RfpEngine.Application.Contracts;

/// <summary>
/// Request payload to register a new tenant user account.
/// </summary>
public sealed record RegisterUserRequest(
    [property: Required, EmailAddress] string Email,
    [property: Required, MinLength(2), MaxLength(120)] string FullName,
    [property: Required, MinLength(10), MaxLength(128)] string Password,
    [property: Required] UserRole Role,
    Guid? TenantId = null
);

/// <summary>
/// Request payload to authenticate with email and password.
/// </summary>
public sealed record LoginRequest(
    [property: Required, EmailAddress] string Email,
    [property: Required] string Password
);

/// <summary>
/// Request payload to exchange a valid refresh token for a new JWT access token.
/// </summary>
public sealed record RefreshTokenRequest(
    [property: Required] string RefreshToken
);

/// <summary>
/// Authenticated user profile returned alongside JWT credentials.
/// </summary>
public sealed record AuthenticatedUserDto(
    Guid Id,
    Guid TenantId,
    string Email,
    string FullName,
    UserRole Role
);

/// <summary>
/// JWT access and refresh token response envelope.
/// </summary>
public sealed record AuthTokenResponse(
    string AccessToken,
    string RefreshToken,
    DateTimeOffset ExpiresAtUtc,
    string TokenType,
    AuthenticatedUserDto User
);

/// <summary>
/// Standard RFC 7807-aligned API error schema for Swagger documentation.
/// </summary>
public sealed record ApiErrorResponse(
    int StatusCode,
    string ErrorCode,
    string Message,
    string? TraceId = null
);

/// <summary>
/// Service contract for JWT issuance, password hashing, and refresh token rotation.
/// </summary>
public interface IAuthService
{
    Task<AuthTokenResponse> RegisterAsync(RegisterUserRequest request, CancellationToken ct);
    Task<AuthTokenResponse> LoginAsync(LoginRequest request, CancellationToken ct);
    Task<AuthTokenResponse> RefreshAsync(RefreshTokenRequest request, CancellationToken ct);
    Task RevokeAsync(Guid userId, string refreshToken, CancellationToken ct);
    Task<AuthenticatedUserDto?> GetCurrentUserAsync(Guid userId, CancellationToken ct);
}
