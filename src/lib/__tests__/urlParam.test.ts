import { describe, expect, it } from 'vitest';
import { decodeUrlParam, encodeUrlParam } from '../urlParam';

describe('urlParam encryption/obfuscation', () => {
  it('round-trips UUIDs and hides the original value', () => {
    const uuid = '550e8400-e29b-41d4-a716-446655440000';
    const encoded = encodeUrlParam(uuid);

    expect(encoded.startsWith('e1_')).toBe(true);
    expect(encoded).not.toContain('550e8400');
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeUrlParam(encoded)).toBe(uuid);
  });

  it('rejects tampered tokens', () => {
    const encoded = encodeUrlParam('ltr-12345-secret-id');
    const lastChar = encoded.slice(-1);
    const flipped = encoded.slice(0, -1) + (lastChar === 'A' ? 'B' : 'A');

    expect(decodeUrlParam(flipped)).toBeNull();
  });

  it('stays backward compatible with legacy unencoded IDs', () => {
    expect(decodeUrlParam('tpl-classic-rose')).toBe('tpl-classic-rose');
    expect(decodeUrlParam(null)).toBeNull();
    expect(decodeUrlParam('')).toBeNull();
  });
});
