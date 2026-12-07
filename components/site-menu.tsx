"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Lang } from "@/lib/i18n";
import { LanguageSwitch } from "./language-switch";
import { ghostButton } from "./ui";

export function SiteMenu({
  lang,
  courses,
  bookNow,
  login,
  account,
  accountHref,
  menu,
  close,
}: {
  lang: Lang;
  courses: string;
  bookNow: string;
  login: string;
  account: string;
  accountHref: string;
  menu: string;
  close: string;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      <nav className="hidden items-center gap-5 text-sm font-semibold lg:flex">
        <LanguageSwitch lang={lang} />
        <Link href="/courses" className="text-ink/80 hover:text-ink">
          {courses}
        </Link>
        <Link href={accountHref} className={account ? ghostButton : "text-ink/80 hover:text-ink"}>
          {account || login}
        </Link>
        <Link href="/portal/book" className="rounded-full bg-ink px-4 py-2 text-paper hover:bg-ink/90">
          {bookNow}
        </Link>
      </nav>

      <button
        type="button"
        className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card text-ink lg:hidden"
        aria-label={menu}
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => setOpen(true)}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
          <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>

      {mounted
        ? createPortal(
            <div className={`fixed inset-0 z-50 lg:hidden ${open ? "" : "pointer-events-none"}`} inert={!open}>
        <button
          type="button"
          aria-label={close}
          className={`absolute inset-0 bg-ink/40 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
          onClick={() => setOpen(false)}
        />
        <aside
          id="site-menu"
          role="dialog"
          aria-modal="true"
          aria-label={menu}
          data-open={open ? "true" : "false"}
          className="absolute inset-y-0 end-0 flex w-[min(100%,20rem)] flex-col bg-card px-6 pt-6 pb-24 shadow-2xl transition-transform duration-300 ease-out"
        >
          <div className="flex items-center justify-between gap-4">
            <p className="font-display text-3xl tracking-tight">{menu}</p>
            <button
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-ink"
              aria-label={close}
              onClick={() => setOpen(false)}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <div className="mt-6">
            <LanguageSwitch lang={lang} />
          </div>
          <nav className="mt-6 grid gap-1 text-lg font-semibold">
            <Link href="/courses" className="rounded-2xl px-3 py-3 hover:bg-paper" onClick={() => setOpen(false)}>
              {courses}
            </Link>
            <Link href={accountHref} className="rounded-2xl px-3 py-3 hover:bg-paper" onClick={() => setOpen(false)}>
              {account || login}
            </Link>
          </nav>
          <Link
            href="/portal/book"
            className="mt-auto rounded-full bg-ink px-4 py-3 text-center text-sm font-semibold text-paper"
            onClick={() => setOpen(false)}
          >
            {bookNow}
          </Link>
        </aside>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
