import Link from "next/link";
import { notFound } from "next/navigation";
import { CardPay } from "@/components/card-pay";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { formatWhen } from "@/lib/format";
import { translate, type CopyKey } from "@/lib/i18n";
import { convertFromGbp, formatMoney, lessonById } from "@/lib/lessons";
import { getLocale } from "@/lib/locale";
import type { Currency } from "@/lib/types";

export const metadata = { title: "Pay by card" };

export default async function CheckoutPage({ params }: { params: Promise<{ bookingId: string }> }) {
  const user = await requireUser(["student"]);
  const { bookingId } = await params;
  const { lang, t } = await getLocale();
  const db = (await readDb());
  const booking = db.bookings.find((item) => item.id === bookingId && item.studentId === user.id);
  if (!booking || booking.status === "cancelled") notFound();
  const gbp = lessonById(booking.lessonKind)?.gbp ?? db.courses.find((item) => item.id === booking.courseId)?.costPerSession ?? 25;
  const amounts = (["GBP", "USD", "EGP"] as Currency[]).reduce(
    (all, currency) => {
      all[currency] = formatMoney(convertFromGbp(gbp, currency), currency, lang);
      return all;
    },
    {} as Record<Currency, string>,
  );

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="font-display text-4xl tracking-tight">{t("payTitle")}</h1>
        <p className="mt-2 text-muted">
          {translate(lang, booking.lessonKind as CopyKey)} · {formatWhen(booking.startsAt, lang)}
        </p>
      </div>
      {booking.paymentStatus === "paid" ? (
        <p className="text-sm font-semibold text-pine">
          {t("receipt")}. <Link href="/portal/pay" className="underline">{t("pay")}</Link>
        </p>
      ) : (
        <CardPay lang={lang} bookingId={booking.id} amounts={amounts} />
      )}
    </div>
  );
}
