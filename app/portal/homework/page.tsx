import { Badge } from "@/components/ui";
import { submitHomework } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { formatWhen } from "@/lib/format";
import { getLocale } from "@/lib/locale";
import { presentCourse } from "@/lib/localize";
import { StateForm, SubmitButton } from "@/components/forms";
import { fieldClass, labelClass } from "@/components/ui";

export const metadata = { title: "Homework" };

export default async function HomeworkPage() {
  const user = await requireUser(["student"]);
  const { lang, t } = await getLocale();
  const db = (await readDb());
  const items = db.homework
    .filter((item) => item.studentId === user.id)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));

  return (
    <div className="grid gap-4">
      <h1 className="font-display text-4xl tracking-tight">{t("homework")}</h1>
      {items.length ? (
        items.map((item) => {
          const overdue = item.status !== "reviewed" && new Date(item.dueAt).getTime() < Date.now();
          return (
            <article key={item.id} className="rounded-3xl border border-line bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl tracking-tight">{item.title}</h2>
                  <p className="text-sm text-muted">
                    {(() => { const course = db.courses.find((itemCourse) => itemCourse.id === item.courseId); return course ? presentCourse(course, lang).title : ""; })()} · {t("dueWord")} {formatWhen(item.dueAt, lang)}
                  </p>
                </div>
                <Badge tone={item.status === "reviewed" ? "pine" : overdue ? "alert" : "warn"}>
                  {item.status === "reviewed" ? t("reviewed") : item.status === "submitted" ? t("sentStatus") : overdue ? t("overdue") : t("todoStatus")}
                </Badge>
              </div>
              <p className="mt-3 text-sm leading-6 whitespace-pre-wrap">{item.instructions}</p>
              {item.status === "reviewed" ? (
                <div className="mt-4 rounded-2xl bg-pine-soft px-4 py-3 text-sm leading-6 text-pine">
                  <p className="font-semibold">{t("feedback")}</p>
                  <p className="whitespace-pre-wrap">{item.feedback}</p>
                  {item.submission ? <p className="mt-2 whitespace-pre-wrap text-ink">{t("yourAnswer")}: {item.submission}</p> : null}
                </div>
              ) : (
                <StateForm action={submitHomework} className="mt-4 grid gap-3">
                  <input type="hidden" name="homeworkId" value={item.id} />
                  <label className={labelClass}>
                    {t("yourWork")}
                    <textarea name="submission" required rows={4} defaultValue={item.submission} className={fieldClass} />
                  </label>
                  <SubmitButton>{item.submission ? t("updateAnswer") : t("sendToTeacher")}</SubmitButton>
                </StateForm>
              )}
            </article>
          );
        })
      ) : (
        <p className="text-muted">{t("homeworkEmpty")}</p>
      )}
    </div>
  );
}
