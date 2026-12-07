import type { Availability, BookingStatus } from "./types";

export type BusyTime = {
  status: BookingStatus;
  teacherId: string;
  studentId?: string;
  startsAt: string;
  endsAt: string;
};

export const TIME_ZONE = "Europe/London";

export function zonedTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone = TIME_ZONE,
) {
  const asIfUtc = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = Object.fromEntries(formatter.formatToParts(asIfUtc).map((part) => [part.type, part.value]));
  let hourPart = Number(parts.hour);
  if (hourPart === 24) hourPart = 0;
  const zonedAsUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    hourPart,
    Number(parts.minute),
    Number(parts.second),
  );
  const offset = zonedAsUtc - asIfUtc.getTime();
  return new Date(asIfUtc.getTime() - offset);
}

export function londonCalendar(dayOffset: number) {
  const formatted = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const [year, month, day] = formatted.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + dayOffset));
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

export function londonDateTime(dayOffset: number, hour: number, minute: number) {
  const calendar = londonCalendar(dayOffset);
  return zonedTimeToUtc(calendar.year, calendar.month, calendar.day, hour, minute).toISOString();
}

export type Slot = { startsAt: string; endsAt: string };

export function upcomingSlots(options: {
  availability: Availability[];
  bookings: BusyTime[];
  teacherId: string;
  studentId?: string;
  durationMinutes: number;
  days?: number;
}): Slot[] {
  const { availability, bookings, teacherId, studentId, durationMinutes, days = 21 } = options;
  const slots: Slot[] = [];
  const earliest = Date.now() + 60 * 60 * 1000;

  for (let offset = 0; offset < days; offset += 1) {
    const calendar = londonCalendar(offset);
    const noon = zonedTimeToUtc(calendar.year, calendar.month, calendar.day, 12, 0);
    const weekday = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, weekday: "short" }).format(noon);
    const dayOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday);
    const windows = availability.filter((item) => item.teacherId === teacherId && item.dayOfWeek === dayOfWeek);

    for (const window of windows) {
      for (let minute = window.startMinutes; minute + durationMinutes <= window.endMinutes; minute += durationMinutes) {
        const starts = zonedTimeToUtc(calendar.year, calendar.month, calendar.day, Math.floor(minute / 60), minute % 60);
        const ends = new Date(starts.getTime() + durationMinutes * 60 * 1000);
        if (starts.getTime() < earliest) continue;

        const clash = bookings.some((booking) => {
          if (booking.status === "cancelled") return false;
          const involvesParty = booking.teacherId === teacherId || (studentId && booking.studentId === studentId);
          if (!involvesParty) return false;
          return starts.getTime() < new Date(booking.endsAt).getTime() && new Date(booking.startsAt).getTime() < ends.getTime();
        });

        if (!clash) slots.push({ startsAt: starts.toISOString(), endsAt: ends.toISOString() });
      }
    }
  }

  return slots;
}
