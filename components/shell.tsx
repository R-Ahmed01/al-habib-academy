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
          <div className="flex items-center gap-3">
            <Wordmark />
            <span className="rounded-full bg-gold px-2.5 py-1 text-xs font-semibold text-ink">{area}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <LanguageSwitch lang={lang} />
            <span className="hidden text-muted sm:inline">{userName}</span>
            <form action={logout}>
              <button className="rounded-full border border-line bg-card px-3 py-1.5 font-semibold hover:border-ink">{logoutLabel}</button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-6xl gap-6 px-5 py-8 md:grid-cols-[200px_minmax(0,1fr)]">
        <nav className="flex gap-2 overflow-x-auto pb-1 md:flex-col md:overflow-visible">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold ${active ? "bg-ink text-paper" : "text-ink hover:bg-card"}`}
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
