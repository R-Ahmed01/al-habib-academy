import Link from "next/link";
import { Badge } from "@/components/ui";
import { apologizeForLesson } from "@/lib/actions";
import { readDb } from "@/lib/db";
import { formatWhen, greeting, isLondonToday } from "@/lib/format";
import { getLocale } from "@/lib/locale";
import { presentCourse } from "@/lib/localize";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Your portal" };

export default async function PortalHome() {
  const user = await requireUser(["student"]);
  const { lang, t } = await getLocale();
  const db = (await readDb());
  const bookings = db.bookings.filter((item) => item.studentId === user.id);
  const upcoming = bookings
    .filter((item) => item.status === "scheduled")
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const next = upcoming[0];
  const today = upcoming.find((item) => isLondonToday(item.startsAt));
  const notes = db.notifications.filter((item) => item.userId === user.id && !item.read);
  const marked = bookings.filter((item) => item.attendance !== "unmarked");
  const attended = marked.filter((item) => item.attendance === "present" || item.attendance === "late").length;
  const openHomework = db.homework.filter((item) => item.studentId === user.id && item.status !== "reviewed");
  const courseCount = db.enrollments.filter((item) => item.studentId === user.id).length;

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-display text-4xl tracking-tight">{greeting(user.name, lang)}</h1>
        <p className="mt-2 text-muted">
          {t("lessonsUse")} {user.preferredPlatform === "in_person" ? t("inPerson") : t("online")} {t("unlessPick")}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          [String(courseCount), t("coursesJoined")],
          [marked.length ? `${attended}/${marked.length}` : "—", t("lessonsAttended")],
          [String(openHomework.length), t("homeworkOpen")],
        ].map(([value, label]) => (
          <div key={label} className="rounded-3xl border border-line bg-card px-5 py-4">
            <p className="font-display text-3xl tracking-tight">{value}</p>
            <p className="text-sm text-muted">{label}</p>
          </div>
        ))}
      </div>

      {notes.length ? (
        <section className="rounded-3xl border border-gold bg-gold/30 p-5">
          <h2 className="font-display text-2xl tracking-tight">{t("notices")}</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {notes.map((note) => (
              <li key={note.id}>
                <p className="font-semibold">{note.title}</p>
                <p className="whitespace-pre-wrap text-muted">{note.body}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {today ? (
        <form action={apologizeForLesson} className="rounded-3xl border border-line bg-card p-5">
          <input type="hidden" name="bookingId" value={today.id} />
          <h2 className="font-display text-2xl tracking-tight">{t("apologize")}</h2>
          <p className="mt-2 text-sm text-muted">{formatWhen(today.startsAt, lang)}</p>
          <button className="mt-4 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-paper">{t("apologize")}</button>
        </form>
      ) : null}
      <section className="rounded-3xl border border-line bg-card p-5">
        <h2 className="font-display text-2xl tracking-tight">{t("nextSession")}</h2>
        {next ? (
          <div className="mt-3">
            <p className="text-lg font-semibold">{(() => { const course = db.courses.find((item) => item.id === next.courseId); return course ? presentCourse(course, lang).title : ""; })()}</p>
            <p className="text-sm text-muted">
              {formatWhen(next.startsAt, lang)} · {next.location === "in_person" ? t("inPerson") : t("online")} · {db.teachers.find((teacher) => teacher.id === next.teacherId)?.name}
            </p>
            <Link href="/portal/sessions" className="mt-4 inline-block text-sm font-semibold text-pine underline">
              {t("seeSessions")}
            </Link>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">
            {t("nothingBooked")}{" "}
            <Link href="/portal/book" className="font-semibold text-pine underline">
              {t("chooseATime")}
            </Link>
          </p>
        )}
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight">{t("homework")}</h2>
        <ul className="mt-3 grid gap-3">
          {openHomework.length ? (
            openHomework.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 rounded-3xl border border-line bg-card px-5 py-4">
                <div>
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-sm text-muted">{t("dueWord")} {formatWhen(item.dueAt, lang)}</p>
                </div>
                <Badge tone={item.status === "submitted" ? "pine" : "warn"}>{item.status === "submitted" ? t("sentStatus") : t("todoStatus")}</Badge>
              </li>
            ))
          ) : (
            <li className="text-sm text-muted">{t("nothingWaiting")}</li>
          )}
        </ul>
      </section>
    </div>
  );
}
