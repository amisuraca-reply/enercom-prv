# Wott Reserved Area

Customer reserved area for **web, Android and iOS**, built from a single codebase.

## Overview

| Layer | Technology |
| ----- | ---------- |
| App (web / Android / iOS) | Expo SDK 57, React Native, Expo Router (file-based routing), TypeScript |
| Backend (BFF) | Azure Functions v4, Node.js, TypeScript (`/api`) |
| Identity | Customer IAM REST API, reached **only** through the backend |
| Web hosting | Azure Static Web Apps (static export + managed Functions under `/api`) |
| CI/CD | Azure DevOps Pipelines (`azure-pipelines.yml`) |

The app never calls the IAM directly. It calls our backend (`/api/*`), which forwards requests to the IAM, normalizes errors to `{ "error": "<message>" }` and exposes app-specific endpoints such as `get-profile`.

**Authentication in short**
- Login returns an access token (JWT, 30 minutes) and a refresh token. Registration is not handled by this app. They are stored in secure storage: Keychain/Keystore on mobile, `localStorage` on web.
- Business calls send the token in the `X-Auth-Token` header. Azure Static Web Apps overwrites `Authorization` on managed functions, so we can't use it.
- The token is refreshed shortly before it expires, and once on a `401`. The IAM rotates both tokens on every refresh and **closes every session of the user if a refresh token is reused**, so refreshes are strictly serialized (also across browser tabs).

## Conventions

- **Naming**
  - Variables and functions: `camelCase` (`userName`, never `UserName`).
  - Constants: `UPPER_SNAKE_CASE` (`IAM_CLIENT_ID`).
  - React components and TypeScript types: `PascalCase`.
  - ESLint enforces these rules (`npm run lint`). Object keys are exempt because they mirror external contracts.
- **Comments:** English and short. User-facing strings are in Italian.
- **Dependencies:** add packages with `npx expo install <package>` (dev dependencies: `npx expo install <package> -- --save-dev`) so versions match the Expo SDK.
- **Routes stay thin:** files in `src/app/` only re-export screens from `src/features/`.
- **HTTP clients:** business API calls go through `apiClient`; `publicClient` is reserved for authentication endpoints.
- **Contract first:** request/response types live in `api/src/contracts/` and are shared by the app and the backend. Change them there first.
- **Design tokens:** use the tokens in `src/shared/theme` (`COLORS`, `SPACING`, `RADIUS`, `FONT_SIZE`) instead of literal values.
- **Before pushing:** `npm run lint` and `npm run typecheck` must pass.

## Branching strategy

Three permanent branches, each deployed to its own Static Web App. **Each piece of work is promoted on its own**: a work branch starts from `main` and is merged into `dev`, then into `test`; a `release/*` branch, created from `main`, collects the work branches validated on test and is the only way into `main` (besides hotfixes). `dev` and `test` never merge into each other, so a feature that isn't ready never blocks the others.

| Branch | Role | Azure Static Web App | Who completes PRs | Receives code from |
| ------ | ---- | -------------------- | ----------------- | ------------------ |
| `main` | Production (default branch) | `Prod-AreaRiservata-WebApp` | Release manager / tech lead | `release/*` or `hotfix/*` only |
| `test` | QA, UAT, demos | `Test-AreaRiservata-WebApp` | Tech lead | Work branches, `hotfix/*`, `main` (sync) |
| `dev` | Integration | `Dev-AreaRiservata-WebApp` | Any developer, after review | Work branches, `hotfix/*`, `main` (sync) |

No direct pushes to `main`, `test` or `dev`: everything goes through a pull request, and completing it deploys the branch to its Static Web App. Every PR is completed with **Merge (no fast-forward)**, never squash or rebase, so the same commits reach `dev`, `test` and `main`.

### Day-to-day flow

1. Create the work branch **from `main`**:
   ```bash
   git fetch origin && git switch -c feature/PRJ-123-login-sso origin/main
   ```
2. Open a PR `feature/PRJ-123-login-sso` → `dev`. After review and a green pipeline, complete it with **Merge (no fast-forward)** and **don't** delete the source branch: it still has to reach `test` and `main`. The pipeline deploys to `Dev-AreaRiservata-WebApp`.
3. When the work is ready for QA, open a second PR from the **same branch** → `test`, completed the same way. The pipeline deploys to `Test-AreaRiservata-WebApp`.
4. Bugs found on dev or test are fixed on the same work branch, which is merged again into `dev` and `test`.
5. **Release:** create `release/<version>` from `main`, merge into it the work branches validated on test, and open the PR `release/<version>` → `main`, completed with **Merge (no fast-forward)**. The pipeline deploys to `Prod-AreaRiservata-WebApp`. Then tag the merge commit and delete the released work branches:
   ```bash
   git fetch origin
   git switch -c release/1.4.0 origin/main
   git merge --no-ff origin/feature/PRJ-123-login-sso
   git merge --no-ff origin/fix/PRJ-210-totale-carrello
   git push -u origin release/1.4.0
   # after the PR into main is completed:
   git fetch origin main && git tag -a v1.4.0 origin/main -m "Release v1.4.0" && git push origin v1.4.0
   ```
6. **Sync:** after each release open the PRs `main` → `dev` and `main` → `test` (Merge, no fast-forward), so both start again from production.

**Never merge `dev` or `test` into a work branch** (`git merge dev`, "update from dev"): the branch would carry other people's unreleased work to test and production. The PR check blocks it. If a PR into `dev` has conflicts, resolve them on a temporary branch created from `dev` (`git switch -c merge/PRJ-123-dev origin/dev && git merge --no-ff origin/feature/PRJ-123-login-sso`), and open the PR from that branch into `dev`; the work branch stays clean. Work branches may instead be updated from `main` at any time.

**Dropping a feature** already merged into `dev`/`test`: revert its merge commit there (`git revert -m 1 <merge-commit>` on a `fix/...` branch, PR into `dev`/`test`) and simply leave it out of the release.

**Hotfix:** branch `hotfix/PRJ-456-<description>` from `main`, PR towards `main` (1 approval + green pipeline), patch tag (`v1.4.1`). Then sync `main` → `test` and `main` → `dev`.

### Deploying another branch to Dev or Test

`Dev-AreaRiservata-WebApp` and `Test-AreaRiservata-WebApp` can also run a branch other than `dev`/`test`, e.g. to show a feature before it is merged:

1. **Pipelines → Wott.ReservedArea → Run pipeline**.
2. In **Branch/tag** pick the branch (e.g. `feature/PRJ-123-login-sso`).
3. Set **Target environment** to `dev` or `test`, then **Run**.

The resource keeps that branch until the next deploy: the next completed PR into `dev`/`test` (or another manual run) puts the permanent branch back. Production can't be targeted manually: it is deployed only from `main`.

### Branch names

`<type>/<TICKET-ID>-<short-description>`, lowercase with dashes, at most 50 characters, one topic per branch. Work branches live until their release.

| Prefix | Use for | From | PR towards | Example |
| ------ | ------- | ---- | ---------- | ------- |
| `feature/` | New functionality | `main` | `dev`, then `test` | `feature/PRJ-123-login-sso` |
| `fix/` | Bug found in development or test | `main` | `dev`, then `test` | `fix/PRJ-210-totale-carrello` |
| `hotfix/` | Urgent production bug | `main` | `main` (then sync) | `hotfix/PRJ-456-crash-checkout` |
| `refactor/` | Code reorganization, same behavior | `main` | `dev`, then `test` | `refactor/PRJ-300-servizio-ordini` |
| `chore/` | Dependencies, configuration, build, CI | `main` | `dev`, then `test` | `chore/aggiorna-node-22` |
| `docs/` | Documentation only | `main` | `dev`, then `test` | `docs/readme-setup-locale` |
| `tests/` | Tests only | `main` | `dev`, then `test` | `tests/PRJ-150-e2e-checkout` |
| `release/` | Validated work branches for production | `main` | `main` | `release/1.4.0` |
| `merge/` | Temporary: resolve conflicts of a work branch with `dev` or `test` | `dev` or `test` | the same branch | `merge/PRJ-123-dev` |

The ticket ID is required for `feature/`, `fix/` and `hotfix/`, optional for `chore/` and `docs/`. `dev/` and `test/` can't be used as prefixes: git can't have both a `test` branch and `test/...` branches.

### Pull requests

- **Title:** [Conventional Commits](https://www.conventionalcommits.org/), `type(scope): description`, e.g. `feat(auth): login con SSO`. It becomes the merge commit message. Releases: `chore(release): v1.4.0`; syncs: `chore(release): sync main into dev`.
- **Description:** what changes, why, how to test, screenshots for UI changes, link to the ticket. The templates in `.azuredevops/` pre-fill it (a specific one for PRs into `test` and `main`).
- **Size:** under ~400 changed lines; split bigger PRs or explain why.
- **Draft** until ready. Reviewers answer within one working day and prefix optional comments with `nit:`. Authors never approve their own PR.

**Pipeline checks on every PR** (`azure-pipelines.yml`, `scripts/ci/check-pull-request.sh`): lint, type-check of app and API, branch name, allowed source → target (work branches into `dev`/`test`, only `release/*` or `hotfix/*` into `main`), history (no integration commits of `dev` or `test` in the source) and PR title. Run the PR check locally with:
```bash
git fetch origin
bash scripts/ci/check-pull-request.sh feature/PRJ-123-login-sso dev "feat(auth): login con SSO" feature/PRJ-123-login-sso
```

| Requirement | PR → `dev` | PR → `test` | PR → `main` |
| ----------- | -------------- | -------------- | ----------- |
| Minimum approvals | 1 | 1 (tech lead) | 2 (1 from the required reviewers) |
| Merge type | Merge (no fast-forward) | Merge (no fast-forward) | Merge (no fast-forward) + tag |
| Green pipeline, comments resolved, votes reset on new pushes | Yes | Yes | Yes |

### Azure DevOps setup (one-time)

The repository is on Azure Repos, so the rules are configured with branch policies instead of GitHub rulesets.

1. **Create the branches** `dev` and `test` from `main` (**Repos → Branches → New branch**).
2. **Default branch:** `main` (**Project settings → Repositories → Wott.ReservedArea → Branches →** `main` **→ ⋯ → Set as default branch**), so clones and new branches start from production.
3. **Branch policies** on `dev`, `test` and `main` (**Repos → Branches → ⋯ → Branch policies**):

   | Policy | `dev` | `test` | `main` |
   | ------ | --------- | --------- | ------ |
   | Require a minimum number of reviewers | 1 | 1 | 2 |
   | Allow requestors to approve their own changes | Off | Off | Off |
   | When new changes are pushed | Reset all approval votes | Reset all approval votes | Reset all approval votes |
   | Check for comment resolution | Required | Required | Required |
   | Limit merge types | Basic merge (no fast-forward) | Basic merge (no fast-forward) | Basic merge (no fast-forward) |
   | Build validation (this pipeline, Automatic, expire immediately when the target updates) | Required | Required | Required |
   | Automatically included reviewers | Optional | Tech lead, required | Code owners, required (see below) |

   A policy on a branch also blocks direct pushes to it. Build validation with **Immediately when** `<branch>` **is updated** replaces "branch must be up to date".
4. **Code owners:** Azure Repos has no `CODEOWNERS` file. Use **Automatically included reviewers** with path filters on `main` for the critical areas, e.g. `/src/core/auth/*; /api/src/functions/auth.ts; /api/src/services/*; /azure-pipelines.yml; /staticwebapp.config.json`.
5. **Bypass:** in **Repos → Branches →** `main` **→ ⋯ → Branch security**, grant **Bypass policies when completing pull requests** only to the release manager (documented hotfixes). Deny **Force push** and **Delete** to everyone on the three branches.
6. **Deployment tokens:** each Static Web App has its own token (**Azure portal → resource → Manage deployment token**). Add them as secret pipeline variables (**Pipelines → Wott.ReservedArea → Edit → Variables**, tick **Keep this value secret**): `deployment_token` (Dev), `swa_token_test`, `swa_token_prod` (see [Static Web App resources](#static-web-app-resources)).
7. **Pipeline environments:** the first run creates the Azure DevOps environments `dev`, `test` and `prod` (**Pipelines → Environments**); if the run waits for permission, click **Permit** on each. To require a manual approval before production, add **Approvals and checks → Approvals** to `prod`.
8. **Promotion rules** (work branches into `dev`/`test`, only `release/*` and `hotfix/*` into `main`, no `dev`/`test` history in the source): enforced by the required build validation on the three branches (`scripts/ci/check-pull-request.sh`).

## Running locally

The commands below are for Windows (PowerShell). On macOS/Linux use [nvm](https://github.com/nvm-sh/nvm), `brew`, and `cp` instead of `Copy-Item`.

### 1. Install the tools (once per machine)

| Tool | Why | Install |
| ---- | --- | ------- |
| Git | Clone the repository | `winget install Git.Git` |
| nvm-windows | Manages Node.js versions | `winget install CoreyButler.NVMforWindows` |
| Node.js 22 | Runs the app tooling and the backend | `nvm install 22` then `nvm use 22` (the version is also in `.nvmrc`) |
| Azure Functions Core Tools v4 | Runs the backend locally (`func`) | `winget install Microsoft.Azure.FunctionsCoreTools` |
| Static Web Apps CLI (optional) | Reproduces the production routing (`/api` on the same origin) | `npm install -g @azure/static-web-apps-cli` |
| Android Studio (optional) | Android emulator | [developer.android.com/studio](https://developer.android.com/studio) |
| Xcode (optional, macOS only) | iOS simulator | Mac App Store |

Open a **new terminal** after installing, so `node`, `npm` and `func` are on the `PATH`. Check with:

```powershell
node -v      # v22.x
func --version
```

> Installing Core Tools with winget is recommended. With `npm install -g azure-functions-core-tools@4` the `func` command is installed per Node version, in a folder that nvm-windows doesn't add to the `PATH`.

### 2. Set up Visual Studio Code

Open the repository folder. VS Code will offer to install the recommended extensions (`.vscode/extensions.json`); accept, or install them from the Extensions view:

| Extension | ID | Purpose |
| --------- | -- | ------- |
| ESLint | `dbaeumer.vscode-eslint` | Lint and naming-rule errors inline, auto-fix on save |
| Expo Tools | `expo.vscode-expo-tools` | Autocomplete and validation for `app.json`, Expo debugging |
| Azure Functions | `ms-azuretools.vscode-azurefunctions` | Run, debug and deploy the Functions in `api/` |
| Azure Static Web Apps | `ms-azuretools.vscode-azurestaticwebapps` | Manage the Static Web App resource |
| Azure Pipelines | `ms-azure-devops.azure-pipelines` | Syntax support for `azure-pipelines.yml` |

The workspace settings (`.vscode/settings.json`) use the project's TypeScript version and apply ESLint fixes on save.

### 3. Install dependencies

```powershell
npm install
cd api
npm install
cd ..
```

### 4. Configure the environment

**Backend:** create `api/local.settings.json` from the example and set `IAM_API_URL` (ask the team for the value):

```powershell
Copy-Item api/local.settings.json.example api/local.settings.json
```

`IAM_API_URL` is the IAM base URL. The host also selects the IAM tenant, so every environment has its own value.

**App:** create `.env.local` and set `EXPO_PUBLIC_API_URL`, the address where the app finds **our backend**:

```powershell
Copy-Item .env.example .env.local
```

| Scenario | `EXPO_PUBLIC_API_URL` |
| -------- | --------------------- |
| Web, backend started separately (step 5) | `http://localhost:7071` |
| Web through the SWA CLI | leave empty (same-origin `/api`) |
| Android emulator | `http://10.0.2.2:7071` |
| Physical device / iOS simulator | `http://<your-LAN-IP>:7071` |

> Never put the IAM address or any secret in `.env.local`: every `EXPO_PUBLIC_*` variable is bundled into the app and readable by anyone. Neither file is committed.

### 5. Start the project

Use two terminals:

```powershell
# Terminal 1: backend on http://localhost:7071
cd api
npm start
```

```powershell
# Terminal 2: app on http://localhost:8081 (web)
npm run web
```

Open http://localhost:8081. You land on the login page. Sign in with an account on the IAM environment that `IAM_API_URL` points to.

**Alternative (single command, production-like routing):** set `EXPO_PUBLIC_API_URL` to empty, then:

```powershell
swa start http://localhost:8081 --api-location ./api --run "npm run web"   # open http://localhost:4280
```

Restart the Expo server after changing `.env.local`.

### Troubleshooting

- **`func` is not recognized:** install Core Tools with winget (step 1) and open a new terminal.
- **`Worker was unable to load entry point "dist/functions/*.js": Found zero files matching the supplied pattern`:** the backend is TypeScript and `api/dist/` (git-ignored) hasn't been compiled. Start it with `npm start` inside `api/`, which builds first, not with `func start` alone (or run `npm run build` before `func start`). In VS Code, use **Run and Debug → Debug API (Azure Functions)** (F5), which installs, builds and starts the host.
- **Login fails with a network error:** check that the backend is running on port 7071 and that `EXPO_PUBLIC_API_URL` is correct, then restart `npm run web`.
- **"Servizio di autenticazione aziendale momentaneamente non disponibile":** the backend can't reach the IAM. Check `IAM_API_URL` in `api/local.settings.json`.
- **Stale bundle or odd cache errors:** `npx expo start --web --clear`.

## Commands

### npm scripts

| Location | Command | What it does |
| -------- | ------- | ------------ |
| root | `npm start` | Starts the Expo dev server; press `w` (web), `a` (Android), `i` (iOS) |
| root | `npm run web` | Starts the dev server and opens the web app on http://localhost:8081 |
| root | `npm run android` | Starts the dev server and opens the app on an Android emulator or device |
| root | `npm run ios` | Starts the dev server and opens the app on the iOS simulator (macOS only) |
| root | `npm run build` | Exports the web app as static files to `dist/` (what gets deployed) |
| root | `npm run lint` | Runs ESLint, including the naming conventions |
| root | `npm run typecheck` | Type-checks the app with TypeScript |
| `api` | `npm start` | Cleans, compiles and starts the Functions on http://localhost:7071 |
| `api` | `npm run build` | Compiles the Functions to `api/dist/` |
| `api` | `npm run watch` | Recompiles the Functions on every change (use with `func start` in another terminal) |
| `api` | `npm run typecheck` | Type-checks the backend |
| `api` | `npm run clean` | Deletes `api/dist/` |

### Other useful commands

| Command | What it does |
| ------- | ------------ |
| `npx expo install <package>` | Adds a dependency with the version compatible with the Expo SDK |
| `npx expo install --fix` | Realigns dependency versions to the Expo SDK |
| `npx expo-doctor` | Checks the project for configuration and dependency problems |
| `npx expo start --clear` | Starts the dev server with an empty bundler cache |
| `npx expo run:android` / `npx expo run:ios` | Builds and runs a native development build (needed for native libraries not in Expo Go) |
| `swa start http://localhost:8081 --api-location ./api --run "npm run web"` | Runs app and backend behind one origin, like production |
| `func start` (in `api/`) | Starts the Functions host without rebuilding |
| `nvm use 22` | Switches to the project's Node.js version |

## Project structure

```text
├── api/                          # Azure Functions (BFF)
│   ├── host.json
│   └── src/
│       ├── contracts/            # HTTP contract shared with the app (types, header names)
│       ├── functions/            # HTTP triggers by context: auth.ts, profile.ts
│       ├── services/             # External systems (iamClient.ts)
│       ├── shared/               # HTTP/error helpers, JWT claim reading
│       └── config.ts             # App settings validation
├── public/                       # Web static files and index.html template
├── src/
│   ├── app/                      # Expo Router routes (thin files only)
│   │   ├── _layout.tsx           # Providers + guest/authenticated route guards
│   │   ├── login.tsx
│   │   └── (app)/                # Authenticated area (dashboard, ...)
│   ├── core/                     # Infrastructure, no UI
│   │   ├── api/                  # publicClient, apiClient (token + refresh), error helpers
│   │   ├── auth/                 # Session store, auth service, refresh lock
│   │   ├── config/               # Environment values
│   │   └── storage/              # Secure storage (native / web implementations)
│   ├── features/                 # Business areas: screens, components, hooks, API calls
│   │   ├── auth/
│   │   ├── dashboard/
│   │   └── profile/
│   └── shared/                   # Reusable UI components and theme tokens
├── app.json                      # Expo configuration
├── .azuredevops/                 # Pull request templates (default, into test, into main)
├── scripts/ci/                   # Pipeline checks (branch name, promotion, PR title)
├── azure-pipelines.yml           # CI/CD: validation + deploy per branch
├── eslint.config.js
├── metro.config.js
├── staticwebapp.config.json      # SWA routing, caching and security headers
└── tsconfig.json                 # Aliases: @/* -> src/*, @contracts/* -> api/src/contracts/*
```

### Adding a feature

1. Add request/response types to `api/src/contracts/`.
2. Add the backend endpoint in `api/src/functions/`. Put external calls in `api/src/services/`.
3. Create `src/features/<name>/` with the API call (via `apiClient`), hooks and screens.
4. Add a thin route file under `src/app/(app)/` if the feature needs its own page.

## Platform-specific code

Web and mobile (iOS/Android) can differ in layout and features without affecting each other. Each platform build only includes the code meant for it: for example, the web bundle contains the `localStorage` token storage and never the native `SecureStore` one.

### How to separate platforms

1. **Platform file extensions.** Files with the same name and a platform extension; imports omit the extension and each build picks its own file:
   ```text
   DashboardScreen.tsx          # default (shared, or the fallback)
   DashboardScreen.web.tsx      # web only
   DashboardScreen.native.tsx   # iOS + Android
   DashboardScreen.ios.tsx      # iOS only
   DashboardScreen.android.tsx  # Android only
   ```
   Editing a `.native.tsx` file never changes the web app, and vice versa. Use this for screens or components that look or behave differently.
2. **`Platform.OS` / `Platform.select`.** For small differences inside one file, such as a style or an option.
3. **Navigation.** Expo Router supports the same extensions for route and layout files. For example, `src/app/(app)/_layout.tsx` can render a bottom tab bar on mobile while `_layout.web.tsx` renders a sidebar. A route or layout must always have a platform-agnostic file (without extension) as the default.
4. **Mobile-only features** (push notifications, biometrics, camera, ...). Import native libraries only from `.native.tsx` / `.ios.tsx` / `.android.tsx` files so they never reach the web build. A screen that exists only on mobile can have a `.web.tsx` version that redirects elsewhere.

Example already in the project: `src/core/storage/secureStorage.ts` (native, Keychain/Keystore) and `secureStorage.web.ts` (web, `localStorage`).

### What stays shared

- **`src/core/`:** session, token refresh, HTTP clients, configuration. A change here affects every platform unless it's split with platform files.
- **`src/shared/`:** theme tokens and base UI components.
- **Backend (`api/`) and HTTP contract (`api/src/contracts/`):** one API for every platform.

### Releases are independent

- **Web:** updated when changes are merged into `main` (Static Web App deployment).
- **iOS/Android:** updated only when a new build is published to the stores (EAS, not configured yet).

A mobile-only change doesn't touch the website, and vice versa. Backend changes affect all platforms at once, so keep the API backward compatible with app versions already installed on users' devices.

## Working on the web

- **Run:** the closest setup to production is the SWA CLI, which serves the app and proxies `/api` to the Functions:
  ```bash
  swa start http://localhost:8081 --api-location ./api --run "npm run web"   # http://localhost:4280
  ```
- **Web-only code:** use a `.web.ts` / `.web.tsx` file next to the native one (see `src/core/storage/secureStorage.web.ts`), or `Platform.OS === 'web'` for small differences. Browser APIs (`window`, `localStorage`, `navigator`) must only appear in `.web.*` files.
- **Layout:** screens should adapt to wide viewports. Use `maxWidth` containers as the login and dashboard cards do.
- **Build:** `npm run build` produces a static single-page app in `dist/`. The HTML template is `public/index.html`.
- **Routing and headers:** `staticwebapp.config.json` rewrites unknown paths to `index.html`, caches hashed bundles (`/_expo/static/*`) for a year and sets security headers.
- **Deploy:** every push to `dev`, `test` or `main` (a completed PR) runs `azure-pipelines.yml`: a **Validate** stage (lint, type-check) and a **Deploy** stage. Oryx runs `npm run build` at the root (web export) and in `api/` (TypeScript build), then deploys both to the Static Web App of that branch (see below).
  - Each Static Web App has its own deployment token: pipeline variables `deployment_token` (Dev), `swa_token_test`, `swa_token_prod`.
  - `EXPO_PUBLIC_*` values are inlined in the bundle when Oryx builds it, so `.env.local` doesn't reach the pipeline: the Sanity settings are the `variables` at the top of `azure-pipelines.yml`, passed to each deploy task through `env`. Add new `EXPO_PUBLIC_*` settings there too.
  - Everything runs on Node 22: the managed Functions are pinned with `platform.apiRuntime: "node:22"` in `staticwebapp.config.json`, the highest version Azure documents for Static Web Apps managed functions.
  - `IAM_API_URL` must be set in the application settings of each Static Web App.
- **Multiple tabs:** tabs share the session. Token refreshes are coordinated through the Web Locks API (`src/core/auth/refreshLock.web.ts`). Don't bypass `authService` to refresh tokens.

### Static Web App resources

Each permanent branch has its own Static Web App (resource group `RG-ENERCOM-AREARISERVATA`, Standard plan), each with its own deployment token and application settings:

| Pipeline run | Static Web App | Public URL | Token variable |
| ------------ | -------------- | ---------- | -------------- |
| Completed PR into `main` | `Prod-AreaRiservata-WebApp` | `https://reservedarea.wott.it` | `swa_token_prod` |
| Completed PR into `test` | `Test-AreaRiservata-WebApp` | `https://staging-reservedarea.wott.it` | `swa_token_test` |
| Completed PR into `dev` | `Dev-AreaRiservata-WebApp` | `https://develop-reservedarea.wott.it` | `deployment_token` |
| Manual run, **Target environment** `dev`/`test` | Dev / Test, with the chosen branch | as above | as above |

Pull request runs only validate, they don't deploy.

**One-time setup (Azure DevOps):** Azure Repos doesn't support `pr:` triggers in YAML, so PR runs must come from the **Build validation** branch policy on `dev`, `test` and `main` (see [Azure DevOps setup](#azure-devops-setup-one-time)).

**Application settings:** each Static Web App has its own settings (`IAM_API_URL`, which also selects the IAM tenant). Set them in **Static Web App → Environment variables** on every resource before its first deploy.

#### Network access

Each Static Web App is reachable only through its **private endpoint**. The environments are published by the Application Gateway with WAF `DigitalBrand-WAF` (`rg-enercom-infrastruttura`) under a `*.wott.it` domain:

- Opening a `*.azurestaticapps.net` URL directly returns **403 Forbidden**. That's expected: use the `wott.it` domain.
- The gateway sends each domain to the private endpoint of its Static Web App, with the custom domain as host header.
- The `wott.it` DNS zone is managed on Aruba, not on Azure: every domain needs its own A record pointing to the gateway public IP (`72.146.132.96`).

**Adding an environment** (done by the infrastructure team): on the gateway, add an HTTPS listener with the `wott_it_2026` certificate, a backend setting (HTTPS 443) and a health probe on the Static Web App host, and a routing rule to its backend pool; then add the A record on Aruba.

## Working on iOS and Android

- **Run in development:**
  - `npm run android` opens an Android emulator or a connected device (requires Android Studio).
  - `npm run ios` opens the iOS simulator (macOS with Xcode only).
  - On a physical device, scan the QR code printed by `npm start` with **Expo Go**. The current dependencies are all included in Expo Go.
- **Backend URL:** native apps can't use a relative `/api`, so `EXPO_PUBLIC_API_URL` must be absolute (see the table above). The device must reach your machine on port 7071, which may need a firewall rule.
- **Native-only code:** use `.native.tsx` / `.ios.tsx` / `.android.tsx` files, or `Platform.select`. Respect safe areas with `SafeAreaView` from `react-native-safe-area-context`.
- **Native libraries:** after adding a library with native code that Expo Go doesn't include, you need a development build:
  ```bash
  npx expo run:android
  npx expo run:ios        # macOS only
  ```
- **`ios/` and `android/`:** these folders are generated (Continuous Native Generation) and git-ignored. Configure native behavior in `app.json` and config plugins, never by editing the generated folders.
- **Store builds (not configured yet):**
  - Builds and store submissions are expected to use [EAS](https://docs.expo.dev/eas/): `npx eas-cli@latest build` and `npx eas-cli@latest submit`. EAS builds iOS in the cloud, so a Mac isn't required.
  - Before the first build, set `ios.bundleIdentifier` and `android.package` in `app.json` and add app icons and a splash screen.
