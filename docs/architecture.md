# Architecture: Tidepool

## Architecture and hosting

```mermaid
flowchart LR
    subgraph providers["OAuth providers"]
        google["Google OAuth"]
        github["GitHub OAuth"]
    end

    subgraph clients["Tidepool clients"]
        web["Expo web client<br/>Hosted on Render Static Site"]
        android["Expo Android development build<br/>Run locally"]
    end

    api["Spring Boot REST API<br/>Hosted on Render"]
    db[("PostgreSQL database<br/>Hosted on Supabase")]

    web & android -- "Start sign-in: PKCE" --> google & github
    google & github -- "Authorization code" --> web & android

    web -- "POST /auth/github or /auth/google" --> api
    android -- "POST /auth/github or /auth/google/native" --> api
    api -- "Exchange code and verify identity" --> google & github
    api -- "Return app JWT" --> web & android

    web -- "Browse species and manage sightings" --> api
    android -- "Same API and features" --> api

    api -- "Read and write data via session pooler" --> db
```

| Component | Technology | Hosting |
|---|---|---|
| Web client | Expo (web) | Render Static Site |
| Android client | Expo Android development build | Run locally |
| API | Spring Boot REST API | Render |
| Database | PostgreSQL | Supabase (connected through the session pooler) |
| Sign-in | GitHub OAuth and Google OAuth, Authorization Code + PKCE | GitHub and Google |

Both clients call the same API. The clients never talk to the database directly, and the provider secrets stay on the API.

The Android development build reaches production by setting `EXPO_PUBLIC_API_URL` to the
production API URL at build time. Without it, Android falls back to the Metro host (or
`10.0.2.2` on an emulator) on port 8080 for local development (`src/auth/api.ts`).

## Runtime profiles

| Where | Spring profile | Database | Test login (`POST /auth/test`) |
|---|---|---|---|
| Local Compose (`docker compose up`) | `local` | PostgreSQL 17 container, seeded with species and `testuser` | Enabled |
| CI Playwright job | `e2e` | PostgreSQL 17 container | Enabled |
| API integration tests | default | Testcontainers PostgreSQL 17 | Disabled; a test asserts 404 |
| Production (Render) | default | Supabase PostgreSQL through the session pooler | Disabled; the endpoint returns 404 (checked 2026-12-09) |

`LocalTestAuthController` and `LocalTestAuthService` are annotated `@Profile({"local", "e2e"})`,
so the bean is never created in production. The web form appears only when
`EXPO_PUBLIC_ENABLE_TEST_LOGIN=true` is set at build time.

## Data model and API flow

This is the sign-in flow followed by the vertical slice (PRD-3): browse species, open a profile, record a sighting, and see it in "My Sightings." Endpoints are defined in [`openapi.yaml`](openapi.yaml), and tables in [`erd.md`](erd.md).

```mermaid
sequenceDiagram
    actor User
    participant Client as Expo Web or Android
    participant API as Spring Boot API
    participant OAuth as GitHub or Google
    participant DB as PostgreSQL

    User->>Client: Choose sign in
    Client->>OAuth: Authorization Code + PKCE
    OAuth-->>Client: Authorization code
    Client->>API: POST /auth/github, /auth/google, or /auth/google/native
    API->>OAuth: Exchange code and verify identity
    OAuth-->>API: Verified user identity
    API-->>Client: App JWT

    Client->>API: GET /species
    API->>DB: Read species catalog
    DB-->>API: Species list
    API-->>Client: Species list

    Client->>API: GET /species/{id}
    API-->>Client: Species profile

    Client->>API: POST /sightings
    API->>DB: Save sighting for user and species
    DB-->>API: Saved sighting
    API-->>Client: Created sighting

    Client->>API: GET /sightings/me
    API-->>Client: Current user's sightings
```

Errors from any of these calls use the RFC 9457 Problem Details model in [`problem-details.md`](problem-details.md).

## Endpoints and authorization

The full contract is [`openapi.yaml`](openapi.yaml). Every route except health, the species
catalog, and the sign-in exchanges needs a valid app JWT.

| Area | Endpoints | Authorization rule |
|---|---|---|
| Health | `GET /health`, `GET /actuator/health` | Public |
| Sign-in (PRD-1) | `POST /auth/github`, `POST /auth/google`, `POST /auth/google/native` | Public; code, PKCE verifier, and an allowlisted redirect URI (native Google sends only the server auth code) |
| Profile (PRD-2) | `GET`, `PATCH`, `DELETE /users/me` | The JWT subject only; deleting the account cascades to its sightings |
| Catalog (PRD-4) | `GET /species`, `GET /species/{id}` | Public |
| Sightings (PRD-3, 5, 6) | `POST /sightings`, `GET /sightings/me`, `GET`/`PATCH`/`DELETE /sightings/{id}` | Owner taken from the JWT subject; another user's sighting returns 403 and is not changed |
| Admin (PRD-7) | `GET /admin/users`, `GET /admin/users/{userId}/sightings`, `DELETE /admin/users/{userId}/sightings/{sightingId}`, `DELETE /admin/users/{userId}` | `app_user.role = 'admin'`, read from the database on every request; otherwise 403 |

The API writes one log line per request with a request ID (`RequestIdLoggingFilter`). See the
[runbook](runbook.md) for how to find it in Render logs.

## Architecture decisions

| ADR | Decision | Status |
|---|---|---|
| [0001](adr/0001-identify-users-by-github-id.md) | Identify users by GitHub account ID | Superseded by 0002 |
| [0002](adr/0002-provider-neutral-identity.md) | Provider-neutral identity, one provider per verified email | Accepted |
| [0003](adr/0003-api-issued-jwt-after-server-side-code-exchange.md) | API exchanges OAuth codes and issues its own short-lived JWT | Accepted |
| [0004](adr/0004-admin-role-checked-in-database.md) | Admin role stored in the database and checked on every admin request | Accepted |

New ADRs use [the template](adr/template.md).
