import { Badge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { attendanceLabel, formatWhen } from "@/lib/format";
import { fill } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { presentCourse } from "@/lib/localize";
import type { Attendance } from "@/lib/types";

export const metadata = { title: "Attendance" };

function tone(attendance: Attendance) {
  if (attendance === "present") return "pine" as const;
  if (attendance === "late") return "warn" as const;
  if (attendance === "absent") return "alert" as const;
  return "neutral" as const;
}

export default async function AttendancePage() {
  const user = await requireUser(["student"]);
  const { lang, t } = await getLocale();
  const db = (await readDb());
  const rows = db.bookings
    .filter((item) => item.studentId === user.id && item.status !== "cancelled")
    .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  const marked = rows.filter((item) => item.attendance !== "unmarked");
  const attended = marked.filter((item) => item.attendance === "present" || item.attendance === "late").length;

  return (
    <div>
      <h1 className="font-display text-4xl tracking-tight">{t("attendance")}</h1>
      <p className="mt-2 text-muted">
        {marked.length ? fill(t("attendanceSummary"), { attended, marked: marked.length }) : t("attendanceEmpty")}
      </p>
      <div className="mt-6 overflow-x-auto rounded-3xl border border-line bg-card">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">{t("whenCol")}</th>
              <th className="px-4 py-3 font-semibold">{t("courseCol")}</th>
              <th className="px-4 py-3 font-semibold">{t("attendance")}</th>
              <th className="px-4 py-3 font-semibold">{t("noteCol")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((booking) => (
              <tr key={booking.id} className="border-t border-line">
                <td className="px-4 py-3 whitespace-nowrap">{formatWhen(booking.startsAt, lang)}</td>
                <td className="px-4 py-3">{(() => { const course = db.courses.find((item) => item.id === booking.courseId); return course ? presentCourse(course, lang).title : ""; })()}</td>
                <td className="px-4 py-3">
                  <Badge tone={tone(booking.attendance)}>{attendanceLabel(booking.attendance, lang)}</Badge>
                </td>
                <td className="px-4 py-3 text-muted">{booking.teacherNote || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
