/** Slow on purpose: makes guessing the password from its hash expensive. */
const ITERATIONS = 600_000

/** Lets the host check a password after a refresh without keeping the password itself. */
export interface PasswordHash {
  salt: number[]
  hash: number[]
}

async function derive(password: string, salt: number[]): Promise<number[]> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const params = { name: 'PBKDF2', hash: 'SHA-256', salt: new Uint8Array(salt), iterations: ITERATIONS }
  return Array.from(new Uint8Array(await crypto.subtle.deriveBits(params, key, 256)))
}

/** Null where the browser can't hash: crypto.subtle only exists on https/localhost. */
export async function hashPassword(password: string): Promise<PasswordHash | null> {
  if (!crypto.subtle) return null
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)))
  return { salt, hash: await derive(password, salt) }
}

export async function matchesHash(password: string, { salt, hash }: PasswordHash): Promise<boolean> {
  const derived = await derive(password, salt)
  return derived.every((byte, i) => byte === hash[i])
}
