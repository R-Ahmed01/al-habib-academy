import { nid } from "./db";
import { mailLink, whatsAppLink } from "./lessons";
import type { Database } from "./types";

export function sendNotice(
  db: Database,
  input: {
    channel: "whatsapp" | "email";
    toName: string;
    toPhone: string;
    toEmail: string;
    subject: string;
    body: string;
    bookingId?: string;
  },
) {
  const link = input.channel === "whatsapp" ? whatsAppLink(input.toPhone, input.body) : mailLink(input.toEmail, input.subject, input.body);
  db.messages.unshift({
    id: nid("msg"),
    channel: input.channel,
    toName: input.toName,
    toPhone: input.toPhone,
    toEmail: input.toEmail,
    subject: input.subject,
    body: input.body,
    link,
    bookingId: input.bookingId ?? "",
    createdAt: new Date().toISOString(),
  });
}

export function sendBoth(
  db: Database,
  person: { name: string; phone: string; email: string },
  subject: string,
  body: string,
  bookingId = "",
) {
  sendNotice(db, { channel: "whatsapp", toName: person.name, toPhone: person.phone, toEmail: person.email, subject, body, bookingId });
  sendNotice(db, { channel: "email", toName: person.name, toPhone: person.phone, toEmail: person.email, subject, body, bookingId });
}

export function notifyUser(db: Database, userId: string, title: string, body: string, href: string) {
  db.notifications.unshift({
    id: nid("ntf"),
    userId,
    title,
    body,
    href,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

export function notifyStaff(db: Database, title: string, body: string, href: string) {
  for (const user of db.users) {
    if (user.role === "teacher" || user.role === "developer") notifyUser(db, user.id, title, body, href);
  }
}
