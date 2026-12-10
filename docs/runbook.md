# Project onboarding runbook

Use this runbook to clone the repository, start the local API and database, run the tests, and record whether onboarding worked on a clean machine. The check-in uses the local PostgreSQL database in Docker; no Supabase or OAuth account is needed.

Before the check-in, a repository maintainer should create the GitHub issue label named `onboarding` (repository **Issues → Labels → New label**). Visitors use it on blocker reports and on the clean-run report.

Production is hosted on Render (Expo static web export and Spring API) with Supabase PostgreSQL. Production service settings are dashboard-managed and are not fully represented in this repository. See the [production demo guide](demo.md) for the short walkthrough.

## Requirements

- Git
- Docker Desktop or Docker Engine with the Compose v2 plugin, running
- Node.js 22 and npm (needed to generate the local JWT secret and run the app checks)
- An internet connection on the first run so Docker, Gradle, and npm can download dependencies

The Gradle wrapper manages the API's Java version. API integration tests use Testcontainers, so Docker must be available even when the Compose stack is stopped.

## Production deployment and verification

### Current production setup

The production URLs and Render dashboard settings below are team-provided deployment details. This repository has no checked-in Render Blueprint or Supabase project configuration, so verify them in the Render and Supabase dashboards before changing a service.

| Component | Current details |
| --- | --- |
| Web | [https://sea-animal-discovery.onrender.com](https://sea-animal-discovery.onrender.com), an Expo web static export hosted on Render |
| API | [https://tidepool-api-3dhw.onrender.com](https://tidepool-api-3dhw.onrender.com), Spring Boot API on Render |
| Database | Supabase PostgreSQL, connected through the API datasource settings |
| Render static-site build command | `npm ci && npx expo export --platform web` |
| Publish directory | `dist` |
| SPA rewrite | Rewrite `/*` to `/index.html` |

The Expo config in `app/sea-animal-discovery/app.json` sets web output to `single`. The API image build definition is `api/Dockerfile`. These repository files do not encode Render service settings or the Supabase project, plan, backup policy, or credentials.

Set only the required variable names in the appropriate service's Render environment. Values belong in the provider dashboard and must not be copied into this runbook, source control, logs, or issue reports.

- Static site build variables: `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_GITHUB_CLIENT_ID`, and `EXPO_PUBLIC_GITHUB_REDIRECT_URI`. These are bundled into the web build; rebuild the static site after changing them. Optional Google client variable names are `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and `EXPO_PUBLIC_GOOGLE_WEB_REDIRECT_URI`; their presence in code does not verify production Google sign-in. Do not enable `EXPO_PUBLIC_ENABLE_TEST_LOGIN` for production.
- API variables: `JWT_SECRET`, `WEB_ORIGIN`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_REDIRECT_URIS`, `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, and optionally `SPRING_DATASOURCE_POOL_SIZE`. Optional Google API variable names are `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URIS`; use them only if the team configures and verifies that flow.

The repository's `.env.example` describes a Supabase Session Pooler connection using port 5432 and SSL. Production datasource settings should match the actual Supabase project and its current connection instructions.

### Deploy and verify

1. Confirm the intended commit passed project checks and record its commit SHA and release tag.
2. In Render, check the API service's environment variable names and datasource configuration without displaying secret values. Deploy the intended API revision and inspect its deploy log for a successful start.
3. Check the static site service's build command, `dist` publish directory, and `/*` → `/index.html` rewrite. Set the public Expo API/auth variables before building; deploy the static export.
4. Check the public endpoints:

   ```bash
   curl -i https://tidepool-api-3dhw.onrender.com/health
   curl -i https://tidepool-api-3dhw.onrender.com/actuator/health
   curl -i https://tidepool-api-3dhw.onrender.com/species
   curl -i https://sea-animal-discovery.onrender.com/
   curl -i https://sea-animal-discovery.onrender.com/species/sp-001
   ```

   In Windows PowerShell, use `curl.exe`.

Expected results:

- `/health` returns HTTP 200 with `{"status":"UP"}`.
- `/actuator/health` returns HTTP 200 with overall status `UP` and `components.db.status` equal to `UP`. The team previously reported this response; recheck it during each deployment rather than treating that earlier observation as current.
- `/species` returns HTTP 200 with a JSON catalog.
- The site root and a direct route such as `/species/sp-001` return the app, including on refresh. The API must also be reachable for live catalog data.
- The team recently reported GitHub sign-in working. Confirm it during preflight before demonstrating it. Do not present Google sign-in as production-verified based only on its presence in source.

### Render logs and request IDs

For API runtime and startup logs, open the API web service in the Render Dashboard and select **Logs**. For build/deploy output, select **Deploys** and open the relevant deployment. Render static sites do not produce runtime logs; inspect their build/deploy logs and use browser developer tools' Network panel for web requests.

Render sends the `Rndr-Id` header with the incoming request to the API and echoes that same ID in the response. The API filter reads the incoming request header and writes the ID to the API application log. Because our team is on Render's free plan, use the API service's **Logs** and search for `request_id`; do not rely on Render's paid HTTP Request Logs.

The API writes one application log entry per request with `request_id`, HTTP method, path without its query string, response status, and duration in milliseconds. It uses the incoming `Rndr-Id` when it is a safe request ID; otherwise it generates a UUID, including for local requests. The request ID is also kept in MDC only while that request is being processed, then removed. The log does not include authorization headers, cookies, query strings, request bodies, or secret values. Never include bearer tokens, authorization codes, cookies, or secret values when sharing logs.

### Release, rollback, and recovery

At least once each sprint, tag the approved release commit using the team's release naming convention. Record the tag, commit SHA, Render web and API deploy identifiers, health-check result, and rollback-rehearsal date. The release tag is planned and rollback rehearsal in progress.

For a bad deployment:

1. Record the affected service, deploy identifier, commit SHA/tag, time, failing check, and any Render request ID. Coordinate a pause in further deploys while the team identifies a compatible known-good revision.
2. In the affected Render service's **Deploys** page, select the prior successful deploy and choose **Rollback**. Roll back the API and static site separately when needed, selecting a compatible pair. Check the service's automatic-deploy state afterward.
3. Recheck Render environment variable names and values in the dashboard, the API health endpoints above, the site root, a direct SPA route, catalog loading, and GitHub sign-in if it is part of the release.
4. Record the selected and resulting deploy IDs, test results, and remaining impact. Review [Render's rollback behavior](https://render.com/docs/rollbacks): static-site rewrite settings are not rolled back with a deploy, so verify `/*` → `/index.html` separately.

A Render rollback changes an application deployment; it does not undo changes or restore data in Supabase. The repository runs SQL initialization on API startup and does not include a database migration/rollback tool. Confirm schema compatibility before rolling back the API.

For the sprint rehearsal, have the release captain select a safe known-good deploy and walk through rollback and health checks. Record the date, services, target deploys, outcome, and follow-up work. Rehearse in a non-production environment if available; coordinate any production rehearsal with the team first.

### Secret rotation

Rotate only through the appropriate provider and Render's protected environment settings. Never put secret values in this file or in logs.

- `JWT_SECRET`: generate and store a new secret of at least 32 bytes, update the API service, and deploy/restart it. Existing app JWTs will no longer validate, so users must sign in again. Verify `/actuator/health` and a fresh GitHub sign-in.
- `GITHUB_CLIENT_SECRET`: rotate it in the GitHub OAuth App settings, update the API service, deploy/restart, then confirm the registered redirect URI and test GitHub sign-in. The web client uses public `GITHUB_CLIENT_ID` and `GITHUB_REDIRECT_URI` settings; rebuild the static site if those public build settings change.
- `SPRING_DATASOURCE_PASSWORD`: coordinate a Supabase database-role password change with the database owner, update the API service to match, then deploy/restart and verify the database health component. Confirm the exact role and pooler setup before rotation.
- If Google credentials are configured, rotate `GOOGLE_CLIENT_SECRET` through the owning Google project and update the API. The Google production flow still needs separate verification before it is described as working.
- `EXPO_PUBLIC_*` values are public client configuration, not secrets. Never place `JWT_SECRET`, OAuth client secrets, or database credentials in an `EXPO_PUBLIC_*` variable.

### Database outage and restore limits

If `/actuator/health` is unhealthy or requests fail:

1. Check Render API application logs around the failure. Search for `request_id` and capture the timestamp, path, status, and duration. Do not include credentials or authorization data.
2. Check Supabase project status and database health/metrics in the Supabase Dashboard. Confirm the project is available and inspect maintenance, pause, quota, or connection-limit notices.
3. Verify that the API environment has the expected datasource variable names and that the datasource URL uses the current Supabase connection method, host, port, database, and required SSL settings. Do not paste or print the password.
4. After Supabase reports recovery or a configuration correction is made, recheck `/actuator/health` until both overall and database status are `UP`. Then verify `/species` and the web catalog. If health remains down, escalate to the service/database owner rather than repeatedly restarting or changing credentials blindly.

This repository does not define a production database restore procedure, and the Supabase plan, enabled backup/PITR options, retention, and last successful restore rehearsal are not represented in source. Before a restore, the database owner must confirm the available restore points, recovery target, expected data loss and downtime, approval, and a tested recovery plan. Review Supabase's [database backup and restore documentation](https://supabase.com/docs/guides/platform/backups) and the current project's **Database → Backups** settings. Where the plan permits it, validate a restore into a separate project before replacing production. A restore can make the project unavailable and discard writes after the selected point; do not initiate one as an unverified outage response.

## Clone and configure

Run these commands from a terminal:

```bash
git clone https://github.com/cst-438-p3-g5/sea-animal-discovery.git
cd sea-animal-discovery
cp .env.example .env
```

In Windows PowerShell, use `Copy-Item .env.example .env` for the last command.

Generate a local signing key:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

Replace the `# JWT_SECRET=` line in the root `.env` with `JWT_SECRET=` followed by the generated value. Keep `.env` private and untracked. The local Compose database defaults are already configured in `compose.yml`.

## Start and check the API

Start PostgreSQL and the API from the repository root:

```bash
docker compose up --build
```

On API startup, Spring runs `api/src/main/resources/schema.sql` and then `api/src/main/resources/data.sql`. The schema creates or updates the tables, and the seed file inserts the 10 sample species (`sp-001` through `sp-010`). You do not need to paste seed SQL into PostgreSQL or run a separate seed command.

The seed inserts check whether each species ID already exists, so restarting the API is safe and adds newly defined IDs without duplicating existing rows. If you edit an existing species entry in `data.sql`, the startup seed will not overwrite that database row. To inspect the seed records in the local Compose database, open another terminal at the repository root and run:

```bash
docker compose exec db psql -U project03 -d project03 -c "SELECT id, common_name FROM species ORDER BY id;"
```

This command uses the default local database name and user from `compose.yml`; adjust them if you changed the `POSTGRES_DB` or `POSTGRES_USER` values in `.env`. A fresh database should show 10 rows. To add a sample species, add an insert to `api/src/main/resources/data.sql` with a new unique ID and restart the API. Existing database data persists across `docker compose down`; do not use `docker compose down -v` just to rerun seeds, because `-v` deletes the local database volume, including user and sighting data.

Wait for the API container to start. In another terminal, run these checks:

The commands below use `curl`; in Windows PowerShell, use `curl.exe`.

```bash
docker compose ps
curl -i http://localhost:8080/health
curl -i http://localhost:8080/actuator/health
curl -i http://localhost:8080/species
curl -i http://localhost:8080/species/sp-001
curl -i http://localhost:8080/users/me
```

Expected results:

- `/health` returns HTTP 200 and `{"status":"UP"}`.
- `/actuator/health` returns HTTP 200 with status `UP`; its `db` component confirms the API can reach PostgreSQL.
- `/species` returns HTTP 200 with the seeded catalog (10 species).
- `/species/sp-001` returns the Ochre sea star profile.
- `/users/me` returns HTTP 401 without a bearer token. This is expected and confirms the profile route requires authentication.

The API provides health checks, the public species catalog, GitHub and Google sign-in exchanges, profile and account routes under `/users/me`, sighting routes under `/sightings`, and admin routes under `/admin`. See [`openapi.yaml`](openapi.yaml) for the full contract and the [architecture](architecture.md#endpoints-and-authorization) page for who can call each route. The local Compose profile also enables `POST /auth/test` and seeds a test account. The Expo example environment enables a username/password form below GitHub sign-in; use username `testuser` and password `tidepool123`. This account is local-only. For this onboarding check, health and species endpoints are enough to confirm the API is working. Sign-in credentials are not needed to run the tests.

If a check fails, inspect the service state and logs:

```bash
docker compose ps
docker compose logs --tail=100 api db
```

## Run the test suite

Run API tests and the service coverage check:

```bash
cd api
./gradlew check --no-daemon
```

On Windows PowerShell, use `.\gradlew.bat check --no-daemon` instead of `./gradlew` while in the `api` directory. The API tests use Testcontainers and mock GitHub responses; live OAuth credentials are not required. A successful run ends with `BUILD SUCCESSFUL`.

Return to the repository root before the Expo checks:

```bash
cd ..
```

Run the Expo app checks from the repository root:

```bash
cd app/sea-animal-discovery
npm ci
npm test
npx expo lint
npx tsc --noEmit
```

`npm test` runs the Jest client tests in `tests/` (Expo's `jest-expo` preset) and does not need the API to be running. For an optional browser smoke check, from `app/sea-animal-discovery`, copy `.env.example` to `.env`, run `npm run web -- --port 8081`, and open <http://localhost:8081>. Sign-in needs OAuth configuration; it is not part of this check-in.

## Record the check-in result

Keep a text log of each command and its result. If a step blocks you, file a separate GitHub issue for that problem and apply the `onboarding` label. Include the runbook step, exact command and error text, expected result, your operating system, and Docker version (`docker --version` and `docker compose version`).

If everything works, file one issue labeled `onboarding` saying the run was successful. Include the commands you ran, test results, operating system, and Docker version. If you host, acknowledge each issue filed against this repository before class ends by assigning an owner or replying with a plan.

## Make a user an administrator

New accounts always start with the `user` role, and no API endpoint promotes anyone. An existing administrator or the database owner changes a role directly in PostgreSQL. The person must have signed in at least once so their account exists.

```sql
UPDATE app_user SET role = 'admin' WHERE email = 'person@example.com';
```

Replace `person@example.com` with the email stored on the account, in lowercase. To remove admin access, run the same statement with `role = 'user'`. The change takes effect on the person's next request, because the server reads the role from the database each time. They do not need to sign out.

**Local Docker database.** With the stack running, list the accounts and then promote one:

```bash
docker compose exec db psql -U project03 -d project03 -c "SELECT email, role FROM app_user;"
docker compose exec db psql -U project03 -d project03 -c "UPDATE app_user SET role = 'admin' WHERE email = 'person@example.com';"
```

**Production (Supabase).** Open the project in the Supabase dashboard, go to **SQL Editor**, and run the `UPDATE` statement above. The teammate who owns the Supabase project does this.

## Stop the stack

Stop the foreground `docker compose up` with Ctrl+C, then run:

```bash
docker compose down
```

Do not add `-v` unless you intentionally want to delete the local PostgreSQL data volume.

