import { ConfirmButton, StateForm, SubmitButton } from "@/components/forms";
import { Badge, Notice, fieldClass, labelClass } from "@/components/ui";
import { assignHomework, deleteHomework, reviewHomework, updateHomework } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { formatWhen, toDateInput } from "@/lib/format";

export const metadata = { title: "Homework" };

export default async function TeachHomeworkPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const user = await requireUser(["teacher"]);
  const db = (await readDb());
  const courses = db.courses.filter((course) => user.role === "developer" || course.teacherId === user.teacherId);
  const courseIds = new Set(courses.map((course) => course.id));
  const studentIds = [
    ...new Set([
      ...db.enrollments.filter((item) => courseIds.has(item.courseId)).map((item) => item.studentId),
      ...db.bookings.filter((item) => user.role === "developer" || item.teacherId === user.teacherId).map((item) => item.studentId),
    ]),
  ];
  const homework = db.homework
    .filter((item) => user.role === "developer" || item.teacherId === user.teacherId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="font-display text-4xl tracking-tight">Homework</h1>
        <p className="mt-2 text-sm text-muted">Assign work, edit it, review what comes back, or delete it.</p>
        {deleted ? (
          <div className="mt-4">
            <Notice>Homework removed.</Notice>
          </div>
        ) : null}
      </div>
      <StateForm action={assignHomework} resetOnSuccess className="grid gap-3 rounded-3xl border border-line bg-card p-5">
        <h2 className="font-display text-2xl tracking-tight">New piece</h2>
        <label className={labelClass}>
          Student
          <select name="studentId" required className={fieldClass}>
            <option value="">Choose</option>
            {studentIds.map((id) => (
              <option key={id} value={id}>
                {db.users.find((item) => item.id === id)?.name}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Course
          <select name="courseId" required className={fieldClass}>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Title
          <input name="title" required className={fieldClass} />
        </label>
        <label className={labelClass}>
          Instructions
          <textarea name="instructions" required rows={4} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Due date
          <input name="due" type="date" required className={fieldClass} />
        </label>
        <SubmitButton>Assign homework</SubmitButton>
      </StateForm>

      <div className="grid gap-4">
        {homework.map((item) => {
          const student = db.users.find((person) => person.id === item.studentId);
          return (
            <article key={item.id} className="rounded-3xl border border-line bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl tracking-tight">{item.title}</h2>
                  <p className="text-sm text-muted">
                    {student?.name} · {db.courses.find((course) => course.id === item.courseId)?.title} · due {formatWhen(item.dueAt)}
                  </p>
                </div>
                <Badge tone={item.status === "reviewed" ? "pine" : item.status === "submitted" ? "warn" : "neutral"}>
                  {item.status}
                </Badge>
              </div>
              {item.submission ? <p className="mt-3 rounded-2xl bg-paper px-4 py-3 text-sm leading-6 whitespace-pre-wrap">Student: {item.submission}</p> : null}
              <StateForm action={updateHomework} className="mt-4 grid gap-3">
                <input type="hidden" name="homeworkId" value={item.id} />
                <label className={labelClass}>
                  Title
                  <input name="title" required defaultValue={item.title} className={fieldClass} />
                </label>
                <label className={labelClass}>
                  Instructions
                  <textarea name="instructions" required rows={3} defaultValue={item.instructions} className={fieldClass} />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className={labelClass}>
                    Due date
                    <input name="due" type="date" required defaultValue={toDateInput(item.dueAt)} className={fieldClass} />
                  </label>
                  <label className={labelClass}>
                    Status
                    <select name="status" defaultValue={item.status} className={fieldClass}>
                      <option value="assigned">Assigned</option>
                      <option value="submitted">Submitted</option>
                      <option value="reviewed">Reviewed</option>
                    </select>
                  </label>
                </div>
                <label className={labelClass}>
                  Feedback
                  <textarea name="feedback" rows={2} defaultValue={item.feedback} className={fieldClass} />
                </label>
                <SubmitButton>Save homework</SubmitButton>
              </StateForm>
              {item.status !== "reviewed" ? (
                <StateForm action={reviewHomework} className="mt-4 grid gap-3">
                  <input type="hidden" name="homeworkId" value={item.id} />
                  <label className={labelClass}>
                    Feedback
                    <textarea name="feedback" required rows={3} defaultValue={item.feedback} className={fieldClass} />
                  </label>
                  <SubmitButton>Mark as reviewed</SubmitButton>
                </StateForm>
              ) : null}
              <form action={deleteHomework} className="mt-3 border-t border-line pt-3">
                <input type="hidden" name="homeworkId" value={item.id} />
                <ConfirmButton message={`Delete “${item.title}”?`} className="text-sm font-semibold text-rose-800 underline">
                  Delete homework
                </ConfirmButton>
              </form>
            </article>
          );
        })}
      </div>
    </div>
  );
}
