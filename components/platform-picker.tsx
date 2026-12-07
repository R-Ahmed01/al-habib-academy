import { PLATFORMS } from "@/lib/format";
import { translate, type CopyKey, type Lang } from "@/lib/i18n";
import { labelClass } from "./ui";

const blurbs: Record<string, CopyKey> = {
  whatsapp: "whatsappBlurb",
  teams: "teamsBlurb",
  zoom: "zoomBlurb",
  google_meet: "meetBlurb",
};

export function PlatformPicker({ defaultValue, name = "platform", lang = "en" }: { defaultValue?: string; name?: string; lang?: Lang }) {
  const t = (key: CopyKey) => translate(lang, key);
  return (
    <fieldset>
      <legend className={labelClass}>{t("platformWhere")}</legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {PLATFORMS.map((platform) => (
          <label
            key={platform.id}
            className="flex cursor-pointer gap-2 rounded-2xl border border-line bg-white px-3 py-2.5 text-sm has-[:checked]:border-pine has-[:checked]:bg-pine-soft"
          >
            <input
              type="radio"
              name={name}
              value={platform.id}
              defaultChecked={defaultValue === platform.id}
              required
              className="mt-1"
            />
            <span>
              <span className="block font-semibold">{platform.label}</span>
              <span className="text-muted">{t(blurbs[platform.id] ?? "whatsappBlurb")}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
