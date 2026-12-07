"use client";

import { useState } from "react";
import { bookSession } from "@/lib/actions";
import { translate, type Lang } from "@/lib/i18n";
import type { LessonFormat, LessonKind, LessonLocation } from "@/lib/types";
import { StateForm, SubmitButton } from "./forms";
import { fieldClass, labelClass } from "./ui";

export function BookingForm({
  lang,
  days,
  defaultLocation = "online",
}: {
  lang: Lang;
  days: { day: string; slots: { startsAt: string; label: string }[] }[];
  defaultLocation?: LessonLocation;
}) {
  const t = (key: Parameters<typeof translate>[1]) => translate(lang, key);
  const [kind, setKind] = useState<LessonKind>("tajweed");
  const [location, setLocation] = useState<LessonLocation>(defaultLocation);
  const [format, setFormat] = useState<LessonFormat>("individual");
  const [members, setMembers] = useState([{ name: "", phone: "", email: "" }]);

  return (
    <StateForm action={bookSession} className="grid gap-6">
      <fieldset>
        <legend className="text-sm font-semibold">{t("kindLabel")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {(["memorization", "revision", "tajweed"] as const).map((item) => (
            <label key={item} className="cursor-pointer rounded-full border border-line bg-card px-3 py-2 text-sm font-semibold has-[:checked]:border-pine has-[:checked]:bg-pine has-[:checked]:text-white">
              <input type="radio" name="lessonKind" value={item} checked={kind === item} onChange={() => setKind(item)} className="sr-only" required />
              {t(item)}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-semibold">{t("locationLabel")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {(["online", "in_person"] as const).map((item) => (
            <label key={item} className="cursor-pointer rounded-full border border-line bg-card px-3 py-2 text-sm font-semibold has-[:checked]:border-pine has-[:checked]:bg-pine has-[:checked]:text-white">
              <input type="radio" name="location" value={item} checked={location === item} onChange={() => setLocation(item)} className="sr-only" required />
              {item === "online" ? t("online") : t("inPerson")}
            </label>
          ))}
        </div>
        {location === "online" ? <p className="mt-2 text-sm text-muted">{t("onlineNote")}</p> : null}
      </fieldset>

      <fieldset>
        <legend className="text-sm font-semibold">{t("formatLabel")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {(["individual", "group"] as const).map((item) => (
            <label key={item} className="cursor-pointer rounded-full border border-line bg-card px-3 py-2 text-sm font-semibold has-[:checked]:border-pine has-[:checked]:bg-pine has-[:checked]:text-white">
              <input type="radio" name="format" value={item} checked={format === item} onChange={() => setFormat(item)} className="sr-only" required />
              {t(item)}
            </label>
          ))}
        </div>
        {format === "group" ? (
          <div className="mt-4 grid gap-3">
            <p className="text-sm text-muted">{t("groupHelp")}</p>
            {members.map((member, index) => (
              <div key={index} className="grid gap-3 rounded-3xl border border-line bg-card p-4 sm:grid-cols-3">
                <label className={labelClass}>
                  {t("memberName")}
                  <input name="memberName" value={member.name} onChange={(event) => setMembers(members.map((row, rowIndex) => (rowIndex === index ? { ...row, name: event.target.value } : row)))} required className={fieldClass} />
                </label>
                <label className={labelClass}>
                  {t("memberPhone")}
                  <input name="memberPhone" value={member.phone} onChange={(event) => setMembers(members.map((row, rowIndex) => (rowIndex === index ? { ...row, phone: event.target.value } : row)))} required className={fieldClass} />
                </label>
                <label className={labelClass}>
                  {t("memberEmail")}
                  <input name="memberEmail" type="email" value={member.email} onChange={(event) => setMembers(members.map((row, rowIndex) => (rowIndex === index ? { ...row, email: event.target.value } : row)))} required className={fieldClass} />
                </label>
              </div>
            ))}
            <button type="button" className="w-fit text-sm font-semibold text-pine underline" onClick={() => setMembers([...members, { name: "", phone: "", email: "" }])}>
              {t("addStudent")}
            </button>
          </div>
        ) : null}
      </fieldset>

      <fieldset>
        <legend className="text-sm font-semibold">{t("timeLabel")}</legend>
        <div className="mt-3 grid gap-4">
          {days.map((day) => (
            <div key={day.day}>
              <p className="text-sm font-semibold">{day.day}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {day.slots.map((slot) => (
                  <label key={slot.startsAt} className="cursor-pointer rounded-full border border-line bg-card px-3 py-2 text-sm font-semibold has-[:checked]:border-pine has-[:checked]:bg-pine has-[:checked]:text-white">
                    <input type="radio" name="startsAt" value={slot.startsAt} required className="sr-only" />
                    {slot.label}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </fieldset>
      <SubmitButton>{t("requestLesson")}</SubmitButton>
    </StateForm>
  );
}
