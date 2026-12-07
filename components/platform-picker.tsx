import { translate, type Lang } from "@/lib/i18n";
import type { LessonLocation } from "@/lib/types";
import { labelClass } from "./ui";

const places: { id: LessonLocation; label: "online" | "inPerson" }[] = [
  { id: "online", label: "online" },
  { id: "in_person", label: "inPerson" },
];

export function PlatformPicker({ defaultValue, name = "platform", lang = "en" }: { defaultValue?: string; name?: string; lang?: Lang }) {
  const t = (key: "platformWhere" | "online" | "inPerson") => translate(lang, key);
  const selected: LessonLocation = defaultValue === "in_person" ? "in_person" : "online";
  return (
    <fieldset>
      <legend className={labelClass}>{t("platformWhere")}</legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {places.map((place) => (
          <label
            key={place.id}
            className="flex cursor-pointer items-center gap-2 rounded-2xl border border-line bg-white px-3 py-2.5 text-sm has-[:checked]:border-pine has-[:checked]:bg-pine-soft"
          >
            <input type="radio" name={name} value={place.id} defaultChecked={selected === place.id} required className="mt-0.5" />
            <span className="font-semibold">{t(place.label)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
