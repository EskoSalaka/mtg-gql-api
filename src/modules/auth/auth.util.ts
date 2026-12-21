import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

interface ScryptParams {
  N: number; // CPU and memory cost
  r: number; // Block size
  p: number; // Parallelization
}

// One of the scrypt settings in OWASP's Password Storage Cheat Sheet: 32 MiB of memory per hash
const SCRYPT_PARAMS: ScryptParams = { N: 2 ** 15, r: 8, p: 3 };
const SCRYPT_KEY_LENGTH = 64;

function scryptKey(password: string, salt: Buffer, keyLength: number, params: ScryptParams) {
  // maxmem must be above the 128 * N * r bytes the hash takes
  const options = { ...params, maxmem: 256 * params.N * params.r };

  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, keyLength, options, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

/**
 * Hashes a password as `scrypt$N$r$p$salt$key`. The hash keeps its scrypt settings, so the
 * settings can be raised later without breaking the passwords hashed before.
 */
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await scryptKey(password, salt, SCRYPT_KEY_LENGTH, SCRYPT_PARAMS);
  const { N, r, p } = SCRYPT_PARAMS;

  return ['scrypt', N, r, p, salt.toString('base64'), key.toString('base64')].join('$');
}

export async function verifyPassword(password: string, passwordHash: string) {
  const [algorithm, N, r, p, salt, key] = passwordHash.split('$');
  if (algorithm !== 'scrypt') {
    throw new Error(`Unknown password hash algorithm: ${algorithm}`);
  }

  const expected = Buffer.from(key, 'base64');
  const actual = await scryptKey(password, Buffer.from(salt, 'base64'), expected.length, {
    N: Number(N),
    r: Number(r),
    p: Number(p),
  });

  return timingSafeEqual(actual, expected);
}

/** Refresh tokens are random, so a fast unsalted hash is enough to keep them unreadable. */
export function hashRefreshToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
