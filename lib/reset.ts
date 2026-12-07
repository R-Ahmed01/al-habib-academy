import "server-only";
import { createHash, randomBytes } from "crypto";
import { readDb } from "./db";

export function createResetToken() {
  return randomBytes(32).toString("base64url");
}

export function hashResetToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function activeReset(token: string) {
  if (!token) return null;
  const hash = hashResetToken(token);
  const db = (await readDb());
  const reset = db.resets.find((item) => item.tokenHash === hash);
  if (!reset || new Date(reset.expiresAt).getTime() <= Date.now()) return null;
  const user = db.users.find((item) => item.id === reset.userId);
  if (!user) return null;
  return { reset, user };
}
