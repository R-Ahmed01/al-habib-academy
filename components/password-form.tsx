import { updateOwnPassword } from "@/lib/actions";
import { translate, type CopyKey, type Lang } from "@/lib/i18n";
import { StateForm, SubmitButton } from "./forms";
import { fieldClass, labelClass } from "./ui";

export function PasswordForm({ lang = "en" }: { lang?: Lang }) {
  const t = (key: CopyKey) => translate(lang, key);
  return (
    <StateForm action={updateOwnPassword} className="grid gap-3" resetOnSuccess>
      <h3 className="font-display text-2xl tracking-tight">{t("password")}</h3>
      <label className={labelClass}>
        {t("currentPassword")}
        <input name="current" type="password" required autoComplete="current-password" className={fieldClass} />
      </label>
      <label className={labelClass}>
        {t("newPassword")}
        <input name="next" type="password" required minLength={8} autoComplete="new-password" className={fieldClass} />
      </label>
      <SubmitButton>{t("updatePassword")}</SubmitButton>
    </StateForm>
  );
}
