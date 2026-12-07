import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth-forms";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { getLocale } from "@/lib/locale";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const { lang, t } = await getLocale();
  const user = await getCurrentUser();
  if (user) redirect(next && next.startsWith("/") && !next.startsWith("//") ? next : homeFor(user.role));

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-5 py-14 lg:grid-cols-2">
      <div>
        <h1 className="font-display text-5xl tracking-tight">{t("loginTitle")}</h1>
        <p className="mt-3 text-muted">{t("loginBody")}</p>
        <div className="mt-8 max-w-md">
          <LoginForm next={next ?? ""} lang={lang} />
        </div>
      </div>
      {process.env.NODE_ENV !== "production" ? (
        <aside className="h-fit rounded-3xl border border-line bg-card p-6">
          <h2 className="font-display text-2xl tracking-tight">{t("demoLogins")}</h2>
          <p className="mt-2 text-sm leading-6 text-muted">{t("demoNote")}</p>
          <dl className="mt-4 grid gap-3 text-sm">
            {[
              [t("demoStudent"), "sam@alhabib.test", "study123"],
              [t("demoTeacher"), "mohamed@alhabib.test", "teach123"],
            ].map(([role, email, password]) => (
              <div key={role} className="rounded-2xl bg-paper px-4 py-3">
                <dt className="font-semibold">{role}</dt>
                <dd className="text-muted">{email}</dd>
                <dd className="text-muted">{password}</dd>
              </div>
            ))}
          </dl>
        </aside>
      ) : null}
    </div>
  );
}
