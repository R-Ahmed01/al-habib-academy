import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { Wordmark } from "./wordmark";

export async function SiteFooter() {
  const { t } = await getLocale();
  const links = [
    [t("courses"), "/courses"],
    [t("how"), "/#how"],
    [t("createAccount"), "/signup"],
    [t("login"), "/login"],
  ] as const;

  return (
    <footer className="mt-20 border-t border-line">
      <div className="mx-auto max-w-6xl px-5 pt-10 pb-24">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm">
            <Wordmark />
            <p className="mt-4 text-sm leading-6 text-muted">{t("footerBlurb")}</p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-3 text-sm font-semibold sm:pt-1">
            {links.map(([label, href]) => (
              <Link key={href} href={href} className="text-ink/80 hover:text-ink">
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="mt-10 border-t border-line pt-5 text-sm text-muted">{t("heroKicker")}</p>
      </div>
    </footer>
  );
}
