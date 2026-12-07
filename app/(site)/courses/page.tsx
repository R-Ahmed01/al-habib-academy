import Link from "next/link";
import { CourseCard } from "@/components/course-card";
import { readDb } from "@/lib/db";
import { getLocale } from "@/lib/locale";
import { subjectLabel } from "@/lib/localize";

export const metadata = { title: "Courses" };

export default async function CoursesPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const { subject } = await searchParams;
  const { lang, t } = await getLocale();
  const db = (await readDb());
  const published = db.courses.filter((course) => course.published);
  const subjects = [...new Set(published.map((course) => course.subject))];
  const courses = subject ? published.filter((course) => course.subject === subject) : published;

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">{t("catalogKicker")}</p>
      <h1 className="mt-2 font-display text-5xl tracking-tight">{t("courses")}</h1>
      <p className="mt-3 max-w-xl text-muted">{t("coursesIntro")}</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/courses" className={`rounded-full px-3 py-1.5 text-sm font-semibold ${!subject ? "bg-ink text-paper" : "bg-card text-ink"}`}>
          {t("allSubjects")}
        </Link>
        {subjects.map((item) => (
          <Link
            key={item}
            href={`/courses?subject=${encodeURIComponent(item)}`}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${subject === item ? "bg-ink text-paper" : "bg-card text-ink"}`}
          >
            {subjectLabel(item, lang)}
          </Link>
        ))}
      </div>
      {courses.length ? (
        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} teacher={db.teachers.find((teacher) => teacher.id === course.teacherId)} lang={lang} />
          ))}
        </div>
      ) : (
        <p className="mt-10 text-muted">{t("nothingListed")}</p>
      )}
    </div>
  );
}
