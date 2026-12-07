"use client";

import { useEffect, useState } from "react";
import { submitTrial } from "@/lib/actions";
import { PLATFORMS } from "@/lib/format";
import { translate, type CopyKey, type Lang } from "@/lib/i18n";
import type { TrialDay } from "@/lib/trials";
import { StateForm, SubmitButton } from "./forms";
import { SlotPicker } from "./slot-picker";
import { accentButton, fieldClass, labelClass } from "./ui";

type TrialCourse = { id: string; title: string; days: TrialDay[] };

export function OpenTrialButton({
  courseId,
  children,
  className,
}: {
  courseId?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={className ?? accentButton}
      onClick={() => window.dispatchEvent(new CustomEvent("open-trial", { detail: { courseId: courseId ?? "" } }))}
    >
      {children}
    </button>
  );
}

export function TrialButton({ courses, openDays, lang }: { courses: TrialCourse[]; openDays: TrialDay[]; lang: Lang }) {
  const t = (key: CopyKey) => translate(lang, key);
  const [open, setOpen] = useState(false);
  const [courseId, setCourseId] = useState("");
  const days = courses.find((course) => course.id === courseId)?.days ?? openDays;

  useEffect(() => {
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<{ courseId?: string }>).detail;
      setCourseId(detail?.courseId ?? "");
      setOpen(true);
    };
    window.addEventListener("open-trial", onOpen);
    return () => window.removeEventListener("open-trial", onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setCourseId("");
          setOpen(true);
        }}
        className="fixed right-5 bottom-5 z-40 flex items-center gap-2 rounded-full bg-persimmon px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-persimmon/30 hover:bg-persimmon-deep"
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-70" />
          <span className="relative h-2.5 w-2.5 rounded-full bg-white" />
        </span>
        {t("bookTrial")}
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" role="presentation">
          <button type="button" aria-label={t("close")} className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="trial-title"
            className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-card p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-persimmon">{t("trialKicker")}</p>
                <h2 id="trial-title" className="mt-1 font-display text-3xl tracking-tight">
                  {t("trialTitle")}
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted">{t("trialIntro")}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full px-2 py-1 text-sm text-muted hover:bg-paper" aria-label={t("close")}>
                {t("close")}
              </button>
            </div>

            <StateForm action={submitTrial} className="mt-5 grid gap-4" resetOnSuccess>
              <div className="hidden" aria-hidden="true">
                <label>
                  Company
                  <input name="company" tabIndex={-1} autoComplete="off" />
                </label>
              </div>
              <label className={labelClass}>
                {t("yourName")}
                <input name="name" required className={fieldClass} autoComplete="name" />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={labelClass}>
                  {t("email")}
                  <input name="email" type="email" required className={fieldClass} autoComplete="email" />
                </label>
                <label className={labelClass}>
                  {t("phone")}
                  <input name="phone" required className={fieldClass} autoComplete="tel" placeholder="07…" />
                </label>
              </div>
              <label className={labelClass}>
                {t("courses")}
                <select
                  name="courseId"
                  className={fieldClass}
                  value={courseId}
                  onChange={(event) => setCourseId(event.target.value)}
                >
                  <option value="">{t("notSure")}</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title}
                    </option>
                  ))}
                </select>
              </label>
              <fieldset>
                <legend className={labelClass}>{t("preferredApp")}</legend>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {PLATFORMS.map((platform) => (
                    <label key={platform.id} className="flex cursor-pointer items-center gap-2 rounded-2xl border border-line bg-white px-3 py-2 text-sm has-[:checked]:border-pine has-[:checked]:bg-pine-soft">
                      <input type="radio" name="platform" value={platform.id} required />
                      {platform.label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <SlotPicker key={courseId || "open"} days={days} lang={lang} />
              <label className={labelClass}>
                {t("noteCol")}
                <textarea name="message" rows={3} className={fieldClass} />
              </label>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted">{t("trialHaveLogin")}</p>
                <SubmitButton className={accentButton}>{t("requestTrial")}</SubmitButton>
              </div>
            </StateForm>
          </div>
        </div>
      ) : null}
    </>
  );
}
