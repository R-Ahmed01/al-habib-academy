import { formatDay, formatTime, londonDateKey, type UiLang } from "./format";
import { upcomingSlots, type BusyTime } from "./schedule";
import type { Database } from "./types";

export type TrialSlot = { startsAt: string; label: string };
export type TrialDay = { day: string; date: string; times: TrialSlot[] };

function groupSlots(slots: { startsAt: string }[], lang: UiLang): TrialDay[] {
  const groups = new Map<string, TrialDay>();
  for (const slot of slots) {
    const date = londonDateKey(slot.startsAt);
    const current = groups.get(date) ?? { day: formatDay(slot.startsAt, lang), date, times: [] };
    current.times.push({ startsAt: slot.startsAt, label: formatTime(slot.startsAt, lang) });
    groups.set(date, current);
  }
  return [...groups.values()];
}

function trialHolds(db: Database): BusyTime[] {
  const fallbackTeacher = db.teachers[0]?.id ?? "";
  return db.trials.flatMap((trial) => {
    if (!trial.preferredTime.includes("T") || Number.isNaN(new Date(trial.preferredTime).getTime())) return [];
    const course = db.courses.find((item) => item.id === trial.courseId);
    const teacherId = course?.teacherId || fallbackTeacher;
    if (!teacherId) return [];
    const minutes = course?.durationMinutes ?? 45;
    const startsAt = new Date(trial.preferredTime).toISOString();
    return [
      {
        status: "scheduled" as const,
        teacherId,
        startsAt,
        endsAt: new Date(new Date(startsAt).getTime() + minutes * 60 * 1000).toISOString(),
      },
    ];
  });
}

export function trialDays(db: Database, courseId = "", lang: UiLang = "en"): TrialDay[] {
  const course = courseId ? db.courses.find((item) => item.id === courseId && item.published) : undefined;
  const teacherId = course?.teacherId ?? db.teachers[0]?.id ?? "";
  if (!teacherId) return [];
  const slots = upcomingSlots({
    availability: db.availability,
    bookings: [...db.bookings, ...trialHolds(db)],
    teacherId,
    durationMinutes: course?.durationMinutes ?? 45,
  });
  return groupSlots(slots, lang);
}

export function trialTimeIsFree(db: Database, courseId: string, startsAt: string) {
  return trialDays(db, courseId).some((day) => day.times.some((time) => time.startsAt === startsAt));
}
