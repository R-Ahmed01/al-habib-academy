import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth-forms";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { getLocale } from "@/lib/locale";

export const metadata = { title: "Create account" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const { lang, t } = await getLocale();
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));

  return (
    <div className="mx-auto max-w-xl px-5 py-14">
      <h1 className="font-display text-5xl tracking-tight">{t("signupTitle")}</h1>
      <p className="mt-3 text-muted">{t("signupBody")}</p>
      <div className="mt-8">
        <SignupForm next={next ?? ""} lang={lang} />
      </div>
    </div>
  );
}
