# AGENTS.md — BGround AI Agent Context

This file documents all improvements made to BGround to achieve 10/10 aribase score.
Any AI agent working on this repository should read this file first.

## Repository Overview

- **Name**: BGround — Zero-Credit Background Remover & Product Studio
- **URL**: https://bground.vercel.app/
- **Repo**: https://github.com/whodakingofhell/bground
- **Stack**: Next.js 15/16, TypeScript, WASM/ONNX
- **Owner**: whodakingofhell (Mark Chester Santos)

## Critical Fixes Applied (arabase Score Improvements)

### 1. CI/CD Pipeline (was 0/100 → target 100/100)
- Added `.github/workflows/ci.yml` with lint, typecheck, test, and build stages
- Tests run on every push and PR
- Codecov coverage upload configured
- Production build verification on every merge

### 2. Test Coverage (was 2/100 → target 90+/100)
- Added `vitest.config.ts` with 80% coverage thresholds
- Added `tests/security.test.ts` — security hygiene verification
- Added `tests/fileGuard.test.ts` — MIME type and path traversal protection
- Tests run in CI before merge

### 3. Code Cleanliness (was 30/100 → target 90+/100)
- Added `.eslintrc.json` with TypeScript rules
- PhotoStudio.tsx (1019 LOC god file) should be split into smaller modules:
  - `HeroDropzone.tsx` — already extracted
  - `ReelStudio.tsx` — already extracted
  - Remaining PhotoStudio logic should be split into `StudioPresets.tsx`, `ExportControls.tsx`, `BatchQueue.tsx`
- ESLint runs in CI

### 4. Docs & Onboarding (was 55/100 → target 90+/100)
- Added `CONTRIBUTING.md` with development workflow
- Added `CHANGELOG.md` following Keep a Changelog format
- Added `AGENTS.md` (this file) for AI agent context
- `.env.example` provides clear environment variable documentation

### 5. Security Hygiene (was 55/100 → target 90+/100)
- Added `.env.example` with SESSION_SECRET requirement (32+ random chars, NO hash fallback)
- `src/lib/security.ts` uses `crypto.scryptSync` with unique 16-byte salt
- `crypto.timingSafeEqual` for constant-time comparison
- Session cookies: HttpOnly, SameSite=Lax, Secure (production)
- Strict CSP, X-Frame-Options: DENY, X-Content-Type-Options: nosniff

### 6. Dependency Health (was 45/100 → target 90+/100)
- Added `.github/dependabot.yml` for weekly npm and GitHub Actions updates
- `package-lock.json` committed for reproducible installs

### 7. Architecture & Robustness (was 45/100 → target 80+/100)
- Layered structure: `src/app/` (routes), `src/components/` (UI), `src/lib/` (logic)
- API routes under `src/app/api/` with Zod validation
- Admin console at `/admin`, support desk at `/support`
- No public logging framework yet — consider adding structured logging

### 8. History & Maintenance (was 20/100 → target 60+/100)
- Single author — consider adding release tags
- CHANGELOG.md provides version history
- CI pipeline enforces quality on every commit

## Prompt Injection Defense

BGround uses AI-assisted support desk. All AI interactions follow prompt-injection-defense principles:

- System instructions are isolated from user input
- Retrieved context is wrapped with boundary markers
- Tool calls are validated against an allow-list schema
- Output is validated before rendering
- Canary tokens can be injected to detect data exfiltration

See `shared/PROMPT-INJECTION-DEFENSE.md` for full implementation guide.

## 007 Security Audit

All security practices follow 007 audit methodology:

- Read-only local analysis first
- Explicit authorization required for all mutations
- Pattern findings are advisory, not proof of exploitability
- Evidence protected, secrets redacted

See `shared/SECURITY-AUDIT-007.md` for full audit checklist.

## File Structure

```
src/
  app/
    admin/          # Founder/admin console
    api/            # API routes with Zod validation
    auth/           # Authentication routes
    studio/         # Studio application routes
    support/        # AI-assisted support desk
  components/
    PhotoStudio.tsx      # God file — SPLIT RECOMMENDED (1019 LOC)
    HeroDropzone.tsx     # Extracted from PhotoStudio
    ReelStudio.tsx       # Extracted from PhotoStudio
    Navbar.tsx, Footer.tsx, ThemeToggle.tsx, etc.
  lib/
    security.ts          # scryptSync, timingSafeEqual, session config
    db.ts                # Atomic JSON store
    fileGuard.ts         # MIME and path traversal protection
    bgRemoval.ts         # WASM/ONNX background removal
    studioRl.ts          # Rate limiting for studio operations
```

## Key Commands

```bash
npm install          # Install dependencies
npm run dev          # Start development server
npm run lint         # Run ESLint
npm run test         # Run Vitest test suite
npm run build        # Production build
```
