import { redirect } from "next/navigation";
import { ForgotForm } from "@/components/auth-forms";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { getLocale } from "@/lib/locale";

export const metadata = { title: "Forgot your password?" };

export default async function ForgotPage() {
  const { lang, t } = await getLocale();
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));

  return (
    <div className="mx-auto max-w-xl px-5 py-14">
      <h1 className="font-display text-5xl tracking-tight">{t("forgotTitle")}</h1>
      <p className="mt-3 text-muted">{t("forgotBody")}</p>
      <div className="mt-8 max-w-md">
        <ForgotForm lang={lang} />
      </div>
    </div>
  );
}
