# BGround — Zero-Credit Studio for Clean Backgrounds & Social Reels

**BGround** is a privacy-first, warm editorial web studio designed for freelancers, editors, graphic designers, and online sellers. It removes image backgrounds **locally inside the browser** using WebAssembly/ONNX so you never burn AI API credits or tokens, and exports market-ready assets for **Marketplace (1:1)**, **Carousels (4:5)**, and **1–30s Social Reels (9:16)** with Canva-style transitions and filters.

---

## Core Capabilities

1. **Zero-Credit Photo Background Studio**
   - Client-side background removal via `@imgly/background-removal` (no server GPU cost, raw images stay on your device).
   - Warm studio backdrop presets (Warm Alabaster, Linen Stone, Soft Sage, Terracotta Clay, Espresso, Transparent PNG, or Custom Color).
   - Adjustable studio padding, natural contact shadow, and optional market price/drop badge.
   - 1-click export presets: **Marketplace (1080×1080)**, **Carousel (1080×1350)**, **Reel Cover (1080×1920)**, and **Wide Banner (1920×1080)**.

2. **1–30s Social Reel Editor**
   - Upload MP4, WEBM, or MOV clips and trim strictly between **1 and 30 seconds**.
   - Canva-style transitions: *Smooth Crossfade*, *Editorial Zoom*, *Warm Slide*, *Curtain Reveal*, and *Direct Cut*.
   - Color grades: *Clean Studio*, *Warm Film*, *Crisp Contrast*, *Soft Matte*, *Golden Hour*.
   - Live 9:16 preview and browser-native `.webm` export.

3. **Creator Sign-Up, Admin Console & AI-Assisted Support**
   - Sign-Up captures Full Name, Email, Contact Number, Billing Address, and Plan Interest (`Free Starter` or `Pro Waitlist`) to measure subscription readiness before enabling paid billing.
   - **Founder / Admin Console (`/admin`)**: View registered creators, billing directory, security audit logs, and reply directly to user support tickets.
   - **Support Desk (`/support`)**: Instant AI triage via **BGround Assistant** with direct escalation to the Admin.

---

## Security Architecture

- **Credential Hashing**: `crypto.scryptSync` with a unique 16-byte random salt per user and constant-time `crypto.timingSafeEqual` verification.
- **Sessions**: HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax`, `Secure` (in production) session cookies.
- **CSRF & Rate Limiting**: Same-origin verification on all mutating routes and sliding-window rate limiting on `/api/auth/*` and `/api/support`.
- **Hardened HTTP Headers**: Strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy` in `next.config.ts`.
- **Input & Media Validation**: Zod schema validation on all API payloads plus MIME & file-size limits on studio uploads.

---

## Environment Variables

Configure these in `.env.local` (for local development) and in your **Vercel Project Settings → Environment Variables**:

```bash
SESSION_SECRET=replace-with-at-least-32-random-characters
ADMIN_EMAIL=admin@bground.studio
ADMIN_PASSWORD=your-strong-admin-password
```

> **Note on Storage:** Out of the box, BGround uses an atomic JSON store (`.bground-data/store.json` locally, `/tmp/bground-store.json` on Vercel) so it boots with zero external database setup. Before public launch with persistent multi-instance traffic, connect `src/lib/db.ts` to a managed database (e.g., Turso, Neon Postgres, or Supabase).

---

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Deploying to Vercel

```bash
vercel --prod
```

## License

This project is licensed under the [MIT License](LICENSE).
