import { PasswordForm } from "@/components/password-form";
import { ProgressForm } from "@/components/progress-form";
import { Notice } from "@/components/ui";
import { acceptBooking, broadcastNotice, markNotificationsRead, rejectBooking } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { formatWhen } from "@/lib/format";
import { translate, type CopyKey } from "@/lib/i18n";
import { formatMoney } from "@/lib/lessons";
import { getLocale } from "@/lib/locale";
import type { Currency } from "@/lib/types";
import { StateForm, SubmitButton } from "@/components/forms";

export const metadata = { title: "Office" };

export default async function AdminHome({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; accepted?: string; rejected?: string }>;
}) {
  const user = await requireUser(["admin"]);
  const params = await searchParams;
  const { lang, t } = await getLocale();
  const db = (await readDb());
  const students = db.users.filter((item) => item.role === "student").sort((a, b) => a.name.localeCompare(b.name));
  const appointments = [...db.bookings].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const notes = db.notifications.filter((item) => item.userId === user.id && !item.read);
  const income = { GBP: 0, USD: 0, EGP: 0 };
  for (const payment of db.payments) income[payment.currency] += payment.amount;
  const kind = (value: string) => translate(lang, (value === "memorization" || value === "revision" || value === "tajweed" ? value : "tajweed") as CopyKey);

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="font-display text-4xl tracking-tight">{t("adminTitle")}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{t("adminIntro")}</p>
      </div>
      {params.sent ? <Notice>{t("sentNotice")}</Notice> : null}
      {params.accepted ? <Notice>{t("acceptedNotice")}</Notice> : null}
      {params.rejected ? <Notice>{t("rejectedNotice")}</Notice> : null}

      <section className="grid gap-3 sm:grid-cols-3">
        {(["GBP", "USD", "EGP"] as Currency[]).map((currency) => (
          <div key={currency} className="rounded-3xl border border-line bg-card px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{t("income")}</p>
            <p className="mt-1 font-display text-3xl tracking-tight">{formatMoney(income[currency], currency, lang)}</p>
          </div>
        ))}
      </section>

      {notes.length ? (
        <section className="rounded-3xl border border-gold bg-gold/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl tracking-tight">{t("notices")}</h2>
            <form action={markNotificationsRead}>
              <button className="text-sm font-semibold underline">{t("markRead")}</button>
            </form>
          </div>
          <ul className="mt-3 grid gap-3">
            {notes.map((note) => (
              <li key={note.id}>
                <p className="font-semibold">{note.title === "Lesson apology" ? t("apologyTitle") : note.title === "New lesson request" ? t("newRequest") : note.title}</p>
                <p className="text-sm text-muted">{note.body}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="rounded-3xl border border-line bg-card p-5">
        <h2 className="font-display text-2xl tracking-tight">{t("sendAll")}</h2>
        <StateForm action={broadcastNotice} className="mt-3 grid gap-3">
          <textarea name="body" defaultValue={t("noLesson")} rows={3} className="w-full rounded-2xl border border-line bg-white px-3 py-2 text-sm" />
          <SubmitButton>{t("sendAll")}</SubmitButton>
        </StateForm>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight">{t("studentsHeading")}</h2>
        <ul className="mt-3 grid gap-2">
          {students.length ? (
            students.map((student) => {
              const count = db.bookings.filter((item) => item.studentId === student.id && item.status !== "cancelled").length;
              return (
                <li key={student.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-card px-4 py-3 text-sm">
                  <span className="font-semibold">{student.name}</span>
                  <span className="text-muted">
                    {student.username} · {student.email} · {student.phone || "—"} · {count}
                  </span>
                </li>
              );
            })
          ) : (
            <li className="text-sm text-muted">{t("noStudents")}</li>
          )}
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight">{t("appointmentsHeading")}</h2>
        <ul className="mt-3 grid gap-3">
          {appointments.length ? (
            appointments.map((booking) => {
              const student = db.users.find((item) => item.id === booking.studentId);
              return (
                <li key={booking.id} className="rounded-3xl border border-line bg-card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        {formatWhen(booking.startsAt, lang)} · {kind(booking.lessonKind)}
                      </p>
                      <p className="text-sm text-muted">
                        {student?.name} · {booking.location === "in_person" ? t("inPerson") : t("online")} · {booking.format === "group" ? t("groupLine") : t("individualLine")} ·{" "}
                        {booking.approval === "pending" ? t("pending") : booking.status === "cancelled" ? t("statusCancelled") : booking.status === "completed" ? t("statusCompleted") : t("scheduled")}
                      </p>
                      {booking.location === "online" && booking.meetingDetail ? <p className="mt-1 text-sm">{booking.meetingDetail}</p> : null}
                    </div>
                    {booking.approval === "pending" && booking.status === "scheduled" ? (
                      <div className="flex gap-2">
                        <form action={acceptBooking}>
                          <input type="hidden" name="bookingId" value={booking.id} />
                          <button className="rounded-full bg-pine px-3 py-1.5 text-sm font-semibold text-white">{t("accept")}</button>
                        </form>
                        <form action={rejectBooking}>
                          <input type="hidden" name="bookingId" value={booking.id} />
                          <button className="rounded-full border border-line px-3 py-1.5 text-sm font-semibold">{t("reject")}</button>
                        </form>
                      </div>
                    ) : null}
                  </div>
                </li>
              );
            })
          ) : (
            <li className="text-sm text-muted">{t("noAppointments")}</li>
          )}
        </ul>
      </section>

      <section className="rounded-3xl border border-line bg-card p-5">
        <h2 className="font-display text-2xl tracking-tight">{t("progress")}</h2>
        <div className="mt-3">
          <ProgressForm students={students} lang={lang} />
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight">{t("messagesHeading")}</h2>
        <ul className="mt-3 grid gap-2">
          {db.messages.slice(0, 8).map((message) => (
            <li key={message.id} className="rounded-2xl bg-card px-4 py-3 text-sm">
              <p className="font-semibold">
                {message.channel === "whatsapp" ? "WhatsApp" : "Email"} · {message.toName}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-muted">{message.body}</p>
              {message.link ? (
                <a href={message.link} className="mt-1 inline-block font-semibold text-pine underline" target="_blank" rel="noreferrer">
                  {message.channel === "whatsapp" ? t("openWhatsApp") : t("openEmail")}
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <div className="max-w-md rounded-3xl border border-line bg-card p-5">
        <PasswordForm lang={lang} />
      </div>
    </div>
  );
}
