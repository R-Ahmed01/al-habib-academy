import { MonthCalendar, parseMonth } from "@/components/month-calendar";
import { PasswordForm } from "@/components/password-form";
import { ProgressForm } from "@/components/progress-form";
import { StateForm, SubmitButton } from "@/components/forms";
import { Badge } from "@/components/ui";
import { fieldClass, ghostButton, labelClass } from "@/components/ui";
import { cancelBooking, markAttendance, markNotificationsRead, saveLesson, updatePayment } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { attendanceLabel, formatWhen, paymentLabel } from "@/lib/format";
import { getLocale } from "@/lib/locale";
import { presentCourse } from "@/lib/localize";

export const metadata = { title: "Schedule" };

export default async function TeachPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const user = await requireUser(["teacher"]);
  const { lang, t } = await getLocale();
  const { month } = await searchParams;
  const shown = parseMonth(month);
  const db = (await readDb());
  const notes = db.notifications.filter((item) => item.userId === user.id && !item.read);
  const students = db.users.filter((item) => item.role === "student");
  const bookings = db.bookings
    .filter((item) => item.status !== "cancelled" && (user.role === "developer" || item.teacherId === user.teacherId))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="font-display text-4xl tracking-tight">{t("scheduleTitle")}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{t("scheduleIntro")}</p>
      </div>
      <MonthCalendar
        year={shown.year}
        month={shown.month}
        lang={lang}
        bookings={bookings.map((booking) => ({
          id: booking.id,
          startsAt: booking.startsAt,
          studentName: db.users.find((item) => item.id === booking.studentId)?.name ?? t("studentLabel"),
          pending: booking.approval === "pending",
        }))}
      />
      {notes.length ? (
        <section className="rounded-3xl border border-gold bg-gold/40 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-2xl tracking-tight">{t("notices")}</h2>
            <form action={markNotificationsRead}>
              <button className="text-sm font-semibold underline">{t("markRead")}</button>
            </form>
          </div>
          <ul className="mt-3 grid gap-2 text-sm">
            {notes.map((note) => (
              <li key={note.id}>
                <p className="font-semibold">{note.title === "Lesson apology" ? t("apologyTitle") : note.title === "New lesson request" ? t("newRequest") : note.title}</p>
                <p className="text-muted">{note.body}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="rounded-3xl border border-line bg-card p-5">
        <h2 className="font-display text-2xl tracking-tight">{t("progress")}</h2>
        <div className="mt-3">
          <ProgressForm students={students} lang={lang} />
        </div>
      </section>
      {bookings.map((booking) => {
        const student = db.users.find((item) => item.id === booking.studentId);
        const course = db.courses.find((item) => item.id === booking.courseId);
        return (
          <article id={`booking-${booking.id}`} key={booking.id} className="scroll-mt-24 rounded-3xl border border-line bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl tracking-tight">{course ? presentCourse(course, lang).title : ""}</h2>
                <p className="text-sm text-muted">
                  {formatWhen(booking.startsAt, lang)} · {student?.name} · {booking.location === "in_person" ? t("inPerson") : t("online")}
                  {student?.phone ? ` · ${student.phone}` : ""}
                </p>
              </div>
              <div className="flex gap-2">
                <Badge tone={booking.attendance === "absent" ? "alert" : booking.attendance === "unmarked" ? "neutral" : "pine"}>
                  {attendanceLabel(booking.attendance, lang)}
                </Badge>
                <Badge tone={booking.paymentStatus === "unpaid" ? "warn" : "pine"}>{paymentLabel(booking.paymentStatus, lang)}</Badge>
              </div>
            </div>
            {booking.status === "scheduled" ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {(["present", "late", "absent"] as const).map((value) => (
                  <form key={value} action={markAttendance}>
                    <input type="hidden" name="bookingId" value={booking.id} />
                    <input type="hidden" name="attendance" value={value} />
                    <button className={ghostButton}>{attendanceLabel(value, lang)}</button>
                  </form>
                ))}
                <form action={cancelBooking}>
                  <input type="hidden" name="bookingId" value={booking.id} />
                  <button className="rounded-full px-4 py-2.5 text-sm font-semibold text-rose-800">{t("cancel")}</button>
                </form>
              </div>
            ) : null}
            <StateForm action={saveLesson} className="mt-4 grid gap-3">
              <input type="hidden" name="bookingId" value={booking.id} />
              <label className={labelClass}>
                {t("meetingLink")}
                <input name="meetingDetail" defaultValue={booking.meetingDetail} className={fieldClass} placeholder="https://…" />
              </label>
              <label className={labelClass}>
                {t("noteForStudent")}
                <textarea name="teacherNote" rows={2} defaultValue={booking.teacherNote} className={fieldClass} />
              </label>
              <SubmitButton>{t("saveLesson")}</SubmitButton>
            </StateForm>
            <form action={updatePayment} className="mt-4 flex flex-wrap items-end gap-2">
              <label className={labelClass}>
                {t("paymentWord")}
                <select name="paymentStatus" defaultValue={booking.paymentStatus} className={fieldClass}>
                  <option value="unpaid">{paymentLabel("unpaid", lang)}</option>
                  <option value="paid">{paymentLabel("paid", lang)}</option>
                  <option value="waived">{paymentLabel("waived", lang)}</option>
                </select>
              </label>
              <input type="hidden" name="bookingId" value={booking.id} />
              <button className={ghostButton}>{t("updatePayment")}</button>
            </form>
          </article>
        );
      })}
      <div className="max-w-md rounded-3xl border border-line bg-card p-5">
        <PasswordForm lang={lang} />
      </div>
    </div>
  );
}
