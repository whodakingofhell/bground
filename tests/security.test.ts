import crypto from 'crypto';
import { describe, it, expect, beforeEach, vi } from 'vitest';

// Security hygiene checks against the real helpers in src/lib/security.ts.
async function load() {
  vi.resetModules();
  return import('../src/lib/security');
}

describe('Security Hygiene', () => {
  beforeEach(() => {
    delete process.env.SESSION_SECRET;
  });

  it('round-trips a session token and rejects a tampered one', async () => {
    const { signSessionToken, verifySessionToken } = await load();
    const token = signSessionToken({ userId: 'u1', email: 'a@b.c', role: 'user', name: 'A' });
    expect(verifySessionToken(token)?.userId).toBe('u1');

    const [body, sig] = token.split('.');
    const forgedBody = Buffer.from(
      JSON.stringify({ ...JSON.parse(Buffer.from(body, 'base64url').toString()), role: 'admin' })
    ).toString('base64url');
    expect(verifySessionToken(`${forgedBody}.${sig}`)).toBeNull();
  });

  it('rejects tokens signed with the old derivable hash fallback', async () => {
    process.env.VERCEL_PROJECT_ID = 'prj_public_id';
    const { verifySessionToken } = await load();
    const oldSecret = crypto.createHash('sha256').update('bground::prj_public_id').digest('hex');
    const now = Math.floor(Date.now() / 1000);
    const body = Buffer.from(
      JSON.stringify({ userId: 'x', email: 'x@x', role: 'admin', name: 'x', iat: now, exp: now + 60 })
    ).toString('base64url');
    const sig = crypto.createHmac('sha256', oldSecret).update(body).digest('base64url');
    expect(verifySessionToken(`${body}.${sig}`)).toBeNull();
    delete process.env.VERCEL_PROJECT_ID;
  });

  it('uses SESSION_SECRET when it is long enough', async () => {
    process.env.SESSION_SECRET = 'x'.repeat(40);
    const a = await load();
    const token = a.signSessionToken({ userId: 'u2', email: 'a@b.c', role: 'user', name: 'A' });
    const b = await load(); // fresh module, same env secret
    expect(b.verifySessionToken(token)?.userId).toBe('u2');
  });

  it('hashes passwords with a unique salt and verifies them', async () => {
    const { hashPassword, verifyPassword } = await load();
    const h1 = hashPassword('correct horse');
    const h2 = hashPassword('correct horse');
    expect(h1).not.toBe(h2);
    expect(verifyPassword('correct horse', h1)).toBe(true);
    expect(verifyPassword('wrong', h1)).toBe(false);
    expect(verifyPassword('x', 'garbage')).toBe(false);
  });
});
