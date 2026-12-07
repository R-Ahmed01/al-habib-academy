import Link from "next/link";
import { durationLabel, money, type UiLang } from "@/lib/format";
import { translate } from "@/lib/i18n";
import { presentCourse, presentTeacher } from "@/lib/localize";
import type { Course, Teacher } from "@/lib/types";

export function CourseCard({ course, teacher, lang = "en" }: { course: Course; teacher?: Teacher; lang?: UiLang }) {
  const shown = presentCourse(course, lang);
  const shownTeacher = teacher ? presentTeacher(teacher, lang) : undefined;
  return (
    <Link
      href={`/courses/${course.slug}`}
      className="group flex flex-col rounded-3xl border border-line bg-card p-5 transition hover:-translate-y-0.5 hover:border-ink/20"
    >
      <div className="flex items-center justify-between gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
        <span>{shown.subject}</span>
        <span>{shown.level}</span>
      </div>
      <h3 className="mt-3 font-display text-2xl tracking-tight text-ink">{shown.title}</h3>
      <p className="mt-2 flex-1 text-sm leading-6 text-muted">{shown.summary}</p>
      <div className="mt-5 flex items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink">{shownTeacher?.name ?? translate(lang, "teacherPending")}</p>
          <p className="text-xs text-muted">{durationLabel(course.durationMinutes, lang)}</p>
        </div>
        <p className={lang === "ar" ? "text-left" : "text-right"}>
          <span className="font-display text-2xl tracking-tight">{money(course.costPerSession)}</span>
          <span className="block text-xs text-muted">{translate(lang, "perSession")}</span>
        </p>
      </div>
    </Link>
  );
}
