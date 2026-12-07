"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatDay, formatTime, londonDateKey, type UiLang } from "@/lib/format";
import { translate, type CopyKey, type Lang } from "@/lib/i18n";
import type { TrialDay } from "@/lib/trials";
import { labelClass } from "./ui";

const WEEKDAYS: Record<Lang, string[]> = {
  en: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
  ar: ["أحد", "إثن", "ثلا", "أرب", "خمي", "جمع", "سبت"],
};

function monthCells(year: number, month: number) {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1, 12)).getUTCDay();
  const count = new Date(Date.UTC(year, month, 0, 12)).getUTCDate();
  const cells: Array<number | null> = Array.from({ length: firstWeekday }, () => null);
  for (let day = 1; day <= count; day += 1) cells.push(day);
  while (cells.length % 7) cells.push(null);
  return cells;
}

function dateKey(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function monthTitle(year: number, month: number, lang: Lang) {
  const locale = lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB";
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, 1)));
}

function withSavedTime(days: TrialDay[], saved: string, lang: UiLang) {
  if (!saved.includes("T") || Number.isNaN(new Date(saved).getTime())) return days;
  if (days.some((day) => day.times.some((time) => time.startsAt === saved))) return days;
  const date = londonDateKey(saved);
  const next = days.map((day) => ({ ...day, times: [...day.times] }));
  const existing = next.find((day) => day.date === date);
  const time = { startsAt: saved, label: formatTime(saved, lang) };
  if (existing) existing.times.push(time);
  else next.push({ day: formatDay(saved, lang), date, times: [time] });
  for (const day of next) day.times.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  next.sort((a, b) => a.date.localeCompare(b.date));
  return next;
}

export function SlotPicker({ days, defaultValue = "", lang = "en" }: { days: TrialDay[]; defaultValue?: string; lang?: Lang }) {
  const t = (key: CopyKey) => translate(lang, key);
  const offered = useMemo(() => withSavedTime(days, defaultValue, lang), [days, defaultValue, lang]);
  const savedIsSlot = offered.some((day) => day.times.some((time) => time.startsAt === defaultValue));
  const legacy = defaultValue && !savedIsSlot ? defaultValue : "";
  const [startsAt, setStartsAt] = useState(savedIsSlot ? defaultValue : "");
  const [selectedDate, setSelectedDate] = useState(savedIsSlot ? londonDateKey(defaultValue) : "");
  const first = offered[0]?.date ?? "";
  const last = offered[offered.length - 1]?.date ?? first;
  const [cursor, setCursor] = useState(() => {
    const source = savedIsSlot ? londonDateKey(defaultValue) : first;
    const [year, month] = source.split("-").map(Number);
    return { year, month };
  });
  const rootRef = useRef<HTMLFieldSetElement>(null);

  useEffect(() => {
    const form = rootRef.current?.closest("form");
    if (!form) return;
    const onReset = () => {
      setStartsAt(savedIsSlot ? defaultValue : "");
      setSelectedDate(savedIsSlot ? londonDateKey(defaultValue) : "");
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [defaultValue, savedIsSlot]);

  const byDate = new Map(offered.map((day) => [day.date, day]));
  const selected = byDate.get(selectedDate);
  const cells = cursor.year ? monthCells(cursor.year, cursor.month) : [];
  const cursorKey = `${cursor.year}-${String(cursor.month).padStart(2, "0")}`;
  const canPrev = first && cursorKey > first.slice(0, 7);
  const canNext = last && cursorKey < last.slice(0, 7);

  function shiftMonth(step: number) {
    const next = new Date(Date.UTC(cursor.year, cursor.month - 1 + step, 1));
    setCursor({ year: next.getUTCFullYear(), month: next.getUTCMonth() + 1 });
  }

  return (
    <fieldset ref={rootRef}>
      <legend className={labelClass}>{t("chooseDateTime")}</legend>
      {offered.length ? (
        <div className="mt-2 rounded-3xl border border-line bg-white p-3">
          <div className="flex items-center justify-between gap-3">
            <button type="button" className="rounded-full px-3 py-1 text-sm font-semibold disabled:opacity-30" onClick={() => shiftMonth(-1)} disabled={!canPrev}>
              {t("previousMonth")}
            </button>
            <p className="text-sm font-semibold">{monthTitle(cursor.year, cursor.month, lang)}</p>
            <button type="button" className="rounded-full px-3 py-1 text-sm font-semibold disabled:opacity-30" onClick={() => shiftMonth(1)} disabled={!canNext}>
              {t("nextMonth")}
            </button>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted">
            {WEEKDAYS[lang].map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, index) => {
              if (!day) return <div key={`empty-${index}`} />;
              const key = dateKey(cursor.year, cursor.month, day);
              const spots = byDate.get(key)?.times.length ?? 0;
              const selectedDay = key === selectedDate;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={!spots}
                  aria-pressed={selectedDay}
                  aria-label={spots ? `${day} ${monthTitle(cursor.year, cursor.month, lang)}, ${spots} ${spots === 1 ? t("spotOne") : t("spotMany")}` : undefined}
                  onClick={() => {
                    setSelectedDate(key);
                    if (!byDate.get(key)?.times.some((time) => time.startsAt === startsAt)) setStartsAt("");
                  }}
                  className={`flex min-h-12 flex-col items-center justify-center rounded-2xl text-sm font-semibold ${
                    selectedDay ? "bg-pine text-white" : spots ? "bg-pine-soft text-ink hover:bg-pine/10" : "text-muted/40"
                  }`}
                >
                  {day}
                  {spots ? <span className={`text-[10px] leading-none ${selectedDay ? "text-gold" : "text-pine"}`}>{spots}</span> : null}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted">{t("spotsHint")}</p>
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted">{t("noTimes")}</p>
      )}

      {selected ? (
        <div className="mt-3">
          <p className="text-sm font-semibold">{selected.day}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {selected.times.map((time) => (
              <label key={time.startsAt} className="cursor-pointer rounded-full border border-line bg-white px-3 py-2 text-sm font-semibold has-[:checked]:border-pine has-[:checked]:bg-pine has-[:checked]:text-white">
                <input
                  type="radio"
                  name="preferredTime"
                  value={time.startsAt}
                  required
                  checked={startsAt === time.startsAt}
                  onChange={() => setStartsAt(time.startsAt)}
                  className="sr-only"
                />
                {time.label}
              </label>
            ))}
          </div>
        </div>
      ) : null}

      {legacy ? <input type="hidden" name="preferredTime" value={legacy} /> : null}
      {!selected && !startsAt && !legacy ? <input type="radio" name="preferredTime" required className="sr-only" tabIndex={-1} value="" /> : null}
    </fieldset>
  );
}
