import Link from "next/link";
import { Notice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { formatWhen } from "@/lib/format";
import { translate, type CopyKey } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

export const metadata = { title: "Pay" };

export default async function PayPage({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const user = await requireUser(["student"]);
  const { paid } = await searchParams;
  const { lang, t } = await getLocale();
  const db = (await readDb());
  const unpaid = db.bookings
    .filter((item) => item.studentId === user.id && item.status !== "cancelled" && item.paymentStatus === "unpaid")
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="font-display text-4xl tracking-tight">{t("payTitle")}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t("payIntro")}</p>
      </div>
      {paid ? <Notice>{t("paidNotice")}</Notice> : null}
      {unpaid.length ? (
        unpaid.map((booking) => (
          <article key={booking.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-card p-5">
            <div>
              <h2 className="font-display text-2xl tracking-tight">{translate(lang, booking.lessonKind as CopyKey)}</h2>
              <p className="text-sm text-muted">{formatWhen(booking.startsAt, lang)}</p>
            </div>
            <Link href={`/portal/pay/${booking.id}`} className="rounded-full bg-pine px-4 py-2 text-sm font-semibold text-white">
              {t("payNow")}
            </Link>
          </article>
        ))
      ) : (
        <p className="text-muted">{t("noUnpaid")}</p>
      )}
    </div>
  );
}
