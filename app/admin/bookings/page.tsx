import { ConfirmButton, StateForm, SubmitButton } from "@/components/forms";
import { Notice, fieldClass, labelClass } from "@/components/ui";
import { createBooking, deleteBooking, updateBooking } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { formatWhen, toDateTimeLocal } from "@/lib/format";
import type { Booking } from "@/lib/types";

export const metadata = { title: "Bookings" };

function BookingFields({
  booking,
  students,
  courses,
}: {
  booking?: Booking;
  students: { id: string; name: string }[];
  courses: { id: string; title: string }[];
}) {
  return (
    <>
      {booking ? <input type="hidden" name="id" value={booking.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          Student
          <select name="studentId" required defaultValue={booking?.studentId} className={fieldClass}>
            <option value="">Choose</option>
            {students.map((student) => (
              <option key={student.id} value={student.id}>
                {student.name}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Course
          <select name="courseId" required defaultValue={booking?.courseId} className={fieldClass}>
            <option value="">Choose</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Starts, London time
          <input name="startsAt" type="datetime-local" required defaultValue={booking ? toDateTimeLocal(booking.startsAt) : ""} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Where
          <select name="location" required defaultValue={booking?.location === "in_person" ? "in_person" : "online"} className={fieldClass}>
            <option value="online">Online</option>
            <option value="in_person">In Person</option>
          </select>
        </label>
        <label className={labelClass}>
          Status
          <select name="status" required defaultValue={booking?.status ?? "scheduled"} className={fieldClass}>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
        <label className={labelClass}>
          Attendance
          <select name="attendance" required defaultValue={booking?.attendance ?? "unmarked"} className={fieldClass}>
            <option value="unmarked">Not marked</option>
            <option value="present">Present</option>
            <option value="late">Late</option>
            <option value="absent">Absent</option>
          </select>
        </label>
        <label className={labelClass}>
          Payment
          <select name="paymentStatus" required defaultValue={booking?.paymentStatus ?? "unpaid"} className={fieldClass}>
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
            <option value="waived">Waived</option>
          </select>
        </label>
      </div>
      <label className={labelClass}>
        Meeting link or WhatsApp note
        <input name="meetingDetail" defaultValue={booking?.meetingDetail} className={fieldClass} />
      </label>
      <label className={labelClass}>
        Note for the student
        <textarea name="teacherNote" rows={2} defaultValue={booking?.teacherNote} className={fieldClass} />
      </label>
    </>
  );
}

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  await requireUser(["admin"]);
  const { deleted } = await searchParams;
  const db = (await readDb());
  const students = db.users.filter((user) => user.role === "student").map((user) => ({ id: user.id, name: user.name }));
  const courses = db.courses.map((course) => ({ id: course.id, title: course.title }));
  const bookings = [...db.bookings].sort((a, b) => b.startsAt.localeCompare(a.startsAt));

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="font-display text-4xl tracking-tight">Bookings</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Add a lesson, change its time, choose online or in person, or update payment and attendance. The end time follows the course length. Times are London.
        </p>
        {deleted ? (
          <div className="mt-4">
            <Notice>Booking removed.</Notice>
          </div>
        ) : null}
      </div>
      <StateForm action={createBooking} resetOnSuccess className="grid gap-3 rounded-3xl border border-line bg-card p-5">
        <h2 className="font-display text-2xl tracking-tight">Add a booking</h2>
        <BookingFields students={students} courses={courses} />
        <SubmitButton>Add booking</SubmitButton>
      </StateForm>
      {bookings.map((booking) => {
        const student = db.users.find((user) => user.id === booking.studentId);
        const course = db.courses.find((item) => item.id === booking.courseId);
        return (
          <section key={booking.id} className="rounded-3xl border border-line bg-card p-5">
            <StateForm action={updateBooking} className="grid gap-3">
              <h2 className="font-display text-2xl tracking-tight">
                {course?.title ?? "Lesson"} · {formatWhen(booking.startsAt)}
              </h2>
              <p className="text-sm text-muted">{student?.name}</p>
              <BookingFields booking={booking} students={students} courses={courses} />
              <SubmitButton>Save booking</SubmitButton>
            </StateForm>
            <form action={deleteBooking} className="mt-3 border-t border-line pt-3">
              <input type="hidden" name="id" value={booking.id} />
              <ConfirmButton
                message={`Delete this ${course?.title ?? "lesson"} for ${student?.name ?? "the student"}?`}
                className="text-sm font-semibold text-rose-800 underline"
              >
                Delete booking
              </ConfirmButton>
            </form>
          </section>
        );
      })}
    </div>
  );
}
