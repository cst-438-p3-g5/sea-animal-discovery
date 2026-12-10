# CST 438 Project 03 — Sea Animal Discovery

Sea Animal Discovery is a web and mobile app for exploring sea animals and recording sightings. The repo contains an Expo client, a Spring Boot API, and a PostgreSQL database.

- Web app: <https://sea-animal-discovery.onrender.com>
- API: <https://tidepool-api-3dhw.onrender.com> (health check: `/actuator/health`)

## Requirements

- Git
- Docker Desktop or Docker Engine with Compose v2, running (the API tests use Testcontainers)
- Node.js 22 and npm
- Java is not required on the host: the Gradle wrapper downloads a Java 21 toolchain
- Optional: Android Studio and an Android SDK for an Expo development build

## Clone and start the local API

```bash
git clone https://github.com/cst-438-p3-g5/sea-animal-discovery.git
cd sea-animal-discovery
```

macOS/Linux/Git Bash:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Windows Command Prompt:

```cmd
copy .env.example .env
```

Generate a local JWT signing key with the command below, then replace the commented `# JWT_SECRET=` line in `.env` with `JWT_SECRET=` followed by the generated value:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

Start the API and local database:

```bash
docker compose up --build
```

The API listens on <http://localhost:8080>. Check <http://localhost:8080/health> for API availability and <http://localhost:8080/actuator/health> for API and database health. See the [onboarding runbook](docs/runbook.md) for the full setup, API walkthrough, test commands, and issue-report format.

The clone command checks out the repository's default branch. For the class check-in, use the documented default branch and follow the runbook from top to bottom.

## Tests

The API tests use Testcontainers, so Docker must be running:

```bash
cd api
./gradlew check
cd ..
```

On Windows PowerShell, run `.\gradlew.bat check` from `api`.

The app checks use Node.js 22. `npm test` runs the Jest client tests in `app/sea-animal-discovery/tests`:

```bash
cd app/sea-animal-discovery
npm ci
npm test
npx expo lint
npx tsc --noEmit
```

## Run the app

From the repository root, copy the Expo example environment file and start the app:

```bash
cd app/sea-animal-discovery
```

macOS/Linux/Git Bash:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Windows Command Prompt:

```cmd
copy .env.example .env
```

```bash
npm ci
npx expo start
```

Press `w` for web, `a` for Android, or `i` for the iOS simulator on macOS. For real GitHub sign-in, configure the API and Expo OAuth values using the [GitHub sign-in guide](docs/github-sign-in.md). OAuth is not required to start the API or run automated tests.

The local Compose profile seeds a test account and enables a username/password form below GitHub sign-in. Use username `testuser` and password `tidepool123`. This account is for local development only; do not use the `local` profile for a deployed API.

## Documentation

There is no GitHub wiki; `docs/` is the project wiki.

| Topic | Document |
|---|---|
| Product requirements and user stories (PRD-1 to PRD-7) | [docs/prd.md](docs/prd.md) |
| Architecture, hosting, endpoint authorization, and ADRs | [docs/architecture.md](docs/architecture.md) |
| API contract (OpenAPI 3.1) | [docs/openapi.yaml](docs/openapi.yaml) |
| Data model | [docs/erd.md](docs/erd.md) |
| Threat model and security controls | [docs/security.md](docs/security.md) |
| Onboarding, deployment, rollback, and operations | [docs/runbook.md](docs/runbook.md) |
| Production demo guide | [docs/demo.md](docs/demo.md) |
| GitHub and Google sign-in setup | [docs/github-sign-in.md](docs/github-sign-in.md), [docs/google-sign-in.md](docs/google-sign-in.md) |
| Merge captains and team agreement | [docs/captains.md](docs/captains.md), [docs/team_agreement.md](docs/team_agreement.md) |

## Development process

1. Work starts from a GitHub issue that names its PRD story (for example `[PRD-6]`) and lists acceptance criteria.
2. Create a branch from `main` and open a pull request into `main` that links the issue (`resolves #N`).
3. CI must pass: `API tests` (Gradle check with the JaCoCo service coverage gate), `API image build`, `Expo app checks` (Jest, Expo lint, TypeScript), `Web vertical slice` (Playwright with axe), and `Secret scanning` (Gitleaks).
4. Two approving reviews are required. Only the sprint's merge captain or deputy merges ([docs/captains.md](docs/captains.md)). Reviewers respond within the times in the [team agreement](docs/team_agreement.md).
5. The captain tags a release at the end of each sprint and publishes its notes.

## Deployment

Production runs on Render (Expo static web export and the Spring Boot API from `api/Dockerfile`) with a Supabase PostgreSQL database. Service settings live in the Render and Supabase dashboards. Build commands, required environment variable names, health checks, rollback, and secret rotation are in the [runbook](docs/runbook.md#production-deployment-and-verification).
