import { describe, expect, it } from 'vitest';
import {
  generateRandomToken,
  hashPasswordLocal,
  sha256Hex,
  verifyPasswordLocal,
} from '../crypto';

describe('Dearly token & password security helpers', () => {
  it('generates unique high-entropy URL-safe share tokens', () => {
    const t1 = generateRandomToken(24);
    const t2 = generateRandomToken(24);
    expect(t1).not.toBe(t2);
    expect(t1.length).toBeGreaterThanOrEqual(30);
    expect(t1).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('produces deterministic SHA-256 hex hashes for token lookup', async () => {
    const token = 'demo-love-letter';
    const h1 = await sha256Hex(token);
    const h2 = await sha256Hex(token);
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
    expect(h1).not.toBe(token);
  });

  it('hashes and verifies letter passwords without storing plaintext', async () => {
    const secret = 'rahasiakita2026';
    const stored = await hashPasswordLocal(secret);
    expect(stored).not.toContain(secret);
    expect(stored.startsWith('sha256$')).toBe(true);
    expect(await verifyPasswordLocal(secret, stored)).toBe(true);
    expect(await verifyPasswordLocal('salah', stored)).toBe(false);
  });
});
