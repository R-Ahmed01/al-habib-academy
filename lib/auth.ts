import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { readDb } from "./db";
import type { Role, User } from "./types";

type Gate = Role | "admin";

const SECRET = process.env.SESSION_SECRET || "dev-only-al-habib-session-secret";
const COOKIE = "alhabib_session";

export function signSession(userId: string) {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 30;
  const payload = Buffer.from(JSON.stringify({ userId, exp })).toString("base64url");
  const sig = createHmac("sha256", SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function userIdFromToken(token: string | undefined | null) {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = createHmac("sha256", SECRET).update(payload).digest("base64url");
  const actual = Buffer.from(sig);
  const expectedBuffer = Buffer.from(expected);
  if (actual.length !== expectedBuffer.length || !timingSafeEqual(actual, expectedBuffer)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as { userId?: string; exp?: number };
    if (!data.userId || !data.exp || data.exp < Date.now()) return null;
    return data.userId;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<User | null> {
  const jar = await cookies();
  const userId = userIdFromToken(jar.get(COOKIE)?.value);
  if (!userId) return null;
  return (await readDb()).users.find((user) => user.id === userId) ?? null;
}

export async function setSession(userId: string) {
  const jar = await cookies();
  jar.set(COOKIE, signSession(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export function homeFor(role: Role) {
  if (role === "developer") return "/admin";
  if (role === "teacher") return "/teach";
  return "/portal";
}

export function runsOffice(user: { role: Role }) {
  return user.role === "teacher" || user.role === "developer";
}

function permitted(user: User, roles: Gate[]) {
  if (user.role === "developer") return true;
  if (roles.includes(user.role)) return true;
  return user.role === "teacher" && roles.includes("admin");
}

export async function requireUser(roles?: Gate[]) {
  const user = await getCurrentUser();
  if (!user) {
    const path = (await headers()).get("x-pathname");
    const next = path && path.startsWith("/") && !path.startsWith("//") ? `?next=${encodeURIComponent(path)}` : "";
    redirect(`/login${next}`);
  }
  if (roles && !permitted(user, roles)) redirect(homeFor(user.role));
  return user;
}
