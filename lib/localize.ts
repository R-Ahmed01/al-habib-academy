import type { UiLang } from "./format";
import type { Course, Teacher } from "./types";

const subjects: Record<string, string> = {
  Tajweed: "تجويد",
  Maqamat: "مقامات",
  Quran: "القرآن",
};

const levels: Record<string, string> = {
  "All levels": "كل المستويات",
  "After basic tajweed": "بعد التجويد الأساسي",
};

const courses: Record<string, Pick<Course, "title" | "subject" | "level" | "summary" | "description">> = {
  tajweed: {
    title: "تجويد",
    subject: "القرآن",
    level: "كل المستويات",
    summary: "قواعد التلاوة الصحيحة، تُسمع وتُصحَّح وجهًا لوجه.",
    description:
      "المخارج وصفات الحروف والمد والغنّة وأحكام النون الساكنة والميم الساكنة. نأخذ مقطعًا قصيرًا، ونستمع إليه جيدًا، ونخرج بنقطة أو نقطتين للتدريب.\n\nيناسب من يبدأ، ومن يقرأ ويريد تصحيح الأخطاء.",
  },
  maqamat: {
    title: "مقامات",
    subject: "القرآن",
    level: "بعد التجويد الأساسي",
    summary: "مقامات التلاوة، تُتعلَّم بضبط لا بتقليد فقط.",
    description:
      "لمن يقرأ بتجويد أساسي. نتعلّم المقامات المستخدمة في التلاوة، وكيف ننتقل بينها، وكيف تبقى أحكام التجويد مع تغيّر اللحن.\n\nأحضر سورة قصيرة تعرفها. الدرس استماع وتكرار وتشكيل للصوت.",
  },
  "whole-recitation": {
    title: "ختم القرآن",
    subject: "القرآن",
    level: "كل المستويات",
    summary: "اقرأ المصحف مع المعلّم من الصفحة التي وصلت إليها.",
    description:
      "قراءة ثابتة للقرآن وجهًا لوجه. تتلو، ويوقفك القارئ محمد عند حرف أو مدّ أو وقف يحتاج إلى عمل، ثم تكمل. المبتدئ يبدأ من الفاتحة، وغير ذلك يكمل من حيث وصل.\n\nكل حصة ساعة. المقصود ختمة متقنة لا سباق.",
  },
};

export function subjectLabel(subject: string, lang: UiLang) {
  if (lang !== "ar") return subject;
  return subjects[subject] ?? subject;
}

export function presentCourse(course: Course, lang: UiLang): Course {
  if (lang !== "ar") return course;
  const copy = courses[course.slug];
  if (copy) return { ...course, ...copy };
  return {
    ...course,
    subject: subjects[course.subject] ?? course.subject,
    level: levels[course.level] ?? course.level,
  };
}

export function presentTeacher(teacher: Teacher, lang: UiLang): Teacher {
  if (lang !== "ar") return teacher;
  const known = teacher.id === "tch_mohamed" || teacher.name.includes("Shuayr");
  return {
    ...teacher,
    name: known ? "القارئ محمد شعير الأزهري" : teacher.name,
    bio: known
      ? "يستمع القارئ محمد إلى التلاوة ويصحّحها حرفًا حرفًا. يدرّس التجويد والمقامات وختم القرآن، على قدر الطالب."
      : teacher.bio,
    subjects: teacher.subjects.map((subject) => subjects[subject] ?? subject),
  };
}
