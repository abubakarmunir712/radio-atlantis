import { hashSync, verify } from "@node-rs/argon2";

// argon2id with OWASP-recommended parameters (19 MiB, 2 iterations).
const OPTS = { memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export function hashPassword(password: string): string {
  return hashSync(password, OPTS);
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await verify(hash, password);
  } catch {
    return false;
  }
}

let dummy: string | undefined;
/** A real hash used to keep login timing constant when the email is unknown. */
export function dummyHash(): string {
  dummy ??= hashSync("dummy-password-for-timing", OPTS);
  return dummy;
}
