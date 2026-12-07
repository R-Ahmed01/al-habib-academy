import type { Currency, LessonKind, PayCountry } from "./types";

export const ZOOM_LINK = "https://zoom.us/j/alhabib-demo";

export const LESSONS: { id: LessonKind; gbp: number; minutes: number }[] = [
  { id: "memorization", gbp: 28, minutes: 45 },
  { id: "revision", gbp: 25, minutes: 45 },
  { id: "tajweed", gbp: 25, minutes: 45 },
];

export const CURRENCIES: Currency[] = ["GBP", "USD", "EGP"];

export const COUNTRIES: { id: PayCountry; currency: Currency }[] = [
  { id: "england", currency: "GBP" },
  { id: "usa", currency: "USD" },
  { id: "egypt", currency: "EGP" },
];

const RATES: Record<Currency, number> = {
  GBP: 1,
  USD: 1.27,
  EGP: 64.5,
};

export function lessonById(id: string) {
  return LESSONS.find((item) => item.id === id) ?? null;
}

export function convertFromGbp(gbp: number, currency: Currency) {
  const raw = gbp * RATES[currency];
  return currency === "EGP" ? Math.round(raw) : Math.round(raw * 100) / 100;
}

export function formatMoney(amount: number, currency: Currency, lang: "en" | "ar" = "en") {
  const locale = currency === "EGP" ? (lang === "ar" ? "ar-EG" : "en-EG") : currency === "USD" ? "en-US" : "en-GB";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "EGP" ? 0 : 2,
  }).format(amount);
}

export function whatsAppLink(phone: string, body: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 8) return "";
  const intl = digits.startsWith("0") ? `44${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(body)}`;
}

export function mailLink(email: string, subject: string, body: string) {
  if (!email.includes("@")) return "";
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
