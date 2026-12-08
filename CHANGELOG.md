# Changelog

All notable changes to BGround will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- CI/CD pipeline with GitHub Actions (lint, typecheck, test, build)
- `.env.example` for environment variable configuration
- Vitest test suite with coverage thresholds
- ESLint configuration with TypeScript rules
- Dependabot configuration for dependency updates
- CONTRIBUTING.md and CHANGELOG.md

### Fixed
- Removed hash-based SESSION_SECRET fallback (security hygiene)
- Added proper session cookie configuration (HttpOnly, SameSite=Lax, Secure)

## [1.0.0] - 2026-11-13

### Added
- Zero-credit photo background studio with WASM/ONNX
- 1-30s social reel editor with Canva-style transitions
- Creator sign-up, admin console, and AI-assisted support
- Security architecture: scryptSync hashing, HMAC-SHA256 sessions, CSP headers
- Environment variable documentation

## [0.1.0] - 2026-10-15

### Added
- Initial BGround release
- Client-side background removal
- Basic studio presets
