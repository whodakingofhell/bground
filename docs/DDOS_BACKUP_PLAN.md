# BGround DDoS Protection & Failover Backup Plan

## 1. Multi-Layer Defense Architecture
- **Layer 1 — Local-First Studio Resilience:** Photo Background Studio and 1–30s Reel Editor run 100% inside the user's browser. Even during an API traffic spike, already-loaded Studio sessions continue cutting out photos and exporting reels without server calls.
- **Layer 2 — In-App Rate Limiter & Under-Attack Shield Mode:** `src/lib/security.ts` tracks per-IP and global request bursts. Admins can toggle **Under-Attack Shield Mode** in `/admin` (`BGround Operations & Audience Readiness`) to tighten all auth/support endpoints to strict burst limits immediately.
- **Layer 3 — Edge CDN & WAF Failover:**
  1. Put `bground.vercel.app` (or custom domain) behind **Cloudflare Proxy (Orange Cloud)** and enable **Under Attack Mode** (`Security → Settings → Security Level: I'm Under Attack!`) during any active flood.
  2. Use **Vercel Attack Challenge Mode** (`Project Settings → Security → Attack Challenge Mode`) for 1-click edge mitigation.
  3. Keep static assets (`/samples/*`, `/brand/*`) cached at the edge (`Cache-Control: public, max-age=86400`) so origin compute is never hit for media.
  4. Emergency Static Mirror: Deploy a read-only static build (`next export` or `/studio` offline bundle) to a secondary host (Cloudflare Pages / GitHub Pages) and swap DNS CNAME if the primary origin is saturated.
