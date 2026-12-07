import { AppShell } from "@/components/shell";
import { requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { staffLinks } from "@/lib/staff-nav";

export default async function TeachLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(["teacher"]);
  const { lang, t } = await getLocale();
  return (
    <AppShell
      area={user.role === "developer" ? t("developer") : t("teacherAccount")}
      userName={user.name}
      links={staffLinks(t, { portal: user.role === "developer" })}
      lang={lang}
      logoutLabel={t("logout")}
    >
      {children}
    </AppShell>
  );
}
