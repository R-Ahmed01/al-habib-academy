import { MeetingLine } from "@/components/meeting-line";
import { Badge, Notice } from "@/components/ui";
import { apologizeForLesson, cancelBooking } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { formatWhen, isLondonToday, paymentLabel } from "@/lib/format";
import { translate, type CopyKey } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import Link from "next/link";

export const metadata = { title: "Lessons" };

export default async function SessionsPage({
  searchParams,
}: {
  searchParams: Promise<{ booked?: string; cancelled?: string; locked?: string; apologized?: string }>;
}) {
  const user = await requireUser(["student"]);
  const params = await searchParams;
  const { lang, t } = await getLocale();
  const db = (await readDb());
  const bookings = db.bookings.filter((item) => item.studentId === user.id).sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  const kindLabel = (kind: string) => translate(lang, (kind === "memorization" || kind === "revision" || kind === "tajweed" ? kind : "tajweed") as CopyKey);

  return (
    <div className="grid gap-4">
      <h1 className="font-display text-4xl tracking-tight">{t("sessions")}</h1>
      {params.booked ? <Notice>{t("bookedNotice")}</Notice> : null}
      {params.apologized ? <Notice>{t("apologizedNotice")}</Notice> : null}
      {params.cancelled ? <Notice>{t("apologizedNotice")}</Notice> : null}
      {params.locked ? <Notice tone="warn">{t("lockedNotice")}</Notice> : null}
      {bookings.length ? (
        bookings.map((booking) => {
          const teacher = db.teachers.find((item) => item.id === booking.teacherId);
          const hoursUntil = (new Date(booking.startsAt).getTime() - Date.now()) / (60 * 60 * 1000);
          const today = booking.status === "scheduled" && isLondonToday(booking.startsAt);
          const canCancel = booking.status === "scheduled" && hoursUntil >= 12;
          const messages = db.messages.filter((item) => item.bookingId === booking.id);
          const upcoming = booking.status === "scheduled" && new Date(booking.startsAt).getTime() >= Date.now();
          return (
            <article key={booking.id} className="rounded-3xl border border-line bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{upcoming ? t("upcoming") : t("past")}</p>
                  <h2 className="font-display text-2xl tracking-tight">{kindLabel(booking.lessonKind)}</h2>
                  <p className="text-sm text-muted">
                    {formatWhen(booking.startsAt, lang)} · {teacher?.name} · {booking.location === "in_person" ? t("inPerson") : t("online")} ·{" "}
                    {booking.format === "group" ? t("groupLine") : t("individualLine")}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone={booking.status === "cancelled" ? "alert" : booking.approval === "pending" ? "warn" : "pine"}>
                    {booking.status === "cancelled"
                      ? t("statusCancelled")
                      : booking.status === "completed"
                        ? t("statusCompleted")
                        : booking.approval === "pending"
                          ? t("waiting")
                          : t("confirmed")}
                  </Badge>
                  <Badge tone={booking.paymentStatus === "unpaid" ? "warn" : "pine"}>{paymentLabel(booking.paymentStatus, lang)}</Badge>
                </div>
              </div>
              {booking.format === "group" && booking.groupMembers.length ? (
                <ul className="mt-3 text-sm text-muted">
                  {booking.groupMembers.map((member) => (
                    <li key={`${member.email}-${member.phone}`}>
                      {member.name} · {member.phone} · {member.email}
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="mt-3">
                <MeetingLine value={booking.meetingDetail} location={booking.location} lang={lang} />
              </div>
              {booking.paymentStatus === "unpaid" && booking.status !== "cancelled" ? (
                <Link href={`/portal/pay/${booking.id}`} className="mt-3 inline-block text-sm font-semibold text-pine underline">
                  {t("payNow")}
                </Link>
              ) : null}
              {messages.length ? (
                <ul className="mt-4 grid gap-2">
                  {messages.slice(0, 4).map((message) => (
                    <li key={message.id} className="rounded-2xl bg-paper px-3 py-2 text-sm">
                      <p className="font-semibold">{message.channel === "whatsapp" ? "WhatsApp" : "Email"} · {message.toName}</p>
                      <p className="mt-1 whitespace-pre-wrap text-muted">{message.body}</p>
                      {message.link ? (
                        <a href={message.link} className="mt-1 inline-block font-semibold text-pine underline" target="_blank" rel="noreferrer">
                          {message.channel === "whatsapp" ? t("openWhatsApp") : t("openEmail")}
                        </a>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
              {today ? (
                <form action={apologizeForLesson} className="mt-4">
                  <input type="hidden" name="bookingId" value={booking.id} />
                  <button className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper">{t("apologize")}</button>
                </form>
              ) : null}
              {canCancel && !today ? (
                <form action={cancelBooking} className="mt-4">
                  <input type="hidden" name="bookingId" value={booking.id} />
                  <button className="text-sm font-semibold text-rose-800 underline">{t("cancelSession")}</button>
                </form>
              ) : null}
            </article>
          );
        })
      ) : (
        <p className="text-muted">{t("noAppointments")}</p>
      )}
    </div>
  );
}
