import { ConfirmButton, StateForm, SubmitButton } from "@/components/forms";
import { Notice, fieldClass, labelClass } from "@/components/ui";
import { createTrial, deleteTrial, updateTrial } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { SlotPicker } from "@/components/slot-picker";
import { PLATFORMS, formatShort } from "@/lib/format";
import { trialDays } from "@/lib/trials";
import type { TrialRequest } from "@/lib/types";

export const metadata = { title: "Trials" };

function TrialFields({
  trial,
  courses,
  days,
}: {
  trial?: TrialRequest;
  courses: { id: string; title: string }[];
  days: ReturnType<typeof trialDays>;
}) {
  return (
    <>
      {trial ? <input type="hidden" name="id" value={trial.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          Name
          <input name="name" required defaultValue={trial?.name} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Email
          <input name="email" type="email" required defaultValue={trial?.email} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Phone
          <input name="phone" required defaultValue={trial?.phone} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Course
          <select name="courseId" defaultValue={trial?.courseId ?? ""} className={fieldClass}>
            <option value="">Not sure yet</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          App
          <select name="platform" required defaultValue={trial?.platform ?? "whatsapp"} className={fieldClass}>
            {PLATFORMS.map((platform) => (
              <option key={platform.id} value={platform.id}>
                {platform.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <SlotPicker days={days} defaultValue={trial?.preferredTime ?? ""} />
      <label className={labelClass}>
        Message
        <textarea name="message" rows={3} defaultValue={trial?.message} className={fieldClass} />
      </label>
    </>
  );
}

export default async function TrialsPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  await requireUser(["admin"]);
  const { deleted } = await searchParams;
  const db = (await readDb());
  const courses = db.courses.map((course) => ({ id: course.id, title: course.title }));

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-display text-4xl tracking-tight">Trial requests</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Add a request that came in by phone, correct the details, or delete one. Nothing is emailed automatically.
        </p>
        {deleted ? (
          <div className="mt-4">
            <Notice>Trial request removed.</Notice>
          </div>
        ) : null}
      </div>
      <StateForm action={createTrial} resetOnSuccess className="grid gap-3 rounded-3xl border border-line bg-card p-5">
        <h2 className="font-display text-2xl tracking-tight">Add a trial request</h2>
        <TrialFields courses={courses} days={trialDays(db, "")} />
        <SubmitButton>Add trial request</SubmitButton>
      </StateForm>
      {db.trials.map((trial) => (
        <section key={trial.id} className="rounded-3xl border border-line bg-card p-5">
          <StateForm action={updateTrial} className="grid gap-3">
            <h2 className="font-display text-2xl tracking-tight">{trial.name}</h2>
            <p className="text-sm text-muted">Received {formatShort(trial.createdAt)}</p>
            <TrialFields trial={trial} courses={courses} days={trialDays(db, trial.courseId)} />
            <SubmitButton>Save trial request</SubmitButton>
          </StateForm>
          <form action={deleteTrial} className="mt-3 border-t border-line pt-3">
            <input type="hidden" name="id" value={trial.id} />
            <ConfirmButton message={`Delete the trial request from ${trial.name}?`} className="text-sm font-semibold text-rose-800 underline">
              Delete request
            </ConfirmButton>
          </form>
        </section>
      ))}
    </div>
  );
}
