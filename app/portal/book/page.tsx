import { BookingForm } from "@/components/booking-form";
import { Notice } from "@/components/ui";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { formatDay, formatTime } from "@/lib/format";
import { LESSONS } from "@/lib/lessons";
import { getLocale } from "@/lib/locale";
import { upcomingSlots } from "@/lib/schedule";
import { redirect } from "next/navigation";

export const metadata = { title: "Book a lesson" };

export default async function BookPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/portal/book");
  if (user.role !== "student" && user.role !== "developer") redirect(homeFor(user.role));
  const { lang, t } = await getLocale();
  const db = (await readDb());
  const teacher = db.teachers[0];
  const minutes = LESSONS[0]?.minutes ?? 45;
  const slots = teacher
    ? upcomingSlots({
        availability: db.availability,
        bookings: db.bookings,
        teacherId: teacher.id,
        studentId: user.id,
        durationMinutes: minutes,
      })
    : [];
  const groups = new Map<string, { startsAt: string; label: string }[]>();
  for (const slot of slots) {
    const key = formatDay(slot.startsAt, lang);
    groups.set(key, [...(groups.get(key) ?? []), { startsAt: slot.startsAt, label: formatTime(slot.startsAt, lang) }]);
  }

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-display text-4xl tracking-tight">{t("bookTitle")}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t("bookIntro")}</p>
        {teacher ? <p className="mt-2 text-sm font-semibold">{teacher.name}</p> : null}
      </div>
      {user.phone.trim().length < 8 ? <Notice tone="warn">{t("addPhone")}</Notice> : null}
      {slots.length && teacher ? (
        <BookingForm
          lang={lang}
          defaultLocation={user.preferredPlatform === "in_person" ? "in_person" : "online"}
          days={[...groups.entries()].map(([day, daySlots]) => ({ day, slots: daySlots }))}
        />
      ) : (
        <p className="text-muted">{t("noTimes")}</p>
      )}
    </div>
  );
}
