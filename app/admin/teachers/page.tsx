import { ConfirmButton, StateForm, SubmitButton } from "@/components/forms";
import { Notice, fieldClass, labelClass } from "@/components/ui";
import { createTeacher, deleteTeacher, updateTeacher } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { DAY_NAMES, minutesToHHMM } from "@/lib/format";

export const metadata = { title: "Teachers" };

export default async function TeachersPage({ searchParams }: { searchParams: Promise<{ deleted?: string; error?: string }> }) {
  await requireUser(["admin"]);
  const { deleted, error } = await searchParams;
  const db = (await readDb());

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="font-display text-4xl tracking-tight">Teachers</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Hours here are what students can book. One window per day. New teachers start with Tuesday and Thursday, 16:00–19:00. To remove a teacher who still has courses, tick “Also remove their courses”, or give those courses to someone else first.
        </p>
        {deleted ? <div className="mt-4"><Notice>Teacher removed.</Notice></div> : null}
        {error === "courses" ? (
          <div className="mt-4">
            <Notice tone="warn">That teacher still has courses. Tick “Also remove their courses”, or edit each course and choose another teacher.</Notice>
          </div>
        ) : null}
      </div>
      <StateForm action={createTeacher} resetOnSuccess className="grid gap-3 rounded-3xl border border-line bg-card p-5">
        <h2 className="font-display text-2xl tracking-tight">Add a teacher</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={labelClass}>
            Name
            <input name="name" required className={fieldClass} />
          </label>
          <label className={labelClass}>
            Login email
            <input name="email" type="email" required className={fieldClass} />
          </label>
        </div>
        <label className={labelClass}>
          Temporary password
          <input name="password" type="text" required minLength={8} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Subjects
          <input name="subjects" required className={fieldClass} placeholder="Tajweed, Maqamat" />
        </label>
        <label className={labelClass}>
          Bio
          <textarea name="bio" rows={3} className={fieldClass} />
        </label>
        <SubmitButton>Add teacher</SubmitButton>
      </StateForm>

      {db.teachers.map((teacher) => {
        const courseCount = db.courses.filter((course) => course.teacherId === teacher.id).length;
        return (
        <section key={teacher.id} className="grid gap-3 rounded-3xl border border-line bg-card p-5">
        <StateForm action={updateTeacher} className="grid gap-3">
          <h2 className="font-display text-2xl tracking-tight">{teacher.name}</h2>
          <p className="text-sm text-muted">{teacher.email}</p>
          <input type="hidden" name="id" value={teacher.id} />
          <label className={labelClass}>
            Name
            <input name="name" required defaultValue={teacher.name} className={fieldClass} />
          </label>
          <label className={labelClass}>
            Subjects, separated by commas
            <input name="subjects" required defaultValue={teacher.subjects.join(", ")} className={fieldClass} />
          </label>
          <label className={labelClass}>
            Bio
            <textarea name="bio" rows={3} defaultValue={teacher.bio} className={fieldClass} />
          </label>
          <label className={labelClass}>
            New password
            <input name="password" type="text" className={fieldClass} placeholder="Leave blank to keep the current one" />
          </label>
          <fieldset className="grid gap-2">
            <legend className={labelClass}>Weekly hours, London time</legend>
            {DAY_NAMES.map((day, index) => {
              const window = db.availability.find((item) => item.teacherId === teacher.id && item.dayOfWeek === index);
              return (
                <div key={day} className="grid grid-cols-[140px_1fr_1fr] items-center gap-2 text-sm">
                  <label className="flex items-center gap-2 font-semibold">
                    <input type="checkbox" name={`day_${index}`} defaultChecked={Boolean(window)} />
                    {day}
                  </label>
                  <input type="time" name={`start_${index}`} defaultValue={window ? minutesToHHMM(window.startMinutes) : "16:00"} className={fieldClass} />
                  <input type="time" name={`end_${index}`} defaultValue={window ? minutesToHHMM(window.endMinutes) : "19:00"} className={fieldClass} />
                </div>
              );
            })}
          </fieldset>
          <SubmitButton>Save teacher</SubmitButton>
        </StateForm>
          <form action={deleteTeacher} className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
            <input type="hidden" name="id" value={teacher.id} />
            {courseCount > 0 ? (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="alsoCourses" />
                Also remove their {courseCount} {courseCount === 1 ? "course" : "courses"}
              </label>
            ) : null}
            <ConfirmButton
              message={
                courseCount > 0
                  ? `Delete ${teacher.name}? Their login will go. Courses are removed only if you ticked the box.`
                  : `Delete ${teacher.name}? Their login and hours will be removed.`
              }
              className="text-sm font-semibold text-rose-800 underline"
            >
              Delete {teacher.name}
            </ConfirmButton>
          </form>
        </section>
        );
      })}
    </div>
  );
}
