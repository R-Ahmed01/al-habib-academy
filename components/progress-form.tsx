import { saveProgress } from "@/lib/actions";
import { translate, type CopyKey, type Lang } from "@/lib/i18n";
import { StateForm, SubmitButton } from "./forms";
import { fieldClass, labelClass } from "./ui";
import type { User } from "@/lib/types";

export function ProgressForm({ students, lang = "en" }: { students: User[]; lang?: Lang }) {
  const t = (key: CopyKey) => translate(lang, key);
  return (
    <StateForm action={saveProgress} className="grid gap-3" resetOnSuccess>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          {t("studentLabel")}
          <select name="studentId" required className={fieldClass} defaultValue="">
            <option value="" disabled>
              {t("choose")}
            </option>
            {students.map((student) => (
              <option key={student.id} value={student.id}>
                {student.name}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          {t("surah")}
          <input name="surah" required className={fieldClass} placeholder={lang === "ar" ? "البقرة" : "Al-Baqarah"} />
        </label>
        <label className={labelClass}>
          {t("fromAyah")}
          <input name="fromAyah" type="number" min={1} required defaultValue={1} className={fieldClass} />
        </label>
        <label className={labelClass}>
          {t("toAyah")}
          <input name="toAyah" type="number" min={1} required defaultValue={1} className={fieldClass} />
        </label>
        <label className={labelClass}>
          {t("statusLabel")}
          <select name="status" className={fieldClass} defaultValue="learning">
            <option value="learning">{t("learning")}</option>
            <option value="memorized">{t("memorized")}</option>
            <option value="needs_revision">{t("needsRevision")}</option>
          </select>
        </label>
        <label className={labelClass}>
          {t("noteCol")}
          <input name="note" className={fieldClass} />
        </label>
      </div>
      <SubmitButton>{t("saveProgress")}</SubmitButton>
    </StateForm>
  );
}
