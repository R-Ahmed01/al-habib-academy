import Link from "next/link";
import { CourseCard } from "@/components/course-card";
import { Avatar } from "@/components/ui";
import { readDb } from "@/lib/db";
import { dayName } from "@/lib/format";
import { getLocale } from "@/lib/locale";
import { presentCourse, presentTeacher } from "@/lib/localize";
import type { Teacher } from "@/lib/types";

const quotes = [
  {
    name: "Yusuf Rahman",
    cityEn: "Manchester",
    cityAr: "مانشستر",
    en: "He stopped me on one madd and would not move on until it was clean. My recitation is slower now, and it is right.",
    ar: "أوقفني عند مدّ واحد ولم يكمل حتى صار صحيحًا. تلاوتي أبطأ الآن، وهي صحيحة.",
  },
  {
    name: "Maryam Hussain",
    cityEn: "Birmingham",
    cityAr: "برمنغهام",
    en: "I book after school from Birmingham. The Zoom link arrives with the confirmation, and I can see exactly which ayah I have memorised.",
    ar: "أحجز بعد المدرسة من برمنغهام. يصل رابط زووم مع التأكيد، وأرى بالضبط ما حفظته من الآيات.",
  },
  {
    name: "Ibrahim Adeyemi",
    cityEn: "London",
    cityAr: "لندن",
    en: "Revision used to be guessing. Now I open my account, see the surah, and know what to read before the next lesson.",
    ar: "كانت المراجعة تخمينًا. الآن أفتح حسابي، أرى السورة، وأعرف ماذا أقرأ قبل الدرس التالي.",
  },
];

export default async function HomePage() {
  const { lang, t } = await getLocale();
  const db = (await readDb());
  const courses = db.courses.filter((course) => course.published);
  const [teacher, ...otherTeachers] = db.teachers;
  const days = teacher ? teachingDays(db.availability, teacher.id, lang) : [];

  return (
    <div>
      <section className="relative min-h-[78vh] overflow-hidden bg-pine text-paper">
        <img src="/teacher-banner.jpg" alt="" className="absolute inset-0 h-full w-full object-cover object-[68%_18%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-pine/90 via-pine/75 to-pine/25" />
        <div className="relative mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-end px-5 py-14 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">{t("heroKicker")}</p>
          <h1 className="mt-3 max-w-3xl font-display text-5xl leading-[0.95] tracking-tight sm:text-7xl">{teacher ? presentTeacher(teacher, lang).name : "Qari Mohamed Shuayr al-Azhari"}</h1>
          <p className="mt-4 max-w-xl text-lg leading-8 text-paper/85">{t("heroBody")}</p>
          <Link href="/portal/book" className="mt-8 w-fit rounded-full bg-gold px-6 py-3.5 text-base font-semibold text-ink hover:bg-white">
            {t("bookNow")}
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl items-stretch gap-6 px-5 py-14 lg:grid-cols-2">
        <figure className="overflow-hidden rounded-[2rem] border border-line bg-card lg:self-start">
          <video className="aspect-video w-full bg-ink" controls playsInline preload="metadata" poster="/teacher-banner.jpg">
            <source src="/recitation.mp4" type="video/mp4" />
          </video>
        </figure>
        {teacher ? <TeacherPanel teacher={presentTeacher(teacher, lang)} days={days} heading={t("teacherHeading")} /> : null}
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-4">
        <h2 className="font-display text-4xl tracking-tight">{t("testimonialsTitle")}</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {quotes.map((quote) => (
            <figure key={quote.name} className="rounded-3xl border border-line bg-card p-5">
              <blockquote className="text-sm leading-7">“{lang === "ar" ? quote.ar : quote.en}”</blockquote>
              <figcaption className="mt-4 text-sm font-semibold">
                {quote.name}
                <span className="mt-1 block font-normal text-muted">{lang === "ar" ? quote.cityAr : quote.cityEn}, {lang === "ar" ? "إنجلترا" : "England"}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section id="courses" className="mx-auto max-w-6xl px-5 py-16">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-4xl tracking-tight">{t("courses")}</h2>
          <Link href="/courses" className="hidden text-sm font-semibold text-pine underline sm:inline">
            {t("allCourses")}
          </Link>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <CourseCard key={course.id} course={presentCourse(course, lang)} teacher={db.teachers.find((item) => item.id === course.teacherId)} lang={lang} />
          ))}
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-5 pb-16">
        <div className="rounded-[2rem] bg-pine px-6 py-10 text-paper sm:px-10">
          <h2 className="font-display text-4xl tracking-tight">{t("howTitle")}</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              [t("how1t"), t("how1b")],
              [t("how2t"), t("how2b")],
              [t("how3t"), t("how3b")],
            ].map(([title, body], index) => (
              <li key={title}>
                <p className="font-display text-3xl text-gold">0{index + 1}</p>
                <h3 className="mt-3 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-paper/75">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {otherTeachers.length ? (
        <section className="mx-auto max-w-6xl px-5 pb-16">
          <h2 className="font-display text-4xl tracking-tight">{t("teachersHeading")}</h2>
          <div className="mt-8 grid gap-4 lg:grid-cols-3">
            {otherTeachers.map((person) => {
              return <TeacherPanel key={person.id} teacher={presentTeacher(person, lang)} days={teachingDays(db.availability, person.id, lang)} compact />;
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}

const WEEK_FROM_MONDAY = [1, 2, 3, 4, 5, 6, 0];

function teachingDays(availability: { teacherId: string; dayOfWeek: number }[], teacherId: string, lang: "en" | "ar") {
  const open = new Set(availability.filter((item) => item.teacherId === teacherId).map((item) => item.dayOfWeek));
  return WEEK_FROM_MONDAY.filter((day) => open.has(day)).map((day) => dayName(day, lang));
}

function TeacherPanel({
  teacher,
  days,
  heading,
  compact = false,
}: {
  teacher: Teacher;
  days: string[];
  heading?: string;
  compact?: boolean;
}) {
  return (
    <article className={`flex h-full flex-col rounded-[2rem] border border-line bg-card ${compact ? "p-5" : "p-8"}`}>
      {compact ? <Avatar name={teacher.name} /> : null}
      {heading ? <p className="text-xs font-semibold uppercase tracking-[0.18em] text-persimmon">{heading}</p> : null}
      <h2 className={`text-balance font-display tracking-tight ${compact ? "mt-4 text-2xl" : "mt-3 text-4xl leading-tight sm:text-5xl"}`}>
        {teacher.name.replaceAll("-", "\u2011")}
      </h2>
      <p className="mt-3 text-sm font-semibold text-pine">{teacher.subjects.join(" · ")}</p>
      <p className={`leading-7 text-muted ${compact ? "mt-4 text-sm" : "mt-5 text-base"}`}>{teacher.bio}</p>
      {days.length ? (
        <ul className="mt-auto flex flex-wrap gap-2 pt-8">
          {days.map((day) => (
            <li key={day} className="rounded-full border border-line bg-paper px-3 py-1 text-sm font-semibold">
              {day}
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}
