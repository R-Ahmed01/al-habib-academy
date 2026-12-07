"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/lib/actions";
import type { Lang } from "@/lib/i18n";
import { LanguageSwitch } from "./language-switch";
import { Wordmark } from "./wordmark";

export function AppShell({
  area,
  userName,
  links,
  lang,
  logoutLabel,
  children,
}: {
  area: string;
  userName: string;
  links: { href: string; label: string }[];
  lang: Lang;
  logoutLabel: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div>
      <header className="border-b border-line/80 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <Wordmark />
          <span className="text-sm text-muted">{userName}</span>
        </div>
      </header>
      <div className="mx-auto grid max-w-6xl grid-cols-[9.5rem_minmax(0,1fr)] gap-4 px-4 py-6 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-6 sm:px-5 sm:py-8">
        <nav className="flex min-w-0 flex-col gap-2">
          <p className="px-3 text-xs font-semibold text-ink">{area}</p>
          <LanguageSwitch lang={lang} />
          <form action={logout}>
            <button className="w-full rounded-full border border-line bg-card px-3 py-1.5 text-sm font-semibold hover:border-ink">{logoutLabel}</button>
          </form>
          <div className="my-1 border-t border-line" />
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-3 py-2 text-sm font-semibold ${active ? "bg-ink text-paper" : "text-ink hover:bg-card"}`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
