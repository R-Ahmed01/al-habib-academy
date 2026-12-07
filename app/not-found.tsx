import Link from "next/link";
import { getLocale } from "@/lib/locale";

export default async function NotFound() {
  const { t } = await getLocale();
  return (
    <main className="mx-auto max-w-lg px-5 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">404</p>
      <h1 className="mt-3 font-display text-4xl tracking-tight">{t("notFoundTitle")}</h1>
      <Link href="/" className="mt-6 inline-block font-semibold text-pine underline">
        {t("backHome")}
      </Link>
    </main>
  );
}
