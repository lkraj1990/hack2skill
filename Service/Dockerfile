# Multi-stage build for .NET 10 Minimal API (Google Cloud Run Free Tier)
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY Service/RfpEngine.sln ./
COPY Service/RfpEngine.Domain/RfpEngine.Domain.csproj RfpEngine.Domain/
COPY Service/RfpEngine.Application/RfpEngine.Application.csproj RfpEngine.Application/
COPY Service/RfpEngine.Infrastructure/RfpEngine.Infrastructure.csproj RfpEngine.Infrastructure/
COPY Service/RfpEngine.Api/RfpEngine.Api.csproj RfpEngine.Api/

RUN dotnet restore RfpEngine.Api/RfpEngine.Api.csproj

COPY Service/RfpEngine.Domain/ RfpEngine.Domain/
COPY Service/RfpEngine.Application/ RfpEngine.Application/
COPY Service/RfpEngine.Infrastructure/ RfpEngine.Infrastructure/
COPY Service/RfpEngine.Api/ RfpEngine.Api/
RUN dotnet publish RfpEngine.Api/RfpEngine.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app

RUN useradd --create-home --shell /bin/bash appuser
USER appuser

COPY --from=build /app/publish .

ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080

ENTRYPOINT ["dotnet", "RfpEngine.Api.dll"]
