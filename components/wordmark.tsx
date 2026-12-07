import Link from "next/link";

export function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2.5 text-ink">
      <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="8" fill="#0e3b30" />
        <g fill="none" stroke="#e8d7a8" strokeWidth="1.4">
          <rect x="8" y="8" width="16" height="16" />
          <rect x="8" y="8" width="16" height="16" transform="rotate(45 16 16)" />
        </g>
        <circle cx="16" cy="16" r="2.1" fill="#e8d7a8" />
      </svg>
      <span className="leading-none">
        <span className="block font-arabic text-sm text-pine" lang="ar" dir="rtl">
          أكاديمية الحبيب
        </span>
        <span className="mt-0.5 block whitespace-nowrap font-display text-lg tracking-tight sm:text-xl">Al Habib Academy</span>
      </span>
    </Link>
  );
}
