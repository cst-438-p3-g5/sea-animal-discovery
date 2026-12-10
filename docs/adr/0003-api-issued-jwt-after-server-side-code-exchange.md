# ADR-0003: The API exchanges OAuth codes and issues its own short-lived JWT

**Status:** Accepted
**Date:** Decided 2026-11-05 (#34 merged); recorded 2026-12-09
**Deciders:** Anthony (@anthonyduenez), reviewed by Athien (@acamberos1) and Julian (@julian-men)
**Supersedes:** none
**Related PR(s):** [#34](https://github.com/cst-438-p3-g5/sea-animal-discovery/pull/34) (merge `a79e629`), [#64](https://github.com/cst-438-p3-g5/sea-animal-discovery/pull/64) (Google web and Android)

> This ADR was written after the decision, from the code and PR history.

---

## Context

The web and Android clients both need to call protected endpoints. OAuth client secrets cannot
be shipped in an Expo bundle, because every `EXPO_PUBLIC_*` value is public. The course asks
for direct provider integration rather than an authentication broker. The API is a single
Spring Boot service on Render's free plan with no session store.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| Client completes OAuth and sends the provider access token on every call | No app tokens | Provider tokens leave the provider; the API would re-check them with GitHub/Google on every request |
| Authentication broker (for example Supabase Auth or Auth0) | Less code | Reduced rubric credit; another service to configure |
| Client gets a code (Authorization Code + PKCE); the API exchanges it with the server-held secret and returns its own HS256 JWT | Secrets stay on the API; stateless validation | The team owns the token signing key and its rotation |

## Decision

Clients use Authorization Code with S256 PKCE: GitHub and Google on web through
`expo-auth-session`, and Google on Android through the native SDK's server auth code. They send
the code (and the PKCE verifier) to `POST /auth/github`, `/auth/google`, or `/auth/google/native`.
The API checks the redirect URI against an allowlist, exchanges the code, and issues a one-hour
HS256 JWT (issuer `tidepool-api`, subject = app user UUID). The client keeps the JWT in memory
only. Spring's resource server checks signature, issuer, and expiry on every request.

## Consequences

- **Good:** No provider token or secret reaches the client or the database. Validation needs no
  database call. `JWT_SECRET` must be at least 32 bytes or the API fails to start.
- **Bad:** Signing out does not revoke a token before it expires. A reload signs the user out,
  because the token is not persisted. Rotating `JWT_SECRET` signs everyone out (see the runbook).
- **Follow-up:** Admin authorization deliberately does not trust a role claim in this token; see
  [ADR-0004](0004-admin-role-checked-in-database.md).
