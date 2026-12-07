import "server-only";
import { randomBytes } from "crypto";
import fs from "fs";
import path from "path";
import { createSeed } from "./seed";
import type { Booking, Database, User } from "./types";

const ZOOM = "https://zoom.us/j/alhabib-demo";

const DB_PATH = path.join(process.cwd(), "data", "db.json");

function ensure() {
  if (fs.existsSync(DB_PATH)) return;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(createSeed(), null, 2));
}

function usernameFrom(user: User) {
  const fromEmail = user.email.split("@")[0]?.toLowerCase().replace(/[^a-z0-9._]/g, "") ?? "";
  return fromEmail.slice(0, 20) || user.id;
}

function normalize(raw: Database): Database {
  raw.messages ??= [];
  raw.resets ??= [];
  raw.notifications ??= [];
  raw.progress ??= [];
  raw.payments ??= [];
  const used = new Set(raw.users.map((user) => user.username).filter(Boolean));
  for (const user of raw.users) {
    if ((user.role as string) === "admin") user.role = "developer";
    if (!user.username) {
      let next = usernameFrom(user);
      while (used.has(next)) next = `${next}2`;
      user.username = next;
      used.add(next);
    }
  }
  for (const trial of raw.trials) {
    delete (trial as { status?: string }).status;
  }
  for (const teacher of raw.teachers) {
    if (!teacher.zoomLink) teacher.zoomLink = ZOOM;
  }
  for (const booking of raw.bookings) {
    const row = booking as Booking;
    row.lessonKind ??= "tajweed";
    if ((row.location as string) === "centre") row.location = "in_person";
    row.location ??= "online";
    row.format ??= "individual";
    row.groupMembers ??= [];
    row.approval ??= row.status === "cancelled" ? "rejected" : "accepted";
    if (row.paymentStatus === "paid" && !raw.payments.some((payment) => payment.bookingId === row.id)) {
      const course = raw.courses.find((item) => item.id === row.courseId);
      raw.payments.push({
        id: `pay_backfill_${row.id}`,
        studentId: row.studentId,
        bookingId: row.id,
        currency: "GBP",
        amount: course?.costPerSession ?? 25,
        country: "england",
        brand: "visa",
        last4: "",
        cardholder: "",
        createdAt: row.createdAt,
      });
    }
  }
  return raw;
}

export function readDb(): Database {
  ensure();
  return normalize(JSON.parse(fs.readFileSync(DB_PATH, "utf8")) as Database);
}

export function writeDb(db: Database) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

export function updateDb(mutate: (db: Database) => void) {
  const db = readDb();
  mutate(db);
  writeDb(db);
}

export function nid(prefix: string) {
  return `${prefix}_${randomBytes(4).toString("hex")}`;
}
