import { ConfirmButton, StateForm, SubmitButton } from "@/components/forms";
import { Badge, Notice, fieldClass, labelClass } from "@/components/ui";
import { assignHomework, deleteHomework, reviewHomework, updateHomework } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { toDateInput } from "@/lib/format";

export const metadata = { title: "Homework" };

export default async function AdminHomeworkPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  await requireUser(["admin"]);
  const { deleted } = await searchParams;
  const db = (await readDb());
  const students = db.users.filter((user) => user.role === "student");
  const homework = [...db.homework].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="font-display text-4xl tracking-tight">Homework</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Assign practice, correct the task, leave feedback, or delete it. Teachers can do the same for their own students.
        </p>
        {deleted ? (
          <div className="mt-4">
            <Notice>Homework removed.</Notice>
          </div>
        ) : null}
      </div>
      <StateForm action={assignHomework} resetOnSuccess className="grid gap-3 rounded-3xl border border-line bg-card p-5">
        <h2 className="font-display text-2xl tracking-tight">Assign homework</h2>
        <label className={labelClass}>
          Student
          <select name="studentId" required className={fieldClass}>
            <option value="">Choose</option>
            {students.map((student) => (
              <option key={student.id} value={student.id}>
                {student.name}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Course
          <select name="courseId" required className={fieldClass}>
            {db.courses.map((course) => (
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
      {homework.map((item) => {
        const student = db.users.find((person) => person.id === item.studentId);
        const course = db.courses.find((entry) => entry.id === item.courseId);
        return (
          <section key={item.id} className="rounded-3xl border border-line bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl tracking-tight">{item.title}</h2>
              <Badge tone={item.status === "reviewed" ? "pine" : item.status === "submitted" ? "warn" : "neutral"}>{item.status}</Badge>
            </div>
            <p className="text-sm text-muted">
              {student?.name} · {course?.title}
            </p>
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
              <StateForm action={reviewHomework} className="mt-3 grid gap-3">
                <input type="hidden" name="homeworkId" value={item.id} />
                <label className={labelClass}>
                  Mark reviewed with this comment
                  <textarea name="feedback" required rows={2} defaultValue={item.feedback} className={fieldClass} />
                </label>
                <SubmitButton>Mark as reviewed</SubmitButton>
              </StateForm>
            ) : null}
            <form action={deleteHomework} className="mt-3 border-t border-line pt-3">
              <input type="hidden" name="homeworkId" value={item.id} />
              <ConfirmButton message={`Delete “${item.title}” for ${student?.name ?? "this student"}?`} className="text-sm font-semibold text-rose-800 underline">
                Delete homework
              </ConfirmButton>
            </form>
          </section>
        );
      })}
    </div>
  );
}
