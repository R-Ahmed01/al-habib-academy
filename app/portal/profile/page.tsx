import { PasswordForm } from "@/components/password-form";
import { PlatformPicker } from "@/components/platform-picker";
import { StateForm, SubmitButton } from "@/components/forms";
import { fieldClass, labelClass } from "@/components/ui";
import { updateProfile } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";

export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser(["student"]);
  const { lang, t } = await getLocale();

  return (
    <div className="grid max-w-xl gap-10">
      <div>
        <h1 className="font-display text-4xl tracking-tight">{t("profile")}</h1>
        <p className="mt-2 text-sm text-muted">{t("signedIn")} {user.email}. {t("profileHint")}</p>
      </div>
      <StateForm action={updateProfile} className="grid gap-4">
        <label className={labelClass}>
          {t("yourName")}
          <input name="name" required defaultValue={user.name} className={fieldClass} />
        </label>
        <label className={labelClass}>
          {t("phone")}
          <input name="phone" defaultValue={user.phone} className={fieldClass} />
        </label>
        <label className={labelClass}>
          {t("yearGroup")}
          <input name="yearGroup" defaultValue={user.yearGroup} className={fieldClass} />
        </label>
        <PlatformPicker defaultValue={user.preferredPlatform} lang={lang} />
        <SubmitButton>{t("saveProfile")}</SubmitButton>
      </StateForm>
      <PasswordForm lang={lang} />
    </div>
  );
}
