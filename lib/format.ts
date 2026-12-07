import type { Attendance, PaymentStatus, Platform } from "./types";

export const PLATFORMS: { id: Platform; label: string; blurb: string }[] = [
  { id: "whatsapp", label: "WhatsApp", blurb: "A call on the number you give us." },
  { id: "teams", label: "Microsoft Teams", blurb: "Your teacher sends a Teams link." },
  { id: "zoom", label: "Zoom", blurb: "Your teacher sends a Zoom link." },
  { id: "google_meet", label: "Google Meet", blurb: "Your teacher sends a Meet link." },
];

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const AR_DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

export type UiLang = "en" | "ar";

function dateLocale(lang: UiLang = "en") {
  return lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB";
}

export function dayName(index: number, lang: UiLang = "en") {
  return (lang === "ar" ? AR_DAYS : DAY_NAMES)[index] ?? "";
}

export function platformLabel(platform: Platform) {
  return PLATFORMS.find((item) => item.id === platform)?.label ?? platform;
}

export function money(amount: number) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

export function durationLabel(minutes: number, lang: UiLang = "en") {
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    if (lang === "ar") {
      if (hours === 1) return "ساعة واحدة";
      if (hours === 2) return "ساعتان";
      return `${hours} ساعات`;
    }
    return hours === 1 ? "1 hour" : `${hours} hours`;
  }
  return lang === "ar" ? `${minutes} دقيقة` : `${minutes} min`;
}

export function minutesToHHMM(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

const TIME_ZONE = "Europe/London";

export function formatWhen(iso: string, lang: UiLang = "en") {
  return new Intl.DateTimeFormat(dateLocale(lang), {
    timeZone: TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

export function formatDay(iso: string, lang: UiLang = "en") {
  return new Intl.DateTimeFormat(dateLocale(lang), {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(iso));
}

export function londonDateKey(iso: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export function isLondonToday(iso: string) {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return londonDateKey(iso) === today;
}

export function formatTrialTime(value: string, lang: UiLang = "en") {
  if (!value.includes("T") || Number.isNaN(new Date(value).getTime())) return value;
  return formatWhen(value, lang);
}

export function formatTime(iso: string, lang: UiLang = "en") {
  return new Intl.DateTimeFormat(dateLocale(lang), {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

export function toDateTimeLocal(iso: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const hour = get("hour") === "24" ? "00" : get("hour");
  return `${get("year")}-${get("month")}-${get("day")}T${hour}:${get("minute")}`;
}

export function toDateInput(iso: string) {
  return toDateTimeLocal(iso).slice(0, 10);
}

export function dayKey(iso: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export function formatShort(iso: string, lang: UiLang = "en") {
  return new Intl.DateTimeFormat(dateLocale(lang), {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function greeting(name: string, lang: UiLang = "en") {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TIME_ZONE,
      hour: "numeric",
      hourCycle: "h23",
    }).format(new Date()),
  );
  const part =
    lang === "ar"
      ? hour < 12
        ? "صباح الخير"
        : hour < 18
          ? "طاب نهارك"
          : "مساء الخير"
      : hour < 12
        ? "Good morning"
        : hour < 18
          ? "Good afternoon"
          : "Good evening";
  const first = name.split(" ")[0];
  return lang === "ar" ? `${part}، ${first}` : `${part}, ${first}`;
}

export function attendanceLabel(attendance: Attendance, lang: UiLang = "en") {
  const labels =
    lang === "ar"
      ? { unmarked: "لم يُعلَّم", present: "حاضر", late: "متأخر", absent: "غائب" }
      : { unmarked: "Not marked", present: "Present", late: "Late", absent: "Absent" };
  return labels[attendance];
}

export function paymentLabel(status: PaymentStatus, lang: UiLang = "en") {
  const labels =
    lang === "ar"
      ? { paid: "مدفوع", waived: "معفى", unpaid: "غير مدفوع" }
      : { paid: "Paid", waived: "Waived", unpaid: "Unpaid" };
  return labels[status];
}
