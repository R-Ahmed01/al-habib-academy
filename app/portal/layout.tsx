import { AppShell } from "@/components/shell";
import { requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(["student"]);
  const { lang, t } = await getLocale();
  const links = [
    { href: "/portal", label: t("overview") },
    { href: "/portal/sessions", label: t("sessions") },
    { href: "/portal/attendance", label: t("attendance") },
    { href: "/portal/progress", label: t("progress") },
    { href: "/portal/homework", label: t("homework") },
    { href: "/portal/book", label: t("book") },
    { href: "/portal/pay", label: t("pay") },
    { href: "/portal/profile", label: t("profile") },
    { href: "/courses", label: t("allCourses") },
  ];
  if (user.role === "developer") {
    links.push({ href: "/teach", label: t("teacherAccount") }, { href: "/admin", label: t("office") });
  }
  return (
    <AppShell area={user.role === "developer" ? t("developer") : t("portal")} userName={user.name} links={links} lang={lang} logoutLabel={t("logout")}>
      {children}
    </AppShell>
  );
}
