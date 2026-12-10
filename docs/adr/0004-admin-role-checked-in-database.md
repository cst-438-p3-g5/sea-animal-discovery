# ADR-0004: Store the admin role in the database and check it on every admin request

**Status:** Accepted
**Date:** Decided 2026-12-04 (#74 merged); recorded 2026-12-09
**Deciders:** Athien (@acamberos1), reviewed by Anthony (@anthonyduenez) and Caleb (@caleb-stark)
**Supersedes:** none
**Related PR(s):** [#74](https://github.com/cst-438-p3-g5/sea-animal-discovery/pull/74) (merge `e647778`), [#75](https://github.com/cst-438-p3-g5/sea-animal-discovery/pull/75) (admin management, merge `cca6392`, release `v0.5.0`)

> This ADR was written after the decision, from the code and PR history.

---

## Context

PRD-7 (issues #13 and #24) needs an administrator who can list users, view their sightings, and
delete a sighting or a user. Tokens from [ADR-0003](0003-api-issued-jwt-after-server-side-code-exchange.md)
are valid for one hour and cannot be revoked. The team wanted a demoted or deleted admin to lose
access at once, and wanted no API endpoint that can grant the role.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| Put a `role` claim in the JWT | No database read per admin request | A demoted admin keeps access until the token expires |
| `app_user.role` column, read on each admin request | Changes apply on the next request; easy to audit in SQL | One extra query per admin call |
| Allowlist of admin emails in configuration | No schema change | Needs a redeploy to change; email is not the identity key ([ADR-0002](0002-provider-neutral-identity.md)) |

## Decision

We will store `role` in `app_user` (`'user'` or `'admin'`, default `'user'`, with a CHECK
constraint). `AdminGuard.require` reads it from the database before every admin action and
returns `403` Problem Details (`/problems/forbidden`) for anyone else. Admins are promoted only
by SQL run by the database owner, as described in the runbook.

## Consequences

- **Good:** Demotion and account deletion take effect on the next request. No endpoint can
  escalate privileges. `AdminApiIntegrationTests` cover 401, 403, and admin success paths.
- **Bad:** The first admin has to be promoted by hand in Supabase. `GET /users/me` does not
  return the role, so the client finds out it is not an admin from the 403.
- **Follow-up:** None.
