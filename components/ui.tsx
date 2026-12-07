import type { ReactNode } from "react";

export const fieldClass =
  "mt-1 w-full rounded-2xl border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine focus:ring-2 focus:ring-pine/15";

export const labelClass = "block text-sm font-semibold text-ink";

export const primaryButton =
  "inline-flex items-center justify-center rounded-full bg-pine px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-pine/90 disabled:opacity-60";

export const accentButton =
  "inline-flex items-center justify-center rounded-full bg-persimmon px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-persimmon-deep disabled:opacity-60";

export const ghostButton =
  "inline-flex items-center justify-center rounded-full border border-line bg-card px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-ink disabled:opacity-60";

const tones = {
  neutral: "bg-paper text-ink",
  pine: "bg-pine-soft text-pine",
  warn: "bg-amber-50 text-amber-900",
  alert: "bg-rose-50 text-rose-800",
  solid: "bg-ink text-paper",
};

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: keyof typeof tones }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function Avatar({ name }: { name: string }) {
  const titles = new Set(["ustadh", "ustadha", "sheikh", "shaykh", "qari"]);
  const initials = name
    .split(" ")
    .map((part) => part.replace(/[.'’]/g, ""))
    .filter((part) => part && !titles.has(part.toLowerCase()))
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  return (
    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-pine text-sm font-semibold text-white">
      {initials}
    </span>
  );
}

export function Notice({ children, tone = "pine" }: { children: ReactNode; tone?: "pine" | "warn" }) {
  const styles = tone === "warn" ? "border-amber-200 bg-amber-50 text-amber-950" : "border-pine/15 bg-pine-soft text-pine";
  return <p className={`rounded-2xl border px-4 py-3 text-sm ${styles}`}>{children}</p>;
}
