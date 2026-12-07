import Link from "next/link";
import { formatTime, londonDateKey, type UiLang } from "@/lib/format";
import { translate, type Lang } from "@/lib/i18n";

const WEEKDAYS: Record<Lang, string[]> = {
  en: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
  ar: ["أحد", "إثن", "ثلا", "أرب", "خمي", "جمع", "سبت"],
};

export type CalendarBooking = {
  id: string;
  startsAt: string;
  studentName: string;
  pending: boolean;
};

function londonParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? "0");
  return { year: get("year"), month: get("month"), day: get("day") };
}

export function currentLondonMonth() {
  const { year, month } = londonParts();
  return { year, month };
}

export function parseMonth(value: string | undefined) {
  const match = /^(\d{4})-(\d{2})$/.exec(value ?? "");
  if (!match) return currentLondonMonth();
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return currentLondonMonth();
  return { year, month };
}

function shiftMonth(year: number, month: number, delta: number) {
  const next = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: next.getUTCFullYear(), month: next.getUTCMonth() + 1 };
}

function monthKey(year: number, month: number) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

function monthCells(year: number, month: number) {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1, 12)).getUTCDay();
  const count = new Date(Date.UTC(year, month, 0, 12)).getUTCDate();
  const cells: Array<number | null> = Array.from({ length: firstWeekday }, () => null);
  for (let day = 1; day <= count; day += 1) cells.push(day);
  while (cells.length % 7) cells.push(null);
  return cells;
}

function monthTitle(year: number, month: number, lang: Lang) {
  const locale = lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB";
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export function MonthCalendar({
  year,
  month,
  bookings,
  lang,
}: {
  year: number;
  month: number;
  bookings: CalendarBooking[];
  lang: Lang;
}) {
  const t = (key: "previousMonth" | "nextMonth" | "calendarLead" | "calendarHint" | "calendarEmpty" | "pending") => translate(lang, key);
  const today = londonParts();
  const todayKey = `${today.year}-${String(today.month).padStart(2, "0")}-${String(today.day).padStart(2, "0")}`;
  const prefix = monthKey(year, month);
  const byDay = new Map<string, CalendarBooking[]>();
  for (const booking of bookings) {
    const key = londonDateKey(booking.startsAt);
    if (!key.startsWith(prefix)) continue;
    byDay.set(key, [...(byDay.get(key) ?? []), booking]);
  }
  const previous = shiftMonth(year, month, -1);
  const next = shiftMonth(year, month, 1);
  const cells = monthCells(year, month);
  const bookedCount = [...byDay.values()].reduce((sum, day) => sum + day.length, 0);

  return (
    <section className="rounded-3xl border border-line bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl tracking-tight">{t("calendarLead")}</h2>
          <p className="mt-1 text-sm text-muted">{t("calendarHint")}</p>
        </div>
        <p className="text-sm font-semibold">{monthTitle(year, month, lang)}</p>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <Link href={`/teach?month=${monthKey(previous.year, previous.month)}`} className="rounded-full px-3 py-1 text-sm font-semibold underline">
          {t("previousMonth")}
        </Link>
        <Link href={`/teach?month=${monthKey(next.year, next.month)}`} className="rounded-full px-3 py-1 text-sm font-semibold underline">
          {t("nextMonth")}
        </Link>
      </div>
      <div className="mt-3 overflow-x-auto">
        <div className="min-w-[44rem]">
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted">
            {WEEKDAYS[lang].map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, index) => {
              if (!day) return <div key={`empty-${index}`} className="min-h-24" />;
              const key = `${prefix}-${String(day).padStart(2, "0")}`;
              const dayBookings = byDay.get(key) ?? [];
              const isToday = key === todayKey;
              return (
                <div key={key} className={`min-h-24 rounded-2xl border p-1.5 ${isToday ? "border-pine bg-pine-soft" : "border-line bg-white"}`}>
                  <p className={`text-xs font-semibold ${isToday ? "text-pine" : ""}`}>{day}</p>
                  <ul className="mt-1 grid gap-1">
                    {dayBookings.map((booking) => (
                      <li key={booking.id}>
                        <a href={`#booking-${booking.id}`} className="block rounded-lg bg-white/80 px-1 py-0.5 text-[11px] leading-snug text-ink hover:bg-pine hover:text-white">
                          <span className="font-semibold">{formatTime(booking.startsAt, lang as UiLang)}</span> {booking.studentName}
                          {booking.pending ? <span className="mt-0.5 block text-[10px]">{t("pending")}</span> : null}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {bookedCount === 0 ? <p className="mt-3 text-sm text-muted">{t("calendarEmpty")}</p> : null}
    </section>
  );
}
