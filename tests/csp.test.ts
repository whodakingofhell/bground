import { describe, it, expect } from 'vitest';
import nextConfig from '../next.config';

async function csp(): Promise<string> {
  const rules = await nextConfig.headers!();
  const header = rules[0].headers.find((h) => h.key === 'Content-Security-Policy');
  return header?.value ?? '';
}

describe('Content-Security-Policy', () => {
  it('does not allow public npm CDNs that serve any package', async () => {
    const value = await csp();
    expect(value).not.toContain('unpkg.com');
    expect(value).not.toContain('cdn.jsdelivr.net');
    expect(value).not.toContain('*.imgly.com');
  });

  it('keeps the origins the background remover needs', async () => {
    const value = await csp();
    expect(value).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: https://staticimgly.com");
    expect(value).toContain('connect-src \'self\' blob: data: https://staticimgly.com');
  });

  it('blocks plugins and framing', async () => {
    const value = await csp();
    expect(value).toContain("object-src 'none'");
    expect(value).toContain("frame-ancestors 'none'");
  });
});
