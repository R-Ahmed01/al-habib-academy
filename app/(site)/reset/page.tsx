import Link from "next/link";
import { redirect } from "next/navigation";
import { ResetForm } from "@/components/auth-forms";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { activeReset } from "@/lib/reset";

export const metadata = { title: "Choose a new password" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const { lang, t } = await getLocale();
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));
  const current = await activeReset(token);

  return (
    <div className="mx-auto max-w-xl px-5 py-14">
      <h1 className="font-display text-5xl tracking-tight">{t("resetTitle")}</h1>
      {current ? (
        <>
          <p className="mt-3 text-muted">{t("resetBody")}</p>
          <div className="mt-8 max-w-md">
            <ResetForm token={token} lang={lang} />
          </div>
        </>
      ) : (
        <>
          <p className="mt-3 text-muted">{t("resetExpired")}</p>
          <Link href="/forgot" className="mt-6 inline-block font-semibold text-pine underline">
            {t("forgot")}
          </Link>
        </>
      )}
    </div>
  );
}
