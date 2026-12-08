const PREFIX = 'e1_';
const DEFAULT_KEY = 'dearly-url-param-cipher-v1-2026';

function getSecretKey(): string {
  const envKey =
    typeof import.meta !== 'undefined'
      ? (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_URL_PARAM_SECRET
      : undefined;
  return (envKey && envKey.trim()) || DEFAULT_KEY;
}

// 32-bit FNV-1a hash used for keystream derivation and integrity tag
function fnv1a32(bytes: Uint8Array, seed = 0x811c9dc5): number {
  let hash = seed >>> 0;
  for (let i = 0; i < bytes.length; i++) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

function deriveKeystream(length: number, secret: string, salt: number): Uint8Array {
  const keyBytes = new TextEncoder().encode(secret);
  const out = new Uint8Array(length);
  let state = (fnv1a32(keyBytes, 0x811c9dc5 ^ salt) ^ 0x9e3779b9) >>> 0;

  for (let i = 0; i < length; i++) {
    // xorshift32 mixed with secret byte
    state ^= (state << 13) >>> 0;
    state ^= state >>> 17;
    state ^= (state << 5) >>> 0;
    const keyByte = keyBytes[i % keyBytes.length];
    out[i] = ((state >>> 0) ^ keyByte ^ ((i * 31) & 0xff)) & 0xff;
  }
  return out;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (input.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    // Enforce canonical Base64URL (rejects modified unused trailing bits)
    if (toBase64Url(bytes) !== input) return null;
    return bytes;
  } catch {
    return null;
  }
}

/**
 * Encrypts/obfuscates a URL route or query parameter into a URL-safe token (`e1_...`)
 * with an integrity tag to detect tampering.
 */
export function encodeUrlParam(value: string): string {
  if (!value) return '';
  if (value.startsWith(PREFIX)) return value;

  const secret = getSecretKey();
  const plainBytes = new TextEncoder().encode(value);

  // Deterministic 2-byte salt derived from value + secret so links stay stable for React/bookmarks
  const salt32 = fnv1a32(plainBytes, fnv1a32(new TextEncoder().encode(secret)));
  const salt16 = salt32 & 0xffff;

  const keystream = deriveKeystream(plainBytes.length, secret, salt16);
  const cipherBytes = new Uint8Array(plainBytes.length);
  for (let i = 0; i < plainBytes.length; i++) {
    cipherBytes[i] = plainBytes[i] ^ keystream[i];
  }

  // 4-byte integrity tag over salt + secret + plainBytes
  const tag = fnv1a32(plainBytes, (fnv1a32(new TextEncoder().encode(secret)) ^ (salt16 * 0x45d9f3b)) >>> 0);

  // Layout: [2B salt][4B tag][NB ciphertext]
  const payload = new Uint8Array(6 + cipherBytes.length);
  payload[0] = (salt16 >>> 8) & 0xff;
  payload[1] = salt16 & 0xff;
  payload[2] = (tag >>> 24) & 0xff;
  payload[3] = (tag >>> 16) & 0xff;
  payload[4] = (tag >>> 8) & 0xff;
  payload[5] = tag & 0xff;
  payload.set(cipherBytes, 6);

  return `${PREFIX}${toBase64Url(payload)}`;
}

/**
 * Decodes an encrypted `e1_...` URL parameter back to its original value.
 * Returns `null` if an encrypted token was tampered with or malformed.
 * Preserves backward compatibility for legacy unencoded UUIDs/IDs.
 */
export function decodeUrlParam(param: string | null | undefined): string | null {
  if (!param) return null;
  if (!param.startsWith(PREFIX)) {
    return param;
  }

  const raw = fromBase64Url(param.slice(PREFIX.length));
  if (!raw || raw.length < 7) return null;

  const salt16 = (raw[0] << 8) | raw[1];
  const expectedTag =
    ((raw[2] << 24) | (raw[3] << 16) | (raw[4] << 8) | raw[5]) >>> 0;
  const cipherBytes = raw.slice(6);

  const secret = getSecretKey();
  const keystream = deriveKeystream(cipherBytes.length, secret, salt16);
  const plainBytes = new Uint8Array(cipherBytes.length);
  for (let i = 0; i < cipherBytes.length; i++) {
    plainBytes[i] = cipherBytes[i] ^ keystream[i];
  }

  const actualTag = fnv1a32(
    plainBytes,
    (fnv1a32(new TextEncoder().encode(secret)) ^ (salt16 * 0x45d9f3b)) >>> 0
  );
  if (actualTag !== expectedTag) return null;

  try {
    return new TextDecoder().decode(plainBytes);
  } catch {
    return null;
  }
}
