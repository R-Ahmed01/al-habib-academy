import { translate, type Lang } from "@/lib/i18n";
import type { LessonLocation } from "@/lib/types";

export function MeetingLine({ value, location, lang = "en" }: { value: string; location: LessonLocation; lang?: Lang }) {
  if (location !== "online") return null;
  const link = value.startsWith("http://") || value.startsWith("https://") ? value : "";
  return (
    <div className="grid gap-1">
      <p className="text-sm text-muted">{translate(lang, "onlineNote")}</p>
      {link ? (
        <a href={link} className="break-all text-sm font-semibold text-pine underline" target="_blank" rel="noreferrer">
          {link}
        </a>
      ) : null}
    </div>
  );
}
