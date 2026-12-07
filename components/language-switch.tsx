"use client";

import { usePathname } from "next/navigation";
import { setLanguage } from "@/lib/actions";
import type { Lang } from "@/lib/i18n";

export function LanguageSwitch({ lang }: { lang: Lang }) {
  const pathname = usePathname();

  return (
    <form action={setLanguage} className="flex rounded-full border border-line bg-card p-0.5 text-xs font-semibold">
      <input type="hidden" name="next" value={pathname} />
      <button type="submit" name="lang" value="en" className={`rounded-full px-2.5 py-1 ${lang === "en" ? "bg-ink text-paper" : "text-ink"}`}>
        EN
      </button>
      <button type="submit" name="lang" value="ar" className={`rounded-full px-2.5 py-1 ${lang === "ar" ? "bg-ink text-paper" : "text-ink"}`}>
        عربي
      </button>
    </form>
  );
}
