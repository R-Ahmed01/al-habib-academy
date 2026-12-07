import { ConfirmButton, StateForm, SubmitButton } from "@/components/forms";
import { Notice, fieldClass, labelClass } from "@/components/ui";
import { createStudent, deleteStudent, updateStudent } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { PLATFORMS } from "@/lib/format";
import type { User } from "@/lib/types";

export const metadata = { title: "Students" };

function StudentFields({ student, courses, enrolled }: { student?: User; courses: { id: string; title: string }[]; enrolled: string[] }) {
  return (
    <>
      {student ? <input type="hidden" name="id" value={student.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          Name
          <input name="name" required defaultValue={student?.name} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Email
          <input name="email" type="email" required defaultValue={student?.email} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Phone
          <input name="phone" defaultValue={student?.phone} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Level
          <input name="yearGroup" defaultValue={student?.yearGroup} className={fieldClass} placeholder="Adult, age 10…" />
        </label>
      </div>
      <label className={labelClass}>
        Preferred app
        <select name="platform" required defaultValue={student?.preferredPlatform ?? "whatsapp"} className={fieldClass}>
          {PLATFORMS.map((platform) => (
            <option key={platform.id} value={platform.id}>
              {platform.label}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend className={labelClass}>Courses</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {courses.map((course) => (
            <label key={course.id} className="flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-sm">
              <input type="checkbox" name="courseId" value={course.id} defaultChecked={enrolled.includes(course.id)} />
              {course.title}
            </label>
          ))}
        </div>
      </fieldset>
      <label className={labelClass}>
        {student ? "New password" : "Password"}
        <input
          name="password"
          type="text"
          required={!student}
          minLength={student ? undefined : 8}
          className={fieldClass}
          placeholder={student ? "Leave blank to keep the current one" : "At least 8 characters"}
        />
      </label>
    </>
  );
}

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  await requireUser(["admin"]);
  const { deleted } = await searchParams;
  const db = (await readDb());
  const students = db.users.filter((user) => user.role === "student").sort((a, b) => a.name.localeCompare(b.name));
  const courses = db.courses.map((course) => ({ id: course.id, title: course.title }));

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="font-display text-4xl tracking-tight">Students</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Add a student, change their details and courses, or delete the login. Deleting also removes their lessons and homework.
        </p>
        {deleted ? (
          <div className="mt-4">
            <Notice>Student removed.</Notice>
          </div>
        ) : null}
      </div>
      <StateForm action={createStudent} resetOnSuccess className="grid gap-3 rounded-3xl border border-line bg-card p-5">
        <h2 className="font-display text-2xl tracking-tight">Add a student</h2>
        <StudentFields courses={courses} enrolled={[]} />
        <SubmitButton>Add student</SubmitButton>
      </StateForm>
      {students.map((student) => {
        const enrolled = db.enrollments.filter((item) => item.studentId === student.id).map((item) => item.courseId);
        return (
          <section key={student.id} className="rounded-3xl border border-line bg-card p-5">
            <StateForm action={updateStudent} className="grid gap-3">
              <h2 className="font-display text-2xl tracking-tight">{student.name}</h2>
              <StudentFields student={student} courses={courses} enrolled={enrolled} />
              <SubmitButton>Save student</SubmitButton>
            </StateForm>
            <form action={deleteStudent} className="mt-3 border-t border-line pt-3">
              <input type="hidden" name="id" value={student.id} />
              <ConfirmButton message={`Delete ${student.name}? Their lessons and homework will be removed.`} className="text-sm font-semibold text-rose-800 underline">
                Delete {student.name}
              </ConfirmButton>
            </form>
          </section>
        );
      })}
    </div>
  );
}
