using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using RfpEngine.Application.Contracts;

namespace RfpEngine.Api.Endpoints;

public static class AuthEndpoints
{
    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var auth = app.MapGroup("/api/v1/auth").WithTags("Authentication & JWT");

        /// <summary>Registers a new tenant user and issues initial JWT credentials.</summary>
        auth.MapPost("/register", async (
            [FromBody] RegisterUserRequest request,
            IAuthService authService,
            CancellationToken ct) =>
        {
            try
            {
                var result = await authService.RegisterAsync(request, ct);
                return Results.Created($"/api/v1/auth/me", result);
            }
            catch (InvalidOperationException ex)
            {
                return Results.Conflict(new ApiErrorResponse(409, "USER_EXISTS", ex.Message));
            }
        })
        .AllowAnonymous()
        .WithSummary("Register a new enterprise tenant user")
        .WithDescription("Hashes the user password with PBKDF2-SHA256, persists the account via EF Core, and returns a signed JWT access + refresh token pair.")
        .Produces<AuthTokenResponse>(StatusCodes.Status201Created)
        .Produces<ApiErrorResponse>(StatusCodes.Status409Conflict);

        /// <summary>Authenticates user credentials and issues a Bearer JWT and refresh token.</summary>
        auth.MapPost("/login", async (
            [FromBody] LoginRequest request,
            IAuthService authService,
            CancellationToken ct) =>
        {
            try
            {
                var result = await authService.LoginAsync(request, ct);
                return Results.Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Results.Json(
                    new ApiErrorResponse(401, "INVALID_CREDENTIALS", ex.Message),
                    statusCode: StatusCodes.Status401Unauthorized);
            }
        })
        .AllowAnonymous()
        .WithSummary("Authenticate and issue JWT access + refresh tokens")
        .WithDescription("Validates email/password against EF Core UserAccounts and issues an HMAC-SHA256 Bearer token with tenant_id and role claims.")
        .Produces<AuthTokenResponse>(StatusCodes.Status200OK)
        .Produces<ApiErrorResponse>(StatusCodes.Status401Unauthorized);

        /// <summary>Rotates a valid refresh token for a fresh JWT access token.</summary>
        auth.MapPost("/refresh", async (
            [FromBody] RefreshTokenRequest request,
            IAuthService authService,
            CancellationToken ct) =>
        {
            try
            {
                return Results.Ok(await authService.RefreshAsync(request, ct));
            }
            catch (UnauthorizedAccessException ex)
            {
                return Results.Json(
                    new ApiErrorResponse(401, "INVALID_REFRESH_TOKEN", ex.Message),
                    statusCode: StatusCodes.Status401Unauthorized);
            }
        })
        .AllowAnonymous()
        .WithSummary("Rotate refresh token")
        .Produces<AuthTokenResponse>(StatusCodes.Status200OK)
        .Produces<ApiErrorResponse>(StatusCodes.Status401Unauthorized);

        /// <summary>Returns the authenticated user's profile and tenant RBAC claims.</summary>
        auth.MapGet("/me", async (
            ClaimsPrincipal user,
            IAuthService authService,
            CancellationToken ct) =>
        {
            var sub = user.FindFirstValue(ClaimTypes.NameIdentifier) ?? user.FindFirstValue("sub");
            if (!Guid.TryParse(sub, out var userId))
                return Results.Unauthorized();

            var profile = await authService.GetCurrentUserAsync(userId, ct);
            return profile is null ? Results.Unauthorized() : Results.Ok(profile);
        })
        .RequireAuthorization()
        .WithSummary("Get current authenticated user profile")
        .Produces<AuthenticatedUserDto>(StatusCodes.Status200OK)
        .Produces(StatusCodes.Status401Unauthorized);

        /// <summary>Revokes the provided refresh token on sign-out.</summary>
        auth.MapPost("/revoke", async (
            [FromBody] RefreshTokenRequest request,
            ClaimsPrincipal user,
            IAuthService authService,
            CancellationToken ct) =>
        {
            var sub = user.FindFirstValue(ClaimTypes.NameIdentifier) ?? user.FindFirstValue("sub");
            if (!Guid.TryParse(sub, out var userId))
                return Results.Unauthorized();

            await authService.RevokeAsync(userId, request.RefreshToken, ct);
            return Results.NoContent();
        })
        .RequireAuthorization()
        .WithSummary("Revoke refresh token on logout")
        .Produces(StatusCodes.Status204NoContent)
        .Produces(StatusCodes.Status401Unauthorized);

        return app;
    }
}
