import { ConfirmButton, StateForm, SubmitButton } from "@/components/forms";
import { Badge, Notice, fieldClass, labelClass } from "@/components/ui";
import { createCourse, deleteCourse, updateCourse } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { money } from "@/lib/format";
import type { Course } from "@/lib/types";

export const metadata = { title: "Courses" };

function CourseFields({ course, teachers }: { course?: Course; teachers: { id: string; name: string }[] }) {
  return (
    <>
      {course ? <input type="hidden" name="id" value={course.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          Title
          <input name="title" required defaultValue={course?.title} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Subject
          <input name="subject" required defaultValue={course?.subject} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Level
          <input name="level" required defaultValue={course?.level} className={fieldClass} placeholder="Beginner, all levels…" />
        </label>
        <label className={labelClass}>
          Teacher
          <select name="teacherId" required defaultValue={course?.teacherId} className={fieldClass}>
            <option value="">Choose</option>
            {teachers.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>
                {teacher.name}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Cost per session (£)
          <input name="cost" type="number" min={1} step="0.5" required defaultValue={course?.costPerSession ?? 30} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Session length
          <select name="duration" required defaultValue={course?.durationMinutes ?? 60} className={fieldClass}>
            {[30, 45, 60, 90].map((minutes) => (
              <option key={minutes} value={minutes}>
                {minutes} minutes
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className={labelClass}>
        Summary
        <input name="summary" required defaultValue={course?.summary} className={fieldClass} />
      </label>
      <label className={labelClass}>
        Description
        <textarea name="description" rows={5} defaultValue={course?.description} className={fieldClass} />
      </label>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" name="published" defaultChecked={course ? course.published : true} />
        Show on the public site
      </label>
    </>
  );
}

export default async function AdminCoursesPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  await requireUser(["admin"]);
  const { deleted } = await searchParams;
  const db = (await readDb());

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="font-display text-4xl tracking-tight">Courses</h1>
        <p className="mt-2 text-sm text-muted">
          Add a course, edit its price and teacher, or hide it. Delete removes the course and the lessons and homework attached to it.
        </p>
        {deleted ? (
          <div className="mt-4">
            <Notice>Course removed.</Notice>
          </div>
        ) : null}
      </div>
      <StateForm action={createCourse} resetOnSuccess className="grid gap-3 rounded-3xl border border-line bg-card p-5">
        <h2 className="font-display text-2xl tracking-tight">Add a course</h2>
        <CourseFields teachers={db.teachers} />
        <SubmitButton>Add course</SubmitButton>
      </StateForm>
      <div className="grid gap-4">
        {db.courses.map((course) => {
          const teacher = db.teachers.find((item) => item.id === course.teacherId);
          return (
            <details key={course.id} className="rounded-3xl border border-line bg-card p-5">
              <summary className="cursor-pointer list-none">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl tracking-tight">{course.title}</h2>
                    <p className="text-sm text-muted">
                      {teacher?.name ?? "No teacher"} · {money(course.costPerSession)} / session · {course.durationMinutes} min
                    </p>
                  </div>
                  <Badge tone={course.published ? "pine" : "neutral"}>{course.published ? "On the site" : "Hidden"}</Badge>
                </div>
              </summary>
              <StateForm action={updateCourse} className="mt-5 grid gap-3">
                <CourseFields course={course} teachers={db.teachers} />
                <SubmitButton>Save course</SubmitButton>
              </StateForm>
              <form action={deleteCourse} className="mt-3 border-t border-line pt-3">
                <input type="hidden" name="id" value={course.id} />
                <ConfirmButton
                  message={`Delete ${course.title}? Lessons and homework for this course will be removed.`}
                  className="text-sm font-semibold text-rose-800 underline"
                >
                  Delete course
                </ConfirmButton>
              </form>
            </details>
          );
        })}
      </div>
    </div>
  );
}
