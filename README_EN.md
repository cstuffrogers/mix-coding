# 🚀 Mix-Coding System — Quick Start Guide

Get started with the fully automated code development system in 5 minutes.
Designed for non-technical users — integrates the hottest GitHub projects with zero conflicts.

---

## 📦 System Overview

A **three-layer architecture + Scene engine** intelligent development system:

- ✅ **27 automated workflows** (21 Web + 6 Mobile) — code review, security scanning, performance optimization, E2E testing, release deployment, environment setup, engine self-check, UI prompt refinement, and more
- ✅ **Multi-round auto review & fix**: iterate until issues are cleared
- ✅ **AI-driven design**: Open Design integrated (design-system catalogs + design templates + skills + craft principles + device frames + prompt templates) — requires a local clone of `open-design/` (gitignored, not in this repo; used by `/ui-polish` and `/new-project`, which print clone instructions when it is missing)
- ✅ **Frontend polish toolchain**: DaisyUI (35+ themes) + Animal Island UI + Animate.css + Lucide React + Playwright + Impeccable critique (27 anti-AI-pattern rules) + web-design-engineer + ai-friendly-web-design + awesome-design-md (5 brand DESIGN.md: Vercel/Linear/Stripe/Notion/Apple)
- ✅ **5-layer code review**: ESLint + TypeScript + Security Scan + npm audit + AI Semantic + Handler verification (10-pass stub detection)
- ✅ **Database migration review**: scans migration files, detects 8 dangerous patterns (DROP TABLE / NOT NULL without DEFAULT, etc.), blocks high-risk changes
- ✅ **Load testing**: Artillery integration — smoke/load/stress, 3-tier performance gates
- ✅ **Security vulnerability scanning**: ESLint security rules + OWASP Top-10 + npm audit + security headers + build leak detection + dead link detection + open redirect detection + state management audit + ReDoS scanning + log sanitization + CORS check + sensitive file check + supply chain security
- ✅ **External security toolchain**: 33 tools (noleak / seraphim-audit / lychee / pa11y-ci / recheck-cli / log-sanitizer / cors-checker / env-var-leak / prototype-pollution / sensitive-file-check / deprecated-deps / knip / skillspector / aislop / dependency-cruiser / Lighthouse CI / jscpd / size-limit / Stryker / Spectral / markdownlint / codeguardian / critiq / trivy / shellcheck / sqlfluff / bruno / gitleaks / semgrep / commitlint / biome / ruff / hurl) — container/filesystem/IaC security scanning + Git history secret detection + multi-language AST-level SAST + commit format validation + Shell script analysis + SQL lint + API interaction testing + deterministic security rules (1,243 rules, 9 languages) + build leak blocking + dead link detection + log sanitization + CORS config + environment variable leaks + supply chain security + dead code detection + AI skill security + code smell + dependency architecture + performance gates + prototype pollution
- ✅ **Memory system**: 6 memory backends working in concert
- ✅ **Competitive analysis**: OpenDigger data-driven decisions
- ✅ **Zero-conflict architecture**: strict tool isolation and deduplication
- ✅ **AI/Model switching**: switch AI providers via config files — supports Claude, Gemini, Qwen, and more
- ✅ **Karpathy Principles**: enforced Think Before Coding, Simplicity First, and more
- ✅ **jvn Spec-Driven Development**: `/spec` (speckit specify → clarify → plan → tasks) → `/build` spec-driven pipelines, powered by [GitHub Spec-Kit](https://github.com/github/spec-kit) (11 speckit skills) with 5 Agent-enhanced review (PM + Architect + UX + Code Review + Constitutional Validator)

---

## 🏗️ Architecture Overview (Three-Layer)

| Layer | Role | Core Components |
|-------|------|-----------------|
| **Interaction Layer** | User entry, scene selection, confirm/interrupt, result display | [claude-scene CLI](./claude-scene/) |
| **Capability Layer** | Business capability implementation (action handlers) | [executeAction](./claude-scene/src/commands/start.js) |
| **Runtime Layer** | Execution environment, model invocation, tool integration | Scene engine |

👉 [Full Architecture Docs](./ARCHITECTURE.md)

---

## 🛠️ Quick Tools (One-Click)

| Tool | File | Function | Platform |
|------|------|----------|----------|
| **Claude Code Launcher** | [start-claude.bat](./start-claude.bat) / [start-claude.sh](./start-claude.sh) | One-click Claude Code launch | Windows / macOS / Linux |
| **Safe Upgrade** | [upgrade.bat](./upgrade.bat) / [upgrade.sh](./upgrade.sh) | Backup → Check → Upgrade → Verify | Windows / macOS / Linux |

---

## 🚀 Quick Start

### Prerequisites

| Dependency | Notes |
|------------|-------|
| **Node.js** ≥ 18 | Required for CLI tools |
| **Git** | Version control |
| **bash** (built-in on macOS/Linux, Git Bash on Windows) | Shell execution |

### Option 1: Claude Code Integration (Recommended)

**Windows:** Double-click `start-claude.bat`
**macOS/Linux:** Run `./start-claude.sh` in terminal

Then type `/` to see all available commands, use `/ui-polish`, `/bugfix`, etc.

### Option 2: CLI Tool (no specific AI tool required)
```bash
cd claude-scene
node src/index.js list                      # List all scenes
node src/index.js start ui-polish --auto    # Execute workflow
```

---

## 📋 27 Workflow Scenes (602 Steps Total)

> 9 historical features are no longer standalone workflows: `changelog` was merged into `/release` (and `/mobile-release`), log sanitization into `/review`. backup / docker / sbom / loadtest / incident / migration / llm-proxy-audit are registered actions only — no scene step calls them (**unreachable**, tracked as debt; see round 34 in `docs/CHANGELOG.md`).

| Scene | Steps | Description | Command |
|-------|-------|-------------|---------|
| **ui-polish** | 76 | Frontend polish (full conversation mode, Open Design brand library → shape design brief → DaisyUI/Animal Island → icons → animations → micro-interactions → Impeccable full-suite polish (dual-round QC + 3 precision fixes) + Huashu + AI-Friendly + ThreeUI 3D hero) | `/ui-polish` |
| **feature** | 32 | New feature development (CE plan + TDD + multi-Agent review) | `/feature` |
| **bugfix** | 35 | Bug fix (repro → root cause → fix → PR → regression test) | `/bugfix` |
| **review** | 45 | Comprehensive code review (ESLint + TypeScript + Security + AI semantic) + migration/QA/i18n/a11y enhancements | `/review` |
| **refactor** | 30 | Code refactoring (metrics + anti-patterns + incremental refactor + test verification) | `/refactor` |
| **optimize** | 18 | Performance optimization (bottleneck → baseline → anti-patterns → Rust hot-function porting → measure → fix) | `/optimize` |
| **loop** | 18 | Auto iteration loop (unattended: review → fix → verify) | `/loop` |
| **new-project** | 70 | Project from scratch (full conversation mode, Pre-flight design baseline → shape design brief → context gathering → CE plan → Open Design brand library + Impeccable full-suite polish (dual-round QC + 3 precision fixes) + AI-Friendly a11y + review + retention) | `/new-project` |
| **release** | 24 | Release deployment (quality gates + version bump + build + leak check + tag + health check + monitoring) + CHANGELOG enhancement | `/release` |
| **deps** | 17 | Safe dependency updates (scan outdated → update one-by-one → breaking changes check → test) + SBOM enhancement | `/deps` |
| **rollback** | 16 | Emergency rollback (version selection → rollback → build → health check → monitor restoration) | `/rollback` |
| **onboard** | 16 | Dev environment setup (detect language → install deps → configure .env → start dev server) | `/onboard` |
| **cicd** | 12 | CI/CD config (Act + Taskfile local pipeline + GitHub Actions validation) + Docker/backup enhancements | `/cicd` |
| **qa** | 13 | Browser QA verification (git diff → browser test → bug report), also /review enhancement | `/qa` |
| **plan-ceo-review** | 11 | Founder-mode product review (10x analysis + simplify + user value), also /feature enhancement | `/plan-ceo-review` |
| **check** | 8 | Engine self-check: dead actions / unimplemented gates / stubbed handlers (never rewrites engine source) | `/check` |
| **fanout** | 10 | Parallel orchestration: worktree-per-agent + sub-agent parallel + candidate diff comparison + branch board | `/fanout` |
| **plan** | 10 | Manus-style persistent planning (session recovery + SHA256 attestation + multi-stage tracking) | `/plan` |
| **spec** | 10 | Spec-Driven development (requirement → create feature → user stories/acceptance criteria → interaction & states → optional clarify → spec landing gate; output `specs/NNN-*/spec.md`) | `/spec` |
| **setup** | 14 | Test/monitoring infra setup (interactive: E2E with MSW + Supertest + Schemathesis / site monitoring with Upptime + GitHub Actions) | `/setup` |
| **update** | 10 | System resource update (scan MCP/Skill/CLI/npm → conflict detection → patch/minor auto-update → major pending confirmation → date-stamped log) | `/update` |
| **mobile-audit** | 24 | App security audit (MobSF + mobsfscan + Bearer PII/GDPR + DependencyCheck CVE + OWASP MASVS + 5-layer gates) | `/mobile-audit` |
| **mobile-review** | 17 | Mobile code review (ESLint → mobsfscan SAST → UI screenshots → mobile-ui-review → AI semantic + a11y → aggregate report) | `/mobile-review` |
| **mobile-release** | 18 | App release (quality gate → cert check → version bump → CHANGELOG → TestFlight/Play Store + 4-layer gates) | `/mobile-release` |
| **mobile-optimize** | 19 | App performance optimization (Bundle analysis + startup + network + anti-patterns + auto-fix + 4-layer gates) | `/mobile-optimize` |
| **mobile-e2e** | 13 | Mobile E2E testing (Detox/Patrol auto-detect + config generation + CI integration + 3-layer gates) | `/mobile-e2e` |
| **mobile-onboard** | 16 | App dev environment setup (platform-aware prerequisites + RN Doctor + .env + emulator config) | `/mobile-onboard` |

---

## 🔧 Action Handler Completeness

The system registers **440 action names** (the keys of `ACTION_REGISTRY` in `claude-scene/src/actions.js`; one handler is often registered under both a camelCase and a kebab-case name, so names outnumber functions), backed by **294 distinct handler functions** across **71 handler modules** (`claude-scene/src/handlers/**/*.js`, tests excluded), covering all steps across 27 workflows.

| Action | Purpose | Status |
|--------|---------|--------|
| `recall` / `remember` / `consolidate` | Multi-backend memory operations | ✅ |
| `runReview` | Code review (security/full/pr modes) | ✅ |
| `scopePrecheck` / `scope-precheck` | Pre-review scope check: diff vs confirmed plan, flags out-of-scope files | ✅ |
| `fanoutBoard` | Fanout candidate branch board: in-progress / cleanable groups | ✅ |
| `runSuite` / `runAffected` / `test-coverage` | Test suite execution | ✅ |
| `select` / `confirm` | Interactive selection & confirmation | ✅ |
| `generateDesign` / `analyze` | Design & competitive analysis | ✅ |
| `analyzeUI` / `checkConsistency` / `applyDaisyUI` / `applyComponents` / `addAnimations` / `visualRegression` | Frontend polish toolchain | ✅ |
| `check-api-consistency` | OpenAPI standard pipeline (Redocly lint + cross-validation + openapi-typescript) | ✅ |
| `sec-bug-hunt` / `gitLeaks` / `securityScan` / `security-headers` / `build-leak-check` / `dead-link-check` / `lighthouse-gate` / `open-redirect-scan` / `depcruise-architecture` / `i18n-audit` | Security + Performance + Architecture + i18n | ✅ |

| `verify-handlers` | Handler verification: 10-pass stub detection | ✅ |
| `check-smoke` / `check-gate-flags` | Engine self-check: smoke test / every declared gate is implemented | ✅ |
| `migration-review` / `load-test` | Migration review / Load testing | ✅ |
| `setup-monitor` / `setup-ci` / `setup-backup` / `setup-docker` / `setup-e2e` / `setup-logging` | One-click infrastructure config | ✅ |
| `incident-runbook` / `generate-changelog` / `generate-sbom` | Incident/Changelog/SBOM automation | ✅ |
| `huashu-*` (6) | Huashu brand design system integration | ✅ |
| `awm-brand-*` (2) | Open Design brand import (list + import) | ✅ |
| `mp-*` (14) | Matt Pocock TypeScript skill bridge | ✅ |
| `ce-*` (6) | Compound Engineering Plugin integration | ✅ |
| `notify` / `send` | Notifications & alerts | ✅ |

`npm-audit` is a *review rule* passed to `runReview`, not an action: npm audit runs inside `securityScan` / `runReview(security, npm-audit)`. It is listed here because the old table advertised it as an action with a ✅ — which nothing verified.

---

## 🎨 Frontend Polish Toolchain

### Animal Island UI Style Conversion

```bash
# CLI command
node src/index.js start ui-polish --auto --theme animal-island --target "E:\your\project"

# Execution steps (74-step full conversation mode workflow)
# Phase 0: Pre-flight Design Intelligence
0. web-design-engineer → Declare design system baseline (Palette/Typography/Spacing/Motion/Radius/Shadows)
0.05. review-checklist → Load 23-item review checklist
# Phase 1: In-Conversation Mechanical Steps (Claude operates files directly, no CLI subprocess)
1. recall         → Inject historical context and memories
2. listMemories   → Recall previous UI optimization records
3. analyzeUI      → Analyze project structure, count CSS/components
3.5. impeccable-audit → Technical quality baseline scan (a11y/perf/responsive)
4. installDeps    → Install daisyui, animate.css, lucide-react, playwright
5. checkConsistency → Check UI consistency, output score
5.8-6.44. Open Design resources → Brand selection + template preview + skill loading + frames + decks + prompts
6. confirm        → User selects theme (DaisyUI/Animal Island/Custom/Huashu/Open Design brand library)
6.5. awm-brand-import → Open Design: read `open-design/design-systems/<brand>/` DESIGN.md + tokens.css → inject CSS variables (conditional)
6.7. reconcileDesignTokens → Protect existing tokens, fill gaps from new theme
7. applyDaisyUI   → Merge theme (on_error: abort)
7.2. huashu-expert-review → 5-dimension review (round 1 baseline)
7.25. impeccable-critique (round 1) → 27 anti-pattern +| **mobile-e2e** | 13 LLM critique rules, detect AI slop (on_error: abort)
8. applyComponents → Scan JSX/TSX, replace with themed components
8.5. iconUpgrade  → Material Symbols → lucide-react (all themes)
9. addAnimations  → Integrate Animate.css entrance animations
9.2. microInteractions → hover:-translate-y hover:shadow-lg active:scale-[0.98]
# Phase 2: Post-flight Skill Deep Polish (conversation mode, ⚠️ mandatory)
9.3. impeccable-polish → Full-dimension quality tuning (on_error: abort)
9.5. web-design-verify → Design delivery check
9.55. impeccable-layout → Spacing rhythm + visual hierarchy (on_error: abort)
9.56. impeccable-colorize → Strategic color injection (on_error: abort)
9.57. impeccable-bolder → Safe→Bold, break AI default aesthetics (on_error: abort)
9.58. impeccable-typeset → Typography hierarchy optimization (on_error: abort)
9.59. impeccable-animate → Purposeful motion + reduced-motion (on_error: abort)
9.591. impeccable-delight → Personality touchpoints (on_error: abort)
9.592. impeccable-harden → Loading/empty/error/edge states (on_error: abort)
9.593. impeccable-distill → Remove redundancy (on_error: abort)
9.594. impeccable-clarify → UX copy optimization (on_error: abort)
9.595. impeccable-adapt → Responsive design verification (on_error: abort)
9.596. impeccable-optimize → CSS/render performance (on_error: abort)
9.6. impeccable-critique (CLI) →| **mobile-e2e** | 13-rule auto scan (CLI supplement)
9.61. impeccable-critique (round 2) → Verify polish effectiveness (on_error: abort)
9.62. impeccable-polish (round 3) → Precision fix residual AI slop
9.63. impeccable-bolder (round 3) → Amplify conservative decisions
9.64. impeccable-delight (round 3) → Inject missing personality details
9.7. huashu-expert-review (round 2) → Post-fix verification
9.8. ai-friendly-review → Accessibility review (semantic HTML/ARIA/contrast)
9.9. aislop-scan → AI code smell scan
10. runSuite      → Run frontend tests
11. visualRegression → Playwright visual regression (Desktop/Tablet/Mobile)
12. checkAPIConsistency → OpenAPI standard pipeline
13. ce-compound    → Knowledge retention
14. remember      → Save UI polish config to memory
15. consolidate   → Cross-backend memory consistency
16. notify        → Completion notification
```

---

## 🔒 Security Vulnerability Review

### hunt Scene Workflow

```bash
node src/index.js start hunt --auto --target "E:\your\project"
```

**Execution steps:**
1. MCP info gathering (Sentry errors + Tavily CVE search + Context7 docs + GitHub issues + CodeGraph analysis)
2. `recall` → Inject security policies and known vulnerability context
3. `runReview(security, eslint-plugin-security)` → ESLint security scan (SQL Injection/XSS/CSRF)
4. `runReview(security, npm-audit)` → npm dependency vulnerability scan
5. `security-headers` → Security header configuration scan (CSP / HSTS / X-Frame-Options)
6. `open-redirect-scan` → Open redirect detection
7. `seraphim-audit` → Deep security header scan
8. `recheck-cli` → ReDoS catastrophic backtracking scan
9. `log-sanitization` → Log sanitization scan (Token/password/PII leaks)
10. `cors-check` → CORS configuration check
11. `env-var-leak` → Frontend env variable leak detection
12. `sensitive-file-check` → Sensitive file exposure check (.env/*.pem/*.key)
13. `runSuite` → Verify no functional regression after fixes (conditional)
14. `ce-compound` → Knowledge retention
15. `remember` → Save security review results to memory
16. `send` → Instant push for critical vulnerabilities (conditional)
17. `notify` → Review completion notification

---

## 🛡️ External Security Toolchain

The "Workflows" column below lists only what the engine actually has: every `step N` after `/review` `/release` is a real `step` value in `claude-scene/scenes/<scene>.json` (verified by `scripts/check-tool-steps.cjs`). Tools marked "Not wired" are **not invoked by any scene step** — we do not pretend they run automatically:

| Tool | Type | Workflows | Function | Severity |
|------|------|-----------|----------|----------|
| **noleak** | npm CLI | `/release` (step 8.5), `/cicd` (step 2.5) | Build artifact leak detection (Source Map / .env / secrets / .git) | BLOCK-RELEASE |
| **seraphim-audit** | Python CLI | `/review` (step 4.56) | Security header scan (CSP/HSTS/X-Frame-Options/X-Content-Type-Options/Referrer-Policy/Permissions-Policy) | — |
| **lychee** | Rust binary | Not wired: handler registered, no scene step calls it | Dead link detection in Markdown/HTML files | — |
| **Lighthouse CI** | npm CLI | `/release` (step 8.6) | Performance gates: LCP/CLS/TBT assertions + cache strategy + PWA offline check | BLOCK-RELEASE |
| **pa11y-ci** | npm CLI | `/review` (step 2.35) | WCAG 2.1 AA accessibility scan | — |
| **recheck-cli** | npm CLI | `/review` (step 4.1) | ReDoS catastrophic backtracking scan | — |
| **log-sanitizer** | built-in grep | `/review` (step 4.3) | Log sanitization: Token/password/PII/email leak detection | — |
| **cors-checker** | built-in grep | `/review` (step 4.4) | CORS config: wildcard + credentials leak detection | — |
| **env-var-leak** | built-in grep | `/review` (step 4.5) | Frontend env variable leak: Vite import.meta.env / process.env | — |
| **sensitive-file-check** | built-in git | `/review` (step 4.55) | Sensitive file exposure: .env/*.pem/*.key/credentials.json | — |
| **deprecated-deps** | npm CLI | `/deps` (step 3.5) | Deprecated/unmaintained dependency detection | — |
| **knip** | npx CLI | `/review` (step 2.6) | AST-level dead code/dependency detection | — |
| **skillspector** | Python CLI | `/review` (step 4.57) | AI skill security scan: 64 vulnerability patterns (NVIDIA) | — |
| **aislop** | npx CLI | `/review` (step 2.9), `/release` (step 8.7) | AI code smell scan: 50+ rules | — |
| **dependency-cruiser** | npx CLI | `/review` (step 2.65) | Dependency architecture validation: circular deps, orphans, layer compliance | — |
| **prototype-pollution** | ESLint rule | `/review` (step 2) | no-prototype-builtins prototype pollution detection | — |
| **trivy** | Go binary | Not wired: no handler (install/version check only) | Container image/filesystem/IaC full security scan: CVE + secrets + misconfig (Aqua Security) | — |
| **shellcheck** | Haskell binary | Not wired: no handler (install/version check only) | Shell script static analysis: syntax errors/bad practices/security risks | — |
| **sqlfluff** | Python CLI | Not wired: no handler (install/version check only) | SQL linter + formatter: 200+ rules, 8 SQL dialects (MIT) | — |
| **bruno** | npm CLI | Not wired: no handler (install/version check only) | API interaction testing: REST/GraphQL/WebSocket collection runner, Git-friendly plain text (MIT) | — |
| **gitleaks** | Go binary | `/review` (step 4.551) | Git history secret leak detection: 120+ built-in rules, detect/describe/git subcommands (MIT) | — |
| **semgrep** | Python CLI | `/review` (step 4.6) | Multi-language AST-level SAST: 2,500+ community rules, custom rule support (LGPL) | — |
| **commitlint** | npm CLI | Not wired: no handler (install/version check only) | Conventional Commits format validation: `@commitlint/config-conventional` + extensible rules (MIT) | — |
| **jscpd** | npx CLI | `/review` (step 2.95) | Copy-paste detection: cross-file duplicated snippets (5 lines / 50 tokens by default) | — |
| **size-limit** | npx CLI | `/review` (step 2.96) | Bundle size budget: fails when a bundle exceeds `.size-limit.json` limits | — |
| **Stryker** | npx CLI | `/qa` (step 6.5) | Mutation testing: injects mutants to prove the tests actually catch bugs (mutation score) | — |
| **Spectral** | npx CLI | Not wired: handler registered, no scene step calls it | API lint (OpenAPI/Swagger validation) | — |
| **markdownlint** | npx CLI | Not wired: handler registered, no scene step calls it | Markdown formatting (heading levels / list indent / line length) | — |
| **codeguardian** | Python MCP | `/loop` (step 4.2), `/optimize` (step 9.6), `/refactor` (step 13.5) | AI code-optimization guardian: complexity / duplication / readability advice | — |
| **critiq** | npm CLI | `/review` enhancement (`critiq_security_scan`, needs `@critiq/cli` and must be ticked in the menu) | Deterministic security rules: 1,243 rules, 9 languages (SQLi/SSRF/path traversal/deserialization/hardcoded secrets) | — |
| **biome** | npm CLI | Not wired: no handler (install/version check only) | Rust-powered JS/TS linter + formatter, replaces ESLint+Prettier (MIT/Apache-2.0) | — |
| **ruff** | Python CLI | Not wired: no handler (install/version check only) | Rust-powered Python linter + formatter, replaces Flake8+isort+black, 10-100x faster (MIT) | — |
| **hurl** | Rust binary | Not wired: no handler (install/version check only) | Plain-text API test CLI, Git-friendly, CI/CD native (Apache-2.0) | — |

---

## 📈 Function-level CRAP Quality Gate (Optional)

Purpose: cover a blind spot the existing gates miss — fold **complexity × coverage** into one score
and name the "functions most worth refactoring". Decision: **ADR-041** in `DECISIONS.md`. The judgement
lives in exactly one place: `claude-scene/src/lib/crap-tool.js`.

**Formula**: `CRAP = CC² × (1−coverage)³ + CC` (Savoia index). `>10` worth a look, `>30` high complexity + under-tested.

| Command | What it does | Speed |
|---------|--------------|-------|
| `npm run crap:nocov` | Complexity only, no tests (CRAP=N/A) | seconds |
| `npm run crap:top` | Top 25 by CRAP, as input to `/refactor` | needs coverage |
| `npm run crap` | Generate coverage → compare baseline, **only new/over-baseline flagged** | ~40s+ |
| `npm run crap:update` | Re-freeze baseline after intentional refactor/coverage drop | ~40s+ |

> **Why baseline-relative instead of an absolute `<10` gate**: this repo has ~454 of 1210 functions
> with CRAP>10, so a hard threshold would stall the engine. Hence `claude-scene/src/data/crap-baseline.json`
> freezes the historical high scores — **only new / over-baseline functions are flagged**. Exit: `0` pass / `1` regression / `2` missing env.

**Inside `/review` (optional, advisory)**: tick "CRAP index" (`crap_check`, **off by default**) →
step 2.94 `action: crap`. Reports "top N to refactor" and `warn`s (never fails) when the target has
`coverage/lcov.info`; otherwise degrades to complexity-only and honestly `skip`s.

**Install crapper** (Python ≥3.11, 0BSD; on Windows the venv executable is under `Scripts\`, not `bin\`):

```bash
uv tool install "git+https://github.com/unclebob/crapper"   # recommended, installs onto PATH
# or pipx install "git+https://github.com/unclebob/crapper"
```

Discovery order: `$CRAPPER` → PATH → `~/.mix-coding/venvs/crapper` → `python -m crapper` → `uvx`; if none, `exit 2` (missing env ≠ pass).
> On Windows, running `crapper` by hand may raise `UnicodeEncodeError` (GBK can't encode `²`); `export PYTHONUTF8=1` first.
> `npm run crap*` scripts force UTF-8 internally, so they are unaffected.

---

## 💬 Usage

### Via Claude Code (Recommended)

**Method 1: Using `/` commands**
```
/ui-polish animal-island E:\my-app
/bugfix Login page form validation error
/feature Add user management module
/review
/setup
```

**Method 2: Using CLI tool**
```bash
cd claude-scene

# List all scenes
node src/index.js list

# Run workflow
node src/index.js start ui-polish --auto --theme animal-island --target "E:\project"
node src/index.js start bugfix --auto --prompt "Login page error"
node src/index.js start review --auto
node src/index.js start hunt --auto
```

### Command Parameters

| Parameter | Description |
|-----------|-------------|
| `--auto` | Auto mode, skip interactive confirmation |
| `--dry-run` | Dry run, preview only |
| `--target <path>` | Target project path |
| `--theme <name>` | Theme (daisyui/animal-island/custom/huashu/open-design) |
| `--option <name>` | Option (for optimize/simplify scenes) |
| `--prompt <text>` | Prompt text |

---

## 📁 Project Structure

```
mix-coding/
├── .claude/
│   ├── scenes/               # Scene definitions (27 JSON files; this overlay wins over claude-scene/scenes)
│   │   ├── ui-polish.json    bugfix.json     feature.json
│   │   ├── review.json       refactor.json   optimize.json
│   │   ├── loop.json         new-project.json
│   │   ├── release.json      deps.json       update.json
│   │   ├── rollback.json     onboard.json    cicd.json
│   │   ├── qa.json           plan-ceo-review.json  check.json  spec.json
│   │   ├── plan.json         setup.json      fanout.json
│   │   ├── mobile-audit.json mobile-review.json mobile-release.json
│   │   ├── mobile-optimize.json mobile-e2e.json mobile-onboard.json
│   ├── commands/             # Slash commands (34 .md files: 27 workflows + 7 non-scene entries: /build /docs /loop-start /loop-status /others /report /report-fix)
│   ├── rules/                # Project rules (conditional/ on-demand: core-rules / workflows / enhancements / 13 files)
│   ├── skills/               # Claude Skills (56: 45 core + 11 speckit)
│   └── agents/               # 12 Agents (PM/Architect/UX/Reviewer/Constitutional-validator/test-engineer/security-engineer/database-architect/devops-engineer + mobile-reviewer/mobile-security/mobile-perf)
│
├── .specify/                 # Spec-Kit config (templates / scripts / memory)
├── claude-scene/             # CLI tool (Scene engine)
│   └── src/
│       ├── commands/         # CLI commands (list / show / start / fork / memory / sync-docs)
│       ├── handlers/         # Capability handlers
│       └── lib/              # Utility library (including huashu design integration)
│
├── scripts/                  # Project scripts (Node.js .cjs)
│   ├── scan-scenes.cjs       # Scene step counts → scripts/scenes-stats.json (keyed by scene slug)
│   ├── check-readme-stats.cjs # README scene/step counts vs scene JSONs (exit 1 mismatch / 2 collapsed)
│   ├── check-action-stats.cjs # README action/handler counts + every ✅ action in the table (1 / 2)
│   ├── check-doc-counts.cjs  # README/CLAUDE.md command/skill/MCP/npm/tool counts (exit 1 / 2)
│   ├── check-tool-steps.cjs  # every `/scene (step N)` in tool tables exists in scene JSON (1 / 2)
│   ├── check-dead-actions.cjs # Scene actions must have implementations (exit 1 if not)
│   ├── lib/scene-dir.cjs     # Single source of scene-layer order (overlay first, same as engine)
│   ├── audit-scenes.mjs      # Static audit of scene logic (exit 1 on errors)
│   └── find-deadcode-full.cjs # Dead code scanner (gate: exit 1 on dead code)
├── constitution.md           # Project constitution (enforced by constitutional-validator Agent)
├── CLAUDE.md                 # Main project instructions
├── ARCHITECTURE.md           # Full architecture documentation
├── LICENSE                   # Elastic License 2.0 (commercial use requires author consent)
├── README.md                 # Chinese README
├── README_EN.md              # This file — English README
├── upgrade.bat / start-claude.bat   # One-click tools
└── .gitignore
```

---

## 📱 Mobile Tool Support

6 mobile workflows auto-detect available tools; missing tools are auto-skipped with install instructions.

| Workflow | Supported Tools |
|----------|----------------|
| **mobile-audit** | MobSF, mobsfscan, Bearer CLI, DependencyCheck |
| **mobile-review** | ESLint + TypeScript, mobsfscan, Detox |
| **mobile-release** | GitHub, App Store Connect, Google Play Console |
| **mobile-optimize** | Bundle Visualizer, Lighthouse, Toxiproxy |
| **mobile-e2e** | Detox, Patrol |
| **mobile-onboard** | RN Doctor, Fastlane, Android SDK |

> See [docs/mobile-tools-installation.md](./docs/mobile-tools-installation.md) for tool installation guides.

---

## ❓ FAQ

### 1. No effect after running a workflow?

Make sure to use `--target` with the correct frontend project path:
```bash
node src/index.js start ui-polish --auto --theme animal-island --target "E:\your\frontend\project"
```

### 2. Security scan not running?

Make sure the project has a `package.json` and dependencies are installed:
```bash
cd E:\your\project
npm install
```

### 3. CE Plugin not working?

Confirm Compound Engineering Plugin is installed:
```bash
claude plugins install compound-engineering@anthropic
```

---

## 📦 Complete Tool Installation Guide

| Tool Type | Install Command | Notes |
|-----------|----------------|-------|
| **Base Environment** | [Node.js LTS](https://nodejs.org/) + [Git](https://git-scm.com/) | Node.js runtime |
| **Claude Code** | `npm install -g @anthropic-ai/claude-code` | AI assistant core CLI |
| **CodeGraph** | `npm install -g @codegraph/cli` | Code structure memory analysis |
| **Claude Skills** | `npx skills install <skill-name>` | Skill plugin ecosystem (12+ plugins) |
| **Impeccable Skill** | `echo Y | npx --yes impeccable@2.3.2 skills install` | AI design vocabulary + 27 anti-pattern rules +| **mobile-e2e** | 13 LLM critique rules |
| **Web Design Skill** | Copy `SKILL.md` to `.claude/skills/web-design-engineer/` | ConardLi: anti-AI-template design system |
| **AI-Friendly Design** | `npx ai-friendly-web-design-skill --local` | ianho7: semantic HTML/ARIA accessibility |
| **Awesome Design MD** | `git clone https://github.com/VoltAgent/awesome-design-md .claude/skills/awesome-design-md` | 5 curated brand DESIGN.md files (Vercel/Linear/Stripe/Notion/Apple), upgraded to direct reads from the Open Design brand library |
| **MCP Servers** | `claude mcp install github playwright supabase` | AI context enhancement extensions |
| **Spec-Kit** | `uv tool install specify-cli --from git+https://github.com/github/spec-kit.git` | GitHub spec-driven development engine (11 speckit skills) |
| **Memory Tools** | `git clone https://github.com/claude-mem %USERPROFILE%\.claude\skills\claude-mem` + `npx nexo-brain@latest init` | 5 memory backends (project-memory / Claude-Mem / agentmemory / NEXO / CodeGraph) |
| **Security Toolchain** | `npm install -D noleak pa11y-ci recheck-cli @lhci/cli knip` + `pip install seraphim-audit` + Socket.dev API Key | Build leak detection / security headers / dead links / a11y / ReDoS / performance gates / dead code / supply chain |
| **New External Tools** | `pip install sqlfluff` + `npm install -g @usebruno/cli` | trivy (container/filesystem/IaC scan) / shellcheck (shell script analysis) / sqlfluff (SQL lint) / bruno (API testing) — download from GitHub releases or winget/brew |
| **App Store** | [Claude App Store](https://github.com/topics/claude-app-store) | More Claude extensions |

---

## 📊 Integration Overview

> **110 external components, each counted in this repo**: 56 local skills + 3 active MCP servers + 23 npm packages + 28 external tools

### Local Skills (56, `.claude/skills/`)

| Skill | Source | Purpose |
|-------|--------|---------|
| `speckit-specify` & 10 others | GitHub Spec-Kit | Full spec → plan → tasks → implement SDD pipeline |
| `web-design-engineer` | ConardLi | OKLCH color + 6-step workflow + anti-AI-template |
| `impeccable` | — | 27 anti-pattern rules + 12 LLM critique rules |
| `landing-page-design` | elayadesign (MIT) | Full landing-page system: Part A structure/layout/conversion copy/SEO + Part B type scale/spacing table/radius formula/hero/icons/motion curve/ship checklist. Invoked by `ui-polish` `landing_page` mode |
| `ai-friendly-web-design` | ianho7 | Semantic HTML / ARIA accessibility |
| `awesome-design-md` | VoltAgent | 5 brand DESIGN.md (Vercel/Linear/Stripe/Notion/Apple), upgraded to direct reads from the Open Design brand library |
| `mattpocock` | Matt Pocock | 26 sub-skills (TS/engineering/productivity) |
| `review-checklist` | — | 23 review checklist items |
| `sec-bug-hunt` | — | 5-vector security scan rules |
| `mobile-ui-review` | awesome-skills/mobile-app-design (no LICENSE — judgement criteria rewritten) | Mobile UI review + design baseline: platform conventions, numeric thresholds (touch 44pt/48dp, body 16sp, contrast 4.5:1), 8 common anti-patterns. Shared by `mobile-review` L3.5 and the mobile branch of `ui-polish` |
| `constitution-reference` | — | Project constitution reference |
| `stack-knowledge` | — | Tech stack knowledge base |
| `i-have-adhd` | ayghri/i-have-adhd | ADHD-friendly output style: lead with action + numbered steps + restate state + suppress tangents (10 rules, on-demand `/i-have-adhd`) |
| `modern-web-guidance` | GoogleChrome/modern-web-guidance (Apache-2.0, criteria only) | Thin shell: 20+ "old way → native way" rows (container queries / `:has()` / Popover / `<dialog>` / anchor positioning / View Transitions / `oklch` / `scroll-snap` / `content-visibility`). Judges whether the platform already solves it, not taste. Full 250+ guides (with compat data) via `npx modern-web-guidance search/retrieve/legacy-scan`. Called pre-implementation by `feature` step 2.57 / `bugfix` step 5.95 |
| `arch-grower` | Tobi1chi/arch-grower (MIT, zero-dep Python) | Progressive architecture facilitation: multi-round binary trade-off questions + Graph IR state machine (typed holes / fog backlog / Walking Skeleton first / isolated sub-agent implementation / Stage swimlanes / HTML dashboard). Fills the "vague idea → architecture" gap before `/plan` and `/spec`; triggered by natural language, no scene command |
| `distinctive-ai-design` | houxin0010/distinctive-ai-design (⚠️ no upstream LICENSE; vendored for local workflow use) | Distinctive AI design: explore → define → deliver, 3 genuinely different concept proposals + independent screenshot review + subtraction refinement. Fills the "distinctiveness" gap of `ui-polish` ai_design mode |
| `design-taste-frontend` (taste-skill) | Leonxlnx/taste-skill (MIT) | High-end company sites / landing-page generation: one system per screen, real photos and real product UI, anti-slop checker + finish gate verified in a real browser. Ships a 38MB asset library (photos/objects/layout/icons) |
| `emil-design-eng` | emilkowalski/skills (MIT) | Design-engineering philosophy: component polish, animation decisions, invisible details |
| `animate` | emilkowalski/skills (MIT) | Build an animation from scratch: curve / duration / property decision tree |
| `animate-expo` | emilkowalski/skills (MIT) | React Native / Expo animations: gestures, sheets, haptics, screen transitions |
| `review-animations` | emilkowalski/skills (MIT) | Strict animation code review |
| `improve-animations` | emilkowalski/skills (MIT) | Audit all animations in a codebase + prioritized self-contained improvement plans |
| `find-animation-opportunities` | emilkowalski/skills (MIT) | Find places in a UI that genuinely benefit from motion (also tells you what not to animate) |
| `remove-animations` | emilkowalski/skills (MIT) | Remove animations an app doesn't need |
| `choreograph` | emilkowalski/skills (MIT) | Coordinate elements moving together: who leads, who follows, who stays still |
| `animation-performance` | emilkowalski/skills (MIT) | Fix frame-dropping animations: frame budget + easy-to-miss performance details |
| `animation-vocabulary` | emilkowalski/skills (MIT) | Animation vocabulary reverse-lookup: turn vague requests into precise motion descriptions |
| `apple-design` | emilkowalski/skills (MIT) | Apple interface design principles and fluid motion |
| `ask-emil` | emilkowalski/skills (MIT) | Routing assistant: which skill / flow fits the situation |
| `ask-sonner` | emilkowalski/skills (MIT) | React toast library Sonner usage guide |
| `break-ui` | emilkowalski/skills (MIT) | Stress-test UI with worst-case inputs to find edge cases |
| `gestures` | emilkowalski/skills (MIT) | Drag / swipe / sheet gesture interactions |
| `learn-taste` | emilkowalski/skills (MIT) | Turn session design corrections into reusable rules |
| `mobile-native` | emilkowalski/skills (MIT) | Make web apps feel native on phones |
| `pick-ui-library` | emilkowalski/skills (MIT) | Pick the frontend library from the task |
| `prototype` | emilkowalski/skills (MIT) | Build multiple genuinely different prototype versions |
| `write-swift` | emilkowalski/skills (MIT) | Modern Swift writing standards |

**Recommended extras** (`npx skills install`): `anthropics/skills`, `obra/superpowers`, `frontend-design`, `security-guidance`, `claude-seo`, `plannotator`, `deep-trilogy`

### MCP Servers (3 active in `.mcp.json`, 14 in `.mcp.json.full`, 15 listed below)

| Server | Purpose | Server | Purpose |
|--------|---------|--------|---------|
| `codegraph` | Code symbol index | `github` | PR/Issue operations |
| `context7` | Documentation query | `tavily-search` | Web search |
| `playwright` | Browser automation | `filesystem` | Filesystem ops |
| `sequential-thinking` | Chain reasoning | `memory` | Session memory |
| `stripe` | Payments | `supabase` | Database operations |
| `resend` | Email service | `sentry` | Error monitoring |
| `bearer` | PII/GDPR compliance |
| `detox` | RN E2E testing | `mobsfscan` | Mobile SAST |

Only `context7` / `github` / `sentry` are switched on (`.mcp.json`); `npm run mcp:switch -- full` copies `.mcp.json.full` (14 servers) and `-- light` copies `.mcp.json.light` back — the switch is reversible, with `_modes` metadata rewritten to match reality. `tavily-search` / `filesystem` / `sequential-thinking` are listed for reference and are in neither profile.

### npm Packages (23, `claude-scene/package.json`)

**devDependencies (19)**: `@lhci/cli`, `knip`, `noleak`, `pa11y-ci`, `recheck-cli`, `artillery`, `@cyclonedx/cyclonedx-npm`, `@redocly/cli`, `@vitest/coverage-v8`, `eslint` + 3 plugins, `license-checker`, `openapi-typescript`, `playwright`, `runme`, `vitest`

**dependencies (4)**: `chalk`, `commander`, `inquirer`, `ora`

### External Tools (28, by type)

| Type | Count | Tools | Install |
|------|-------|-------|---------|
| **uv/Python** | 6 | `specify-cli` (spec-kit), `seraphim-audit`, `skillspector`, `sqlfluff`, `semgrep`, `ruff` | uv tool install / pip install |
| **Rust binary** | 2 | `lychee`, `hurl` | brew / cargo / .exe |
| **Go binary** | 4 | `act`, `restic`, `trivy`, `gitleaks` | winget / brew / download |
| **Haskell binary** | 1 | `shellcheck` | winget / brew / download |
| **npm global** | 1 | `bruno` (`@usebruno/cli`) | npm install -g |
| **npx zero-install** | 10 | `biome`, `aislop`, `dependency-cruiser`, `jscpd`, `size-limit`, `Stryker`, `Spectral`, `markdownlint`, `commitlint`, `knip` | None needed |
| **Built-in grep** | 4 | `log-sanitizer`, `cors-checker`, `env-var-leak`, `sensitive-file-check` | Built-in |

### Integrated GitHub Projects (28)

`gitleaks/gitleaks` · `semgrep/semgrep` · `conventional-changelog/commitlint` · `aquasecurity/trivy` · `koalaman/shellcheck` · `sqlfluff/sqlfluff` · `usebruno/bruno` · `seraphimhub/seraphim-audit` · `NVIDIA/skillspector` · `lycheeverse/lychee` · `nektos/act` · `restic/restic` · `nexu-io/open-design` · `VoltAgent/awesome-design-md` · `mattpocock/skills` · `scanaislop/aislop` · `sverweij/dependency-cruiser` · `anthropics/skills` · `modelcontextprotocol/*` · `X-lab2017/open-digger` · `referodesign/refero_skill` · `DietrichGebert/ponytail` · `multica-ai/andrej-karpathy-skills` · `thedotmack/claude-mem` · `github/spec-kit` · `emilkowalski/skills` · `Leonxlnx/taste-skill` · `houxin0010/distinctive-ai-design`

---

## 🔄 Update Guide

### `/update` Workflow (Recommended)

```bash
node src/index.js start update --auto
```

Scans MCP / Skill / CLI / npm system resources → conflict detection (hard blocks, soft warns) → auto-updates conflict-free patch/minor → major pending confirmation → writes date-stamped log to `docs/tool-versions.md`.

> vs `update-all.bat`: the script only runs `npm update` / `git pull`; the `/update` workflow adds conflict detection and manual confirmation for major bumps — safer.

### One-click Full Update

```bash
# Windows
update-all.bat

# macOS / Linux
./update-all.sh
```

Covers **5 dimensions**:

| Dimension | Action | Auto |
|-----------|--------|------|
| **npm packages** (19) | `npm update` compatible versions | Full auto |
| **Python tools** (2) | `pip install --upgrade` reinstall | Full auto |
| **Git repos** (6) | `git pull --ff-only` fast-forward | Full auto (skips if local changes) |
| **Binary tools** (3) | Version check + manual upgrade hint | Semi-auto |
| **npx zero-install** (10) | Latest pulled on each run | No action needed |

### Manual Per-dimension Update

```bash
# npm only
cd claude-scene && npm update

# Python only
pip install --upgrade seraphim-audit git+https://github.com/NVIDIA/skillspector.git

# Binary only
winget upgrade nektos.act restic.restic     # Windows
brew upgrade lychee                          # macOS
```

> **Recommended frequency**: Run `update-all` monthly. npm deps can be updated on-demand during feature work.

---

## 📚 Related Resources

| Resource | Link |
|----------|------|
| 🔧 Complete Install Guide | [INSTALL.md](./INSTALL.md) |
| Full Architecture Docs | [ARCHITECTURE.md](./ARCHITECTURE.md) |
| 🛡️ External security toolchain (33, single source of truth) | [.claude/rules/conditional/security-toolchain.md](./.claude/rules/conditional/security-toolchain.md) |
| 🎬 Scene definitions and scene table | [.claude/scenes/README.md](./.claude/scenes/README.md) |
| Open Design | [github.com/nexu-io/open-design](https://github.com/nexu-io/open-design) |
| Claude Code SDK | [docs.anthropic.com](https://docs.anthropic.com/en/docs/claude-code-sdk/claude-code-headless) |
| CodeGraph Docs | Installed: `codegraph init -i` → `codegraph --help` |
| Frontend Polish Tools | DaisyUI + Animal Island UI + Animate.css |

---

## 📄 License

[Elastic License 2.0](./LICENSE) — freely usable for non-commercial purposes.
**Commercial use requires author consent.** Contact the author for commercial licensing terms.

Copyright (c) 2026 cstuffrogers. All rights reserved.
