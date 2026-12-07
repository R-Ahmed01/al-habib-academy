import { getCurrentUser, homeFor } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { SiteMenu } from "./site-menu";
import { Wordmark } from "./wordmark";

export async function SiteHeader() {
  const user = await getCurrentUser();
  const { lang, t } = await getLocale();
  const account = user ? (user.role === "student" ? t("portal") : user.role === "developer" ? t("developer") : t("teacherAccount")) : "";

  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-paper/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Wordmark />
        <SiteMenu
          lang={lang}
          courses={t("courses")}
          bookNow={t("bookNow")}
          login={t("login")}
          account={account}
          accountHref={user ? homeFor(user.role) : "/login"}
          menu={t("menu")}
          close={t("close")}
        />
      </div>
    </header>
  );
}
