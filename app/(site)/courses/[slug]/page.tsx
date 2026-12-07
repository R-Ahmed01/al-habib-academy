import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OpenTrialButton } from "@/components/trial-button";
import { Avatar, Badge, Notice } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { dayName, durationLabel, minutesToHHMM, money } from "@/lib/format";
import { fill } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { presentCourse, presentTeacher } from "@/lib/localize";
import { enroll } from "@/lib/actions";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const course = (await readDb()).courses.find((item) => item.slug === slug);
  return { title: course?.title ?? "Course" };
}

export default async function CoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ joined?: string }>;
}) {
  const { slug } = await params;
  const { joined } = await searchParams;
  const { lang, t } = await getLocale();
  const db = (await readDb());
  const stored = db.courses.find((item) => item.slug === slug && item.published);
  if (!stored) notFound();
  const course = presentCourse(stored, lang);
  const teacher = db.teachers.find((item) => item.id === course.teacherId);
  const shownTeacher = teacher ? presentTeacher(teacher, lang) : undefined;
  const user = await getCurrentUser();
  const enrolled = Boolean(user && db.enrollments.some((item) => item.studentId === user.id && item.courseId === course.id));
  const hours = db.availability
    .filter((item) => item.teacherId === course.teacherId)
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startMinutes - b.startMinutes);

  return (
    <article className="mx-auto grid max-w-6xl gap-10 px-5 py-12 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
          {course.subject} · {course.level}
        </p>
        <h1 className="mt-2 font-display text-5xl tracking-tight">{course.title}</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-muted">{course.summary}</p>
        {joined ? <div className="mt-6"><Notice>{t("joinedNotice")}</Notice></div> : null}
        <div className="mt-8 max-w-2xl space-y-4 text-base leading-7 whitespace-pre-wrap">{course.description}</div>
        {shownTeacher ? (
          <section className="mt-10 rounded-3xl border border-line bg-card p-5">
            <div className="flex items-center gap-3">
              <Avatar name={shownTeacher.name} />
              <div>
                <h2 className="font-display text-2xl tracking-tight">{shownTeacher.name}</h2>
                <p className="text-sm text-muted">{shownTeacher.subjects.join(" · ")}</p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-muted">{shownTeacher.bio}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {hours
                .slice()
                .sort((a, b) => ((a.dayOfWeek + 6) % 7) - ((b.dayOfWeek + 6) % 7) || a.startMinutes - b.startMinutes)
                .map((hour) => (
                <li key={hour.id}>
                  <Badge>
                    {dayName(hour.dayOfWeek, lang)} {minutesToHHMM(hour.startMinutes)}–{minutesToHHMM(hour.endMinutes)}
                  </Badge>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      <aside className="h-fit rounded-[2rem] border border-line bg-card p-6 lg:sticky lg:top-24">
        <p className="font-display text-4xl tracking-tight">{money(course.costPerSession)}</p>
        <p className="text-sm text-muted">{fill(t("perDuration"), { duration: durationLabel(course.durationMinutes, lang) })}</p>
        <p className="mt-4 text-sm leading-6 text-muted">
          {t("bookApps")}
          {user?.role === "student" ? ` ${fill(t("preferenceLine"), { app: user.preferredPlatform === "in_person" ? t("inPerson") : t("online") })}` : ""}
        </p>
        <div className="mt-6 grid gap-3">
          {user?.role === "student" && enrolled ? (
            <Link href={`/portal/book?course=${course.slug}`} className="rounded-full bg-pine px-4 py-3 text-center text-sm font-semibold text-white">
              {t("bookSession")}
            </Link>
          ) : null}
          {user?.role === "student" && !enrolled ? (
            <form action={enroll}>
              <input type="hidden" name="courseId" value={course.id} />
              <button className="w-full rounded-full bg-pine px-4 py-3 text-sm font-semibold text-white">{t("joinCourse")}</button>
            </form>
          ) : null}
          {!user ? (
            <>
              <Link href={`/signup?next=/courses/${course.slug}`} className="rounded-full bg-pine px-4 py-3 text-center text-sm font-semibold text-white">
                {t("createToJoin")}
              </Link>
              <Link href={`/login?next=/courses/${course.slug}`} className="text-center text-sm font-semibold text-pine underline">
                {t("haveLogin")}
              </Link>
            </>
          ) : null}
          <OpenTrialButton courseId={course.id} className="rounded-full border border-line px-4 py-3 text-sm font-semibold hover:border-ink">
            {t("requestFreeTrial")}
          </OpenTrialButton>
        </div>
      </aside>
    </article>
  );
}
