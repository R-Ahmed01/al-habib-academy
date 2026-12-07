"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { clearSession, homeFor, requireUser, runsOffice, setSession } from "./auth";
import { nid, readDb, updateDb } from "./db";
import { formatWhen, isLondonToday, PLATFORMS } from "./format";
import { convertFromGbp, lessonById } from "./lessons";
import { notifyStaff, notifyUser, sendBoth, sendNotice } from "./notify";
import { hashPassword, verifyPassword } from "./password";
import { activeReset, createResetToken, hashResetToken } from "./reset";
import { upcomingSlots, zonedTimeToUtc } from "./schedule";
import { trialTimeIsFree } from "./trials";
import type { ActionState, Approval, Currency, GroupMember, LessonFormat, LessonKind, LessonLocation, PaymentStatus, PayCountry, Platform, ProgressStatus, User } from "./types";

function str(formData: FormData, key: string) {
  return String(formData.get(key) || "").trim();
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function platformOf(value: string): Platform | null {
  return PLATFORMS.some((item) => item.id === value) ? (value as Platform) : null;
}

function placeOf(value: string): LessonLocation | null {
  return value === "online" || value === "in_person" ? value : null;
}

function safeNext(value: string) {
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "";
  return value;
}

function refresh(...paths: string[]) {
  for (const path of paths) revalidatePath(path);
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

function parseMinutes(value: string) {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export async function signup(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const name = str(formData, "name");
  const username = str(formData, "username").toLowerCase();
  const email = str(formData, "email").toLowerCase();
  const password = str(formData, "password");
  const phone = str(formData, "phone");
  const yearGroup = str(formData, "yearGroup");
  const place = placeOf(str(formData, "platform"));
  const next = safeNext(str(formData, "next"));

  if (name.length < 2) return { error: "Please add your name." };
  if (!/^[a-z0-9._]{3,20}$/.test(username)) return { error: "Username: 3–20 letters or numbers." };
  if (!isEmail(email)) return { error: "That email does not look right." };
  if (password.length < 8) return { error: "Use at least 8 characters for the password." };
  if (!place) return { error: "Choose online or onsite." };
  if ((await readDb()).users.some((user) => user.email === email || user.username === username)) {
    return { error: "That username or email is already in use. Log in instead." };
  }

  const id = nid("usr");
  await updateDb((db) => {
    db.users.push({
      id,
      role: "student",
      name,
      username,
      email,
      passwordHash: hashPassword(password),
      phone,
      preferredPlatform: place,
      yearGroup,
      createdAt: new Date().toISOString(),
    });
  });
  await setSession(id);
  redirect(next || "/portal");
}

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = str(formData, "email").toLowerCase();
  const password = str(formData, "password");
  const next = safeNext(str(formData, "next"));
  if (!isEmail(email)) return { error: "Enter the email on the account." };
  const user = (await readDb()).users.find((item) => item.email === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { error: "Those details don’t match an Al Habib Academy account." };
  }
  await setSession(user.id);
  redirect(next || homeFor(user.role));
}

export async function logout() {
  await clearSession();
  redirect("/");
}

export async function requestPasswordReset(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = str(formData, "email").toLowerCase();
  if (!isEmail(email)) return { error: "Enter the email on the account." };
  const user = (await readDb()).users.find((item) => item.email === email);
  if (!user) return { error: "We could not find an account with that email." };

  const token = createResetToken();
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host") ?? "127.0.0.1:3000";
  const proto = headerStore.get("x-forwarded-proto") ?? (host.startsWith("127.0.0.1") || host.startsWith("localhost") ? "http" : "https");
  const url = `${proto}://${host}/reset?token=${encodeURIComponent(token)}`;
  const subject = "Choose a new password";
  const body = `Al Habib Academy\nChoose a new password. This link works for one hour:\n${url}\n\nأكاديمية الحبيب\nاختر كلمة مرور جديدة. هذا الرابط يعمل لمدة ساعة:\n${url}`;

  await updateDb((db) => {
    const now = Date.now();
    db.resets = db.resets.filter((item) => item.userId !== user.id && new Date(item.expiresAt).getTime() > now);
    db.resets.unshift({
      id: nid("rst"),
      userId: user.id,
      tokenHash: hashResetToken(token),
      expiresAt: new Date(now + 60 * 60 * 1000).toISOString(),
      createdAt: new Date(now).toISOString(),
    });
    sendNotice(db, { channel: "email", toName: user.name, toPhone: user.phone, toEmail: user.email, subject, body });
    if (user.phone.replace(/\D/g, "").length >= 8) {
      sendNotice(db, { channel: "whatsapp", toName: user.name, toPhone: user.phone, toEmail: user.email, subject, body });
    }
  });

  return { resetPath: `/reset?token=${encodeURIComponent(token)}` };
}

export async function resetPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const token = str(formData, "token");
  const password = str(formData, "password");
  const confirm = str(formData, "confirm");
  if (password.length < 8) return { error: "Use at least 8 characters." };
  if (password !== confirm) return { error: "Those passwords do not match." };
  const current = await activeReset(token);
  if (!current) return { error: "This link has expired. Request a new one." };

  let saved = false;
  await updateDb((db) => {
    const hash = hashResetToken(token);
    const row = db.resets.find((item) => item.tokenHash === hash && new Date(item.expiresAt).getTime() > Date.now());
    const account = row ? db.users.find((item) => item.id === row.userId) : undefined;
    if (!row || !account) return;
    account.passwordHash = hashPassword(password);
    db.resets = db.resets.filter((item) => item.userId !== account.id);
    saved = true;
  });
  if (!saved) return { error: "This link has expired. Request a new one." };
  await setSession(current.user.id);
  redirect(homeFor(current.user.role));
}

export async function updateOwnPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const current = str(formData, "current");
  const next = str(formData, "next");
  if (next.length < 8) return { error: "Use at least 8 characters." };
  const fresh = (await readDb()).users.find((item) => item.id === user.id);
  if (!fresh || !verifyPassword(current, fresh.passwordHash)) return { error: "Current password is wrong." };
  await updateDb((db) => {
    const row = db.users.find((item) => item.id === user.id);
    if (row) row.passwordHash = hashPassword(next);
  });
  return { message: "Password updated." };
}

export async function submitTrial(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (str(formData, "company")) return { message: "Thanks. Al Habib Academy will confirm a free trial time with you." };
  const name = str(formData, "name");
  const email = str(formData, "email").toLowerCase();
  const phone = str(formData, "phone");
  const courseId = str(formData, "courseId");
  const platform = platformOf(str(formData, "platform"));
  const preferredTime = str(formData, "preferredTime");
  const message = str(formData, "message").slice(0, 1000);

  if (name.length < 2) return { error: "Please add your name." };
  if (!isEmail(email)) return { error: "That email does not look right." };
  if (phone.length < 8) return { error: "Add a phone number so we can reach you." };
  if (!platform) return { error: "Choose WhatsApp, Teams, Zoom, or Google Meet." };

  const db = (await readDb());
  if (courseId && !db.courses.some((course) => course.id === courseId && course.published)) {
    return { error: "Choose a course from the list." };
  }
  if (!trialTimeIsFree(db, courseId, preferredTime)) return { error: "That time has just gone. Pick another free time." };

  let saved = false;
  await updateDb((store) => {
    if (!trialTimeIsFree(store, courseId, preferredTime)) return;
    saved = true;
    store.trials.unshift({
      id: nid("tr"),
      name,
      email,
      phone,
      courseId,
      platform,
      preferredTime,
      message,
      createdAt: new Date().toISOString(),
    });
  });
  if (!saved) return { error: "That time has just gone. Pick another free time." };
  refresh("/admin", "/admin/trials");
  return { message: "Thanks. Al Habib Academy will confirm that trial time with you." };
}

export async function enroll(formData: FormData) {
  const user = await requireUser(["student"]);
  const courseId = str(formData, "courseId");
  const course = (await readDb()).courses.find((item) => item.id === courseId && item.published);
  if (!course) redirect("/courses");
  await updateDb((db) => {
    const already = db.enrollments.some((item) => item.studentId === user.id && item.courseId === courseId);
    if (!already) {
      db.enrollments.push({
        id: nid("enr"),
        studentId: user.id,
        courseId,
        createdAt: new Date().toISOString(),
      });
    }
  });
  refresh(`/courses/${course.slug}`, "/portal", "/portal/book");
  redirect(`/courses/${course.slug}?joined=1`);
}

function lessonKindOf(value: string): LessonKind | null {
  return value === "memorization" || value === "revision" || value === "tajweed" ? value : null;
}

function membersFrom(formData: FormData, format: LessonFormat): GroupMember[] | { error: string } {
  if (format === "individual") return [];
  const names = formData.getAll("memberName").map((item) => String(item).trim());
  const phones = formData.getAll("memberPhone").map((item) => String(item).trim());
  const emails = formData.getAll("memberEmail").map((item) => String(item).trim().toLowerCase());
  const members: GroupMember[] = [];
  const count = Math.max(names.length, phones.length, emails.length);
  for (let index = 0; index < count; index += 1) {
    const name = names[index] ?? "";
    const phone = phones[index] ?? "";
    const email = emails[index] ?? "";
    if (!name && !phone && !email) continue;
    if (name.length < 2 || phone.length < 8 || !isEmail(email)) {
      return { error: "Each student in the group needs a name, a phone number, and an email." };
    }
    members.push({ name, phone, email });
  }
  if (!members.length) return { error: "Add at least one other student for a group lesson." };
  return members;
}

function lessonText(input: {
  kind: LessonKind;
  location: LessonLocation;
  format: LessonFormat;
  startsAt: string;
  teacherName: string;
  members: GroupMember[];
  accepted: boolean;
}) {
  const where = input.location === "online" ? "Online / عن بعد\nThe teacher will send the link. / سيرسل المعلّم الرابط." : "";
  const who =
    input.format === "group"
      ? `Group / مجموعة\n${input.members.map((member) => `${member.name} · ${member.phone} · ${member.email}`).join("\n")}`
      : "Individual / فردي";
  const lead = input.accepted
    ? "Confirmed / تم التأكيد"
    : "Request received / تم استلام الطلب. The teacher will accept it shortly.";
  const kind = input.kind === "memorization" ? "Memorization / حفظ" : input.kind === "revision" ? "Revision / مراجعة" : "Tajweed / تجويد";
  return [`Al Habib Academy / أكاديمية الحبيب`, lead, kind, `${formatWhen(input.startsAt)} (London)`, where, who, `Teacher / المعلّم: ${input.teacherName}`]
    .filter(Boolean)
    .join("\n");
}

export async function bookSession(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser(["student"]);
  const kind = lessonKindOf(str(formData, "lessonKind"));
  const location: LessonLocation | null = str(formData, "location") === "online" || str(formData, "location") === "in_person" ? (str(formData, "location") as LessonLocation) : null;
  const format: LessonFormat | null = str(formData, "format") === "individual" || str(formData, "format") === "group" ? (str(formData, "format") as LessonFormat) : null;
  const startsAt = str(formData, "startsAt");
  if (!kind || !location || !format) return { error: "Choose the lesson, where it happens, and individual or group." };
  if (user.phone.trim().length < 8) return { error: "Add your phone number on your profile so the WhatsApp confirmation can be sent." };
  const lesson = lessonById(kind);
  if (!lesson) return { error: "Choose memorization, revision, or tajweed." };
  const members = membersFrom(formData, format);
  if ("error" in members) return members;

  const db = (await readDb());
  const teacher = db.teachers[0];
  if (!teacher) return { error: "No teacher is available yet." };
  const course =
    db.courses.find((item) => item.teacherId === teacher.id && item.slug === (kind === "memorization" ? "whole-recitation" : kind === "revision" ? "maqamat" : "tajweed")) ??
    db.courses.find((item) => item.teacherId === teacher.id);
  if (!course) return { error: "No course is open for booking yet." };

  const slots = upcomingSlots({
    availability: db.availability,
    bookings: db.bookings,
    teacherId: teacher.id,
    studentId: user.id,
    durationMinutes: lesson.minutes,
  });
  const slot = slots.find((item) => item.startsAt === startsAt);
  if (!slot) return { error: "That time has just gone. Pick another." };

  const bookingId = nid("bk");
  let saved = false;
  await updateDb((store) => {
    const stillFree = upcomingSlots({
      availability: store.availability,
      bookings: store.bookings,
      teacherId: teacher.id,
      studentId: user.id,
      durationMinutes: lesson.minutes,
    }).some((item) => item.startsAt === startsAt);
    if (!stillFree) return;
    const people = [{ name: user.name, phone: user.phone, email: user.email }, ...members];
    store.bookings.push({
      id: bookingId,
      studentId: user.id,
      courseId: course.id,
      teacherId: teacher.id,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
      platform: "zoom",
      meetingDetail: "",
      lessonKind: kind,
      location,
      format,
      groupMembers: members,
      approval: "pending",
      status: "scheduled",
      attendance: "unmarked",
      paymentStatus: "unpaid",
      teacherNote: "",
      createdAt: new Date().toISOString(),
    });
    if (!store.enrollments.some((item) => item.studentId === user.id && item.courseId === course.id)) {
      store.enrollments.push({ id: nid("enr"), studentId: user.id, courseId: course.id, createdAt: new Date().toISOString() });
    }
    const body = lessonText({
      kind,
      location,
      format,
      startsAt: slot.startsAt,
      teacherName: teacher.name,
      members: people,
      accepted: false,
    });
    for (const person of people) sendBoth(store, person, "Al Habib Academy lesson request", body, bookingId);
    notifyStaff(store, "New lesson request", `${user.name} requested ${kind} on ${formatWhen(slot.startsAt)}.`, "/admin");
    saved = true;
  });

  if (!saved) return { error: "That time has just gone. Pick another." };
  refresh("/portal", "/portal/sessions", "/portal/book", "/teach", "/admin", "/admin/bookings");
  redirect("/portal/sessions?booked=1");
}

export async function cancelBooking(formData: FormData) {
  const user = await requireUser();
  const bookingId = str(formData, "bookingId");
  const db = (await readDb());
  const booking = db.bookings.find((item) => item.id === bookingId);
  if (!booking) redirect(homeFor(user.role));
  const owns = booking.studentId === user.id || booking.teacherId === user.teacherId || runsOffice(user);
  if (!owns) redirect(homeFor(user.role));
  if (booking.status !== "scheduled") redirect(homeFor(user.role));
  const hoursUntil = (new Date(booking.startsAt).getTime() - Date.now()) / (60 * 60 * 1000);
  if (user.role === "student" && hoursUntil < 12) redirect("/portal/sessions?locked=1");
  await updateDb((store) => {
    const row = store.bookings.find((item) => item.id === bookingId);
    if (row && row.status === "scheduled") row.status = "cancelled";
  });
  refresh("/portal", "/portal/sessions", "/portal/book", "/teach", "/admin/bookings");
  redirect(user.role === "student" ? "/portal/sessions?cancelled=1" : homeFor(user.role));
}

export async function updateProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser(["student"]);
  const name = str(formData, "name");
  const phone = str(formData, "phone");
  const yearGroup = str(formData, "yearGroup");
  const place = placeOf(str(formData, "platform"));
  if (name.length < 2) return { error: "Please add your name." };
  if (!place) return { error: "Choose online or onsite." };
  await updateDb((db) => {
    const row = db.users.find((item) => item.id === user.id);
    if (!row) return;
    row.name = name;
    row.phone = phone;
    row.yearGroup = yearGroup;
    row.preferredPlatform = place;
    db.bookings.forEach((booking) => {
      if (booking.studentId === user.id && booking.platform === "whatsapp" && booking.status === "scheduled") {
        booking.meetingDetail = phone ? `WhatsApp call to ${phone}` : "";
      }
    });
  });
  refresh("/portal", "/portal/profile", "/portal/sessions");
  return { message: "Profile saved." };
}

export async function markAttendance(formData: FormData) {
  const user = await requireUser(["teacher"]);
  const bookingId = str(formData, "bookingId");
  const attendance = str(formData, "attendance");
  if (attendance !== "present" && attendance !== "late" && attendance !== "absent") redirect("/teach");
  await updateDb((db) => {
    const booking = db.bookings.find((item) => item.id === bookingId && (user.role === "developer" || item.teacherId === user.teacherId));
    if (!booking || booking.status === "cancelled") return;
    booking.attendance = attendance;
    booking.status = "completed";
  });
  refresh("/teach", "/portal", "/portal/attendance", "/portal/sessions", "/admin/bookings");
  redirect("/teach");
}

export async function saveLesson(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser(["teacher"]);
  const bookingId = str(formData, "bookingId");
  const meetingDetail = str(formData, "meetingDetail").slice(0, 500);
  const teacherNote = str(formData, "teacherNote").slice(0, 1000);
  let found = false;
  await updateDb((db) => {
    const booking = db.bookings.find((item) => item.id === bookingId && (user.role === "developer" || item.teacherId === user.teacherId));
    if (!booking) return;
    found = true;
    booking.meetingDetail = meetingDetail;
    booking.teacherNote = teacherNote;
  });
  if (!found) return { error: "That lesson is not on your schedule." };
  refresh("/teach", "/portal/sessions", "/portal/attendance");
  return { message: "Lesson details saved." };
}

export async function updatePayment(formData: FormData) {
  const user = await requireUser(["admin", "teacher"]);
  const bookingId = str(formData, "bookingId");
  const paymentStatus = str(formData, "paymentStatus") as PaymentStatus;
  if (paymentStatus !== "unpaid" && paymentStatus !== "paid" && paymentStatus !== "waived") {
    redirect(homeFor(user.role));
  }
  await updateDb((db) => {
    const booking = db.bookings.find((item) => item.id === bookingId);
    if (!booking) return;
    booking.paymentStatus = paymentStatus;
  });
  refresh("/admin/bookings", "/portal/sessions", "/teach");
  const referer = (await headers()).get("referer") ?? "";
  redirect(referer.includes("/admin") ? "/admin/bookings" : "/teach");
}

export async function assignHomework(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser(["teacher", "admin"]);
  const studentId = str(formData, "studentId");
  const courseId = str(formData, "courseId");
  const title = str(formData, "title");
  const instructions = str(formData, "instructions");
  const due = str(formData, "due");
  if (!title || !instructions || !due) return { error: "Add a title, instructions, and a due date." };
  const db = (await readDb());
  const course = db.courses.find((item) => item.id === courseId && (runsOffice(user) || item.teacherId === user.teacherId));
  if (!course) return { error: "Choose a course." };
  const student = db.users.find((item) => item.id === studentId && item.role === "student");
  if (!student) return { error: "Choose a student." };
  const teacherId = course.teacherId;
  const [year, month, day] = due.split("-").map(Number);
  if (!year || !month || !day) return { error: "Choose a due date." };
  await updateDb((store) => {
    store.homework.unshift({
      id: nid("hw"),
      courseId,
      teacherId,
      studentId,
      title,
      instructions,
      dueAt: zonedTimeToUtc(year, month, day, 18, 0).toISOString(),
      status: "assigned",
      submission: "",
      feedback: "",
      createdAt: new Date().toISOString(),
    });
  });
  refresh("/teach/homework", "/portal/homework", "/portal", "/admin/homework");
  return { message: "Homework assigned." };
}

export async function submitHomework(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser(["student"]);
  const homeworkId = str(formData, "homeworkId");
  const submission = str(formData, "submission").slice(0, 4000);
  if (submission.length < 2) return { error: "Write your answer before sending it." };
  let found = false;
  await updateDb((db) => {
    const homework = db.homework.find((item) => item.id === homeworkId && item.studentId === user.id);
    if (!homework || homework.status === "reviewed") return;
    found = true;
    homework.submission = submission;
    homework.status = "submitted";
  });
  if (!found) return { error: "That homework cannot be changed." };
  refresh("/portal/homework", "/teach/homework", "/portal");
  return { message: "Sent to your teacher." };
}

export async function reviewHomework(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser(["teacher", "admin"]);
  const homeworkId = str(formData, "homeworkId");
  const feedback = str(formData, "feedback").slice(0, 2000);
  if (feedback.length < 2) return { error: "Leave a short comment for the student." };
  let found = false;
  await updateDb((db) => {
    const homework = db.homework.find((item) => item.id === homeworkId && (runsOffice(user) || item.teacherId === user.teacherId));
    if (!homework) return;
    found = true;
    homework.feedback = feedback;
    homework.status = "reviewed";
  });
  if (!found) return { error: "That piece of homework is not yours." };
  refresh("/teach/homework", "/portal/homework", "/admin/homework");
  return { message: "Feedback saved." };
}

export async function updateHomework(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser(["teacher", "admin"]);
  const homeworkId = str(formData, "homeworkId");
  const title = str(formData, "title");
  const instructions = str(formData, "instructions");
  const due = str(formData, "due");
  const status = str(formData, "status");
  if (!title || !instructions || !due) return { error: "Add a title, instructions, and a due date." };
  if (status !== "assigned" && status !== "submitted" && status !== "reviewed") return { error: "Choose a status." };
  const [year, month, day] = due.split("-").map(Number);
  if (!year || !month || !day) return { error: "Choose a due date." };
  let found = false;
  await updateDb((db) => {
    const homework = db.homework.find((item) => item.id === homeworkId && (runsOffice(user) || item.teacherId === user.teacherId));
    if (!homework) return;
    found = true;
    homework.title = title;
    homework.instructions = instructions;
    homework.dueAt = zonedTimeToUtc(year, month, day, 18, 0).toISOString();
    homework.status = status;
    homework.feedback = str(formData, "feedback").slice(0, 2000);
  });
  if (!found) return { error: "That piece of homework cannot be edited." };
  refresh("/teach/homework", "/portal/homework", "/portal", "/admin/homework");
  return { message: "Homework saved." };
}

export async function deleteHomework(formData: FormData) {
  const user = await requireUser(["teacher", "admin"]);
  const homeworkId = str(formData, "homeworkId");
  await updateDb((db) => {
    db.homework = db.homework.filter((item) => !(item.id === homeworkId && (runsOffice(user) || item.teacherId === user.teacherId)));
  });
  refresh("/teach/homework", "/portal/homework", "/portal", "/admin/homework");
  const referer = (await headers()).get("referer") ?? "";
  redirect(referer.includes("/admin") ? "/admin/homework?deleted=1" : "/teach/homework?deleted=1");
}

async function readCourseInput(formData: FormData): Promise<{ error: string } | { value: Omit<import("./types").Course, "id" | "slug"> }> {
  const title = str(formData, "title");
  const subject = str(formData, "subject");
  const level = str(formData, "level");
  const summary = str(formData, "summary");
  const description = str(formData, "description");
  const teacherId = str(formData, "teacherId");
  const cost = Number(str(formData, "cost"));
  const durationMinutes = Number(str(formData, "duration"));
  if (title.length < 2) return { error: "Give the course a title." };
  if (!subject || !level) return { error: "Add a subject and a level." };
  if (summary.length < 8) return { error: "Add a one-line summary." };
  if (!Number.isFinite(cost) || cost <= 0 || cost > 500) return { error: "Enter a session price in pounds." };
  if (![30, 45, 60, 90].includes(durationMinutes)) return { error: "Choose a session length." };
  if (!(await readDb()).teachers.some((teacher) => teacher.id === teacherId)) return { error: "Choose a teacher." };
  return {
    value: {
      title,
      subject,
      level,
      summary,
      description,
      costPerSession: Math.round(cost * 100) / 100,
      durationMinutes,
      teacherId,
      published: formData.get("published") === "on",
    },
  };
}

export async function createCourse(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser(["admin"]);
  const parsed = await readCourseInput(formData);
  if ("error" in parsed) return parsed;
  await updateDb((db) => {
    let slug = slugify(parsed.value.title);
    if (db.courses.some((course) => course.slug === slug)) slug = `${slug}-${nid("x").slice(-4)}`;
    db.courses.push({ id: nid("crs"), slug, ...parsed.value });
  });
  refresh("/", "/courses", "/admin", "/admin/courses");
  return { message: "Course added." };
}

export async function updateCourse(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser(["admin"]);
  const id = str(formData, "id");
  const parsed = await readCourseInput(formData);
  if ("error" in parsed) return parsed;
  let found = false;
  await updateDb((db) => {
    const course = db.courses.find((item) => item.id === id);
    if (!course) return;
    found = true;
    Object.assign(course, parsed.value);
  });
  if (!found) return { error: "That course no longer exists." };
  refresh("/", "/courses", "/admin", "/admin/courses");
  return { message: "Course saved." };
}

export async function createTeacher(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser(["admin"]);
  const name = str(formData, "name");
  const email = str(formData, "email").toLowerCase();
  const password = str(formData, "password");
  const bio = str(formData, "bio");
  const subjects = str(formData, "subjects")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  if (name.length < 2) return { error: "Add the teacher’s name." };
  if (!isEmail(email)) return { error: "That email does not look right." };
  if (password.length < 8) return { error: "Set a password of at least 8 characters." };
  if (!subjects.length) return { error: "Add at least one subject." };
  if ((await readDb()).users.some((user) => user.email === email)) return { error: "That email is already in use." };

  await updateDb((db) => {
    const userId = nid("usr");
    const teacherId = nid("tch");
    const user: User = {
      id: userId,
      role: "teacher",
      name,
      username: email.split("@")[0].replace(/[^a-z0-9._]/g, "").slice(0, 20) || userId,
      email,
      passwordHash: hashPassword(password),
      phone: "",
      preferredPlatform: "online",
      yearGroup: "",
      teacherId,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    db.teachers.push({ id: teacherId, name, email, bio, subjects, userId });
    db.availability.push(
      { id: nid("avl"), teacherId, dayOfWeek: 2, startMinutes: 16 * 60, endMinutes: 19 * 60 },
      { id: nid("avl"), teacherId, dayOfWeek: 4, startMinutes: 16 * 60, endMinutes: 19 * 60 },
    );
  });
  refresh("/admin/teachers", "/admin/courses", "/");
  return { message: "Teacher added. Default hours are Tuesday and Thursday, 16:00–19:00. Change them below." };
}

export async function updateTeacher(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser(["admin"]);
  const id = str(formData, "id");
  const name = str(formData, "name");
  const bio = str(formData, "bio");
  const password = str(formData, "password");
  const subjects = str(formData, "subjects")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  if (name.length < 2) return { error: "Add the teacher’s name." };
  if (!subjects.length) return { error: "Add at least one subject." };
  if (password && password.length < 8) return { error: "Passwords need at least 8 characters." };

  const windows: { dayOfWeek: number; startMinutes: number; endMinutes: number }[] = [];
  for (let day = 0; day < 7; day += 1) {
    if (formData.get(`day_${day}`) !== "on") continue;
    const start = parseMinutes(str(formData, `start_${day}`));
    const end = parseMinutes(str(formData, `end_${day}`));
    if (start === null || end === null || end <= start) {
      return { error: `Check the hours for ${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][day]}.` };
    }
    windows.push({ dayOfWeek: day, startMinutes: start, endMinutes: end });
  }

  let found = false;
  await updateDb((db) => {
    const teacher = db.teachers.find((item) => item.id === id);
    if (!teacher) return;
    found = true;
    teacher.name = name;
    teacher.bio = bio;
    teacher.subjects = subjects;
    const account = db.users.find((item) => item.id === teacher.userId);
    if (account) {
      account.name = name;
      if (password) account.passwordHash = hashPassword(password);
    }
    db.availability = db.availability.filter((item) => item.teacherId !== id);
    windows.forEach((window) => {
      db.availability.push({ id: nid("avl"), teacherId: id, ...window });
    });
  });
  if (!found) return { error: "That teacher no longer exists." };
  refresh("/admin/teachers", "/", "/courses", "/portal/book");
  return { message: "Teacher saved." };
}

export async function deleteStudent(formData: FormData) {
  await requireUser(["admin"]);
  const id = str(formData, "id");
  await updateDb((db) => {
    const student = db.users.find((user) => user.id === id && user.role === "student");
    if (!student) return;
    db.users = db.users.filter((user) => user.id !== id);
    db.enrollments = db.enrollments.filter((item) => item.studentId !== id);
    db.bookings = db.bookings.filter((item) => item.studentId !== id);
    db.homework = db.homework.filter((item) => item.studentId !== id);
    db.progress = db.progress.filter((item) => item.studentId !== id);
    db.payments = db.payments.filter((item) => item.studentId !== id);
    db.notifications = db.notifications.filter((item) => item.userId !== id);
  });
  refresh("/admin/students", "/admin", "/admin/bookings", "/teach", "/teach/homework");
  redirect("/admin/students?deleted=1");
}

export async function deleteTeacher(formData: FormData) {
  await requireUser(["admin"]);
  const id = str(formData, "id");
  const alsoCourses = formData.get("alsoCourses") === "on";
  const db = (await readDb());
  const teacher = db.teachers.find((item) => item.id === id);
  if (!teacher) redirect("/admin/teachers");
  const courseCount = db.courses.filter((course) => course.teacherId === id).length;
  if (courseCount > 0 && !alsoCourses) redirect("/admin/teachers?error=courses");

  await updateDb((store) => {
    const current = store.teachers.find((item) => item.id === id);
    if (!current) return;
    const courseIds = new Set(store.courses.filter((course) => course.teacherId === id).map((course) => course.id));
    if (alsoCourses) {
      store.courses = store.courses.filter((course) => course.teacherId !== id);
      store.enrollments = store.enrollments.filter((item) => !courseIds.has(item.courseId));
      store.trials = store.trials.map((trial) => (courseIds.has(trial.courseId) ? { ...trial, courseId: "" } : trial));
    }
    store.homework = store.homework.filter((item) => item.teacherId !== id && !courseIds.has(item.courseId));
    store.bookings = store.bookings.filter((item) => item.teacherId !== id);
    store.availability = store.availability.filter((item) => item.teacherId !== id);
    store.teachers = store.teachers.filter((item) => item.id !== id);
    store.users = store.users.filter((user) => user.id !== current.userId);
  });
  refresh("/admin/teachers", "/admin/courses", "/admin/bookings", "/admin", "/", "/courses", "/teach");
  redirect("/admin/teachers?deleted=1");
}

export async function deleteCourse(formData: FormData) {
  await requireUser(["admin"]);
  const id = str(formData, "id");
  await updateDb((db) => {
    if (!db.courses.some((course) => course.id === id)) return;
    db.courses = db.courses.filter((course) => course.id !== id);
    db.enrollments = db.enrollments.filter((item) => item.courseId !== id);
    db.bookings = db.bookings.filter((item) => item.courseId !== id);
    db.homework = db.homework.filter((item) => item.courseId !== id);
    db.trials = db.trials.map((trial) => (trial.courseId === id ? { ...trial, courseId: "" } : trial));
  });
  refresh("/", "/courses", "/admin", "/admin/courses", "/admin/bookings", "/admin/homework", "/portal");
  redirect("/admin/courses?deleted=1");
}

async function readStudentInput(formData: FormData, currentId = "") {
  const name = str(formData, "name");
  const email = str(formData, "email").toLowerCase();
  const phone = str(formData, "phone");
  const yearGroup = str(formData, "yearGroup");
  const place = placeOf(str(formData, "platform"));
  const password = str(formData, "password");
  if (name.length < 2) return { error: "Add the student’s name." };
  if (!isEmail(email)) return { error: "That email does not look right." };
  if (!place) return { error: "Choose online or onsite." };
  if (password && password.length < 8) return { error: "Passwords need at least 8 characters." };
  const db = await readDb();
  if (db.users.some((user) => user.email === email && user.id !== currentId)) {
    return { error: "That email is already in use." };
  }
  const known = new Set(db.courses.map((course) => course.id));
  const courseIds = [...new Set(formData.getAll("courseId").map(String))].filter((id) => known.has(id));
  return { value: { name, email, phone, yearGroup, place, password, courseIds } };
}

function replaceEnrollments(db: import("./types").Database, studentId: string, courseIds: string[]) {
  db.enrollments = db.enrollments.filter((item) => item.studentId !== studentId);
  courseIds.forEach((courseId) => {
    db.enrollments.push({ id: nid("enr"), studentId, courseId, createdAt: new Date().toISOString() });
  });
}

export async function createStudent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser(["admin"]);
  const parsed = await readStudentInput(formData);
  if ("error" in parsed) return parsed;
  if (!parsed.value.password) return { error: "Set a password of at least 8 characters." };
  const id = nid("usr");
  await updateDb((db) => {
    db.users.push({
      id,
      role: "student",
      name: parsed.value.name,
      username: parsed.value.email.split("@")[0].replace(/[^a-z0-9._]/g, "").slice(0, 20) || id,
      email: parsed.value.email,
      passwordHash: hashPassword(parsed.value.password),
      phone: parsed.value.phone,
      preferredPlatform: parsed.value.place,
      yearGroup: parsed.value.yearGroup,
      createdAt: new Date().toISOString(),
    });
    replaceEnrollments(db, id, parsed.value.courseIds);
  });
  refresh("/admin/students", "/admin");
  return { message: "Student added. They can log in with that email and password." };
}

export async function updateStudent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser(["admin"]);
  const id = str(formData, "id");
  const parsed = await readStudentInput(formData, id);
  if ("error" in parsed) return parsed;
  let found = false;
  await updateDb((db) => {
    const student = db.users.find((user) => user.id === id && user.role === "student");
    if (!student) return;
    found = true;
    student.name = parsed.value.name;
    student.email = parsed.value.email;
    student.phone = parsed.value.phone;
    student.yearGroup = parsed.value.yearGroup;
    student.preferredPlatform = parsed.value.place;
    if (parsed.value.password) student.passwordHash = hashPassword(parsed.value.password);
    replaceEnrollments(db, id, parsed.value.courseIds);
  });
  if (!found) return { error: "That student no longer exists." };
  refresh("/admin/students", "/portal", "/portal/profile", "/portal/book");
  return { message: "Student saved." };
}

function londonFromLocal(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;
  return zonedTimeToUtc(Number(year), Number(month), Number(day), Number(hour), Number(minute));
}

function clashes(db: import("./types").Database, booking: { id?: string; studentId: string; teacherId: string; startsAt: string; endsAt: string }) {
  return db.bookings.some((item) => {
    if (item.id === booking.id || item.status === "cancelled") return false;
    const sameParty = item.teacherId === booking.teacherId || item.studentId === booking.studentId;
    if (!sameParty) return false;
    return new Date(booking.startsAt) < new Date(item.endsAt) && new Date(item.startsAt) < new Date(booking.endsAt);
  });
}

async function readBookingInput(formData: FormData) {
  const studentId = str(formData, "studentId");
  const courseId = str(formData, "courseId");
  const starts = londonFromLocal(str(formData, "startsAt"));
  const place = str(formData, "location");
  const location: LessonLocation | null = place === "online" || place === "in_person" ? place : null;
  const status = str(formData, "status");
  const attendance = str(formData, "attendance");
  const paymentStatus = str(formData, "paymentStatus");
  const db = (await readDb());
  const student = db.users.find((user) => user.id === studentId && user.role === "student");
  const course = db.courses.find((item) => item.id === courseId);
  if (!student) return { error: "Choose a student." };
  if (!course) return { error: "Choose a course." };
  if (!starts) return { error: "Choose a date and time. Times are London." };
  if (!location) return { error: "Choose online or in person." };
  if (status !== "scheduled" && status !== "completed" && status !== "cancelled") return { error: "Choose a status." };
  if (attendance !== "unmarked" && attendance !== "present" && attendance !== "late" && attendance !== "absent") {
    return { error: "Choose attendance." };
  }
  if (paymentStatus !== "unpaid" && paymentStatus !== "paid" && paymentStatus !== "waived") return { error: "Choose a payment status." };
  const ends = new Date(starts.getTime() + course.durationMinutes * 60 * 1000);
  return {
    value: {
      studentId,
      courseId,
      teacherId: course.teacherId,
      startsAt: starts.toISOString(),
      endsAt: ends.toISOString(),
      location,
      status: status as import("./types").BookingStatus,
      attendance: attendance as import("./types").Attendance,
      paymentStatus: paymentStatus as PaymentStatus,
      meetingDetail: str(formData, "meetingDetail").slice(0, 500),
      teacherNote: str(formData, "teacherNote").slice(0, 1000),
    },
  };
}

export async function createBooking(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser(["admin"]);
  const parsed = await readBookingInput(formData);
  if ("error" in parsed) return parsed;
  if (clashes((await readDb()), parsed.value)) return { error: "That student or teacher already has a lesson then." };
  await updateDb((db) => {
    if (clashes(db, parsed.value)) return;
    db.bookings.push({
      id: nid("bk"),
      ...parsed.value,
      lessonKind: "tajweed",
      platform: "zoom",
      format: "individual",
      groupMembers: [],
      approval: parsed.value.status === "cancelled" ? "rejected" : "accepted",
      createdAt: new Date().toISOString(),
    });
  });
  if (!(await readDb()).bookings.some((item) => item.studentId === parsed.value.studentId && item.startsAt === parsed.value.startsAt)) {
    return { error: "That student or teacher already has a lesson then." };
  }
  refresh("/admin/bookings", "/portal", "/portal/sessions", "/teach");
  return { message: "Booking added." };
}

export async function updateBooking(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser(["admin"]);
  const id = str(formData, "id");
  const parsed = await readBookingInput(formData);
  if ("error" in parsed) return parsed;
  if (clashes((await readDb()), { ...parsed.value, id })) return { error: "That student or teacher already has a lesson then." };
  let found = false;
  await updateDb((db) => {
    const booking = db.bookings.find((item) => item.id === id);
    if (!booking) return;
    if (clashes(db, { ...parsed.value, id })) return;
    found = true;
    Object.assign(booking, parsed.value);
  });
  if (!found) return { error: "That booking could not be saved." };
  refresh("/admin/bookings", "/portal", "/portal/sessions", "/portal/attendance", "/teach");
  return { message: "Booking saved." };
}

export async function deleteBooking(formData: FormData) {
  await requireUser(["admin"]);
  const id = str(formData, "id");
  await updateDb((db) => {
    db.bookings = db.bookings.filter((item) => item.id !== id);
  });
  refresh("/admin/bookings", "/portal", "/portal/sessions", "/teach");
  redirect("/admin/bookings?deleted=1");
}

async function readTrialInput(formData: FormData) {
  const name = str(formData, "name");
  const email = str(formData, "email").toLowerCase();
  const phone = str(formData, "phone");
  const courseId = str(formData, "courseId");
  const platform = platformOf(str(formData, "platform"));
  const preferredTime = str(formData, "preferredTime");
  const message = str(formData, "message").slice(0, 1000);
  if (name.length < 2) return { error: "Add a name." };
  if (!isEmail(email)) return { error: "That email does not look right." };
  if (phone.length < 8) return { error: "Add a phone number." };
  if (!platform) return { error: "Choose an app." };
  if (preferredTime.length < 3) return { error: "Choose a free time." };
  if (courseId && !(await readDb()).courses.some((course) => course.id === courseId)) return { error: "Choose a course from the list." };
  return { value: { name, email, phone, courseId, platform, preferredTime, message } };
}

export async function createTrial(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser(["admin"]);
  const parsed = await readTrialInput(formData);
  if ("error" in parsed) return parsed;
  if (!trialTimeIsFree((await readDb()), parsed.value.courseId, parsed.value.preferredTime)) {
    return { error: "That time has just gone. Pick another free time." };
  }
  await updateDb((db) => {
    db.trials.unshift({ id: nid("tr"), ...parsed.value, createdAt: new Date().toISOString() });
  });
  refresh("/admin/trials", "/admin");
  return { message: "Trial request added." };
}

export async function updateTrial(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser(["admin"]);
  const id = str(formData, "id");
  const parsed = await readTrialInput(formData);
  if ("error" in parsed) return parsed;
  const current = (await readDb()).trials.find((item) => item.id === id);
  if (!current) return { error: "That trial request no longer exists." };
  const kept = parsed.value.preferredTime === current.preferredTime;
  if (!kept && !trialTimeIsFree((await readDb()), parsed.value.courseId, parsed.value.preferredTime)) {
    return { error: "That time has just gone. Pick another free time." };
  }
  let found = false;
  await updateDb((db) => {
    const trial = db.trials.find((item) => item.id === id);
    if (!trial) return;
    found = true;
    Object.assign(trial, parsed.value);
  });
  if (!found) return { error: "That trial request no longer exists." };
  refresh("/admin/trials", "/admin");
  return { message: "Trial request saved." };
}

export async function deleteTrial(formData: FormData) {
  await requireUser(["admin"]);
  const id = str(formData, "id");
  await updateDb((db) => {
    db.trials = db.trials.filter((item) => item.id !== id);
  });
  refresh("/admin/trials", "/admin");
  redirect("/admin/trials?deleted=1");
}

export async function setLanguage(formData: FormData) {
  const lang = str(formData, "lang") === "ar" ? "ar" : "en";
  const next = safeNext(str(formData, "next")) || "/";
  const jar = await cookies();
  jar.set("alhabib_lang", lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  redirect(next);
}

export async function apologizeForLesson(formData: FormData) {
  const user = await requireUser(["student"]);
  const bookingId = str(formData, "bookingId");
  const booking = (await readDb()).bookings.find((item) => item.id === bookingId && item.studentId === user.id);
  if (!booking || booking.status !== "scheduled" || !isLondonToday(booking.startsAt)) redirect("/portal/sessions");
  await updateDb((db) => {
    const row = db.bookings.find((item) => item.id === bookingId && item.studentId === user.id);
    if (!row || row.status !== "scheduled" || !isLondonToday(row.startsAt)) return;
    row.status = "cancelled";
    notifyStaff(
      db,
      "Lesson apology",
      `${user.name} apologized for today's lesson at ${formatWhen(row.startsAt)}. The time is free.`,
      "/admin",
    );
  });
  refresh("/portal", "/portal/sessions", "/portal/book", "/teach", "/admin", "/admin/bookings");
  redirect("/portal/sessions?apologized=1");
}

async function decide(bookingId: string, approval: Approval) {
  const booking = (await readDb()).bookings.find((item) => item.id === bookingId);
  if (!booking || booking.approval !== "pending") return;
  await updateDb((db) => {
    const row = db.bookings.find((item) => item.id === bookingId);
    if (!row || row.approval !== "pending") return;
    const student = db.users.find((item) => item.id === row.studentId);
    const teacher = db.teachers.find((item) => item.id === row.teacherId);
    row.approval = approval;
    if (approval === "rejected") row.status = "cancelled";
    if (!student) return;
    const people = [{ name: student.name, phone: student.phone, email: student.email }, ...row.groupMembers];
    const body =
      approval === "accepted"
        ? lessonText({
            kind: row.lessonKind,
            location: row.location,
            format: row.format,
            startsAt: row.startsAt,
            teacherName: teacher?.name ?? "Qari Mohamed Shuayr al-Azhari",
            members: people,
            accepted: true,
          })
        : `Al Habib Academy / أكاديمية الحبيب\nThis time was not accepted / لم يُقبل هذا الموعد.\n${formatWhen(row.startsAt)}\nPlease choose another time.`;
    for (const person of people) {
      sendBoth(db, person, approval === "accepted" ? "Lesson confirmed" : "Lesson not accepted", body, row.id);
    }
    if (student) notifyUser(db, student.id, approval === "accepted" ? "Lesson confirmed" : "Lesson not accepted", body, "/portal/sessions");
  });
}

export async function acceptBooking(formData: FormData) {
  const user = await requireUser(["admin", "teacher"]);
  await decide(str(formData, "bookingId"), "accepted");
  refresh("/admin", "/admin/bookings", "/portal", "/portal/sessions", "/teach");
  redirect("/admin?accepted=1");
}

export async function rejectBooking(formData: FormData) {
  const user = await requireUser(["admin", "teacher"]);
  await decide(str(formData, "bookingId"), "rejected");
  refresh("/admin", "/admin/bookings", "/portal", "/portal/sessions", "/portal/book", "/teach");
  redirect("/admin?rejected=1");
}

export async function broadcastNotice(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser(["admin"]);
  const body = str(formData, "body").slice(0, 500);
  if (body.length < 2) return { error: "Write the message first." };
  await updateDb((db) => {
    const students = db.users.filter((user) => user.role === "student");
    for (const student of students) {
      sendBoth(db, student, "Al Habib Academy", `Al Habib Academy / أكاديمية الحبيب\n${body}`, "");
      notifyUser(db, student.id, "Academy message", body, "/portal");
    }
  });
  refresh("/admin", "/portal");
  redirect("/admin?sent=1");
}

export async function markNotificationsRead() {
  const user = await requireUser();
  await updateDb((db) => {
    for (const note of db.notifications) {
      if (note.userId === user.id) note.read = true;
    }
  });
  refresh("/admin", "/teach", "/portal");
}

export async function saveProgress(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser(["teacher", "admin"]);
  const studentId = str(formData, "studentId");
  const surah = str(formData, "surah");
  const fromAyah = Number(str(formData, "fromAyah"));
  const toAyah = Number(str(formData, "toAyah"));
  const status = str(formData, "status") as ProgressStatus;
  const note = str(formData, "note").slice(0, 500);
  const student = (await readDb()).users.find((item) => item.id === studentId && item.role === "student");
  if (!student) return { error: "Choose a student." };
  if (surah.length < 2) return { error: "Name the surah." };
  if (!Number.isInteger(fromAyah) || !Number.isInteger(toAyah) || fromAyah < 1 || toAyah < fromAyah) {
    return { error: "Check the ayah numbers." };
  }
  if (status !== "learning" && status !== "memorized" && status !== "needs_revision") return { error: "Choose a status." };
  await updateDb((db) => {
    db.progress.unshift({
      id: nid("prg"),
      studentId,
      surah,
      fromAyah,
      toAyah,
      status,
      note,
      updatedAt: new Date().toISOString(),
    });
  });
  refresh("/portal/progress", "/admin", "/teach");
  return { message: "Memorization saved. The student can see it in their account." };
}

export async function payByCard(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser(["student"]);
  const bookingId = str(formData, "bookingId");
  const currency = str(formData, "currency") as Currency;
  const country = str(formData, "country") as PayCountry;
  const brand = str(formData, "brand");
  const last4 = str(formData, "last4");
  const cardholder = str(formData, "cardholder");
  if (currency !== "GBP" && currency !== "USD" && currency !== "EGP") return { error: "Choose GBP, USD, or EGP." };
  if (country !== "england" && country !== "usa" && country !== "egypt") return { error: "Choose England, the USA, or Egypt." };
  if (brand !== "visa" && brand !== "mastercard") return { error: "Use a Visa or Mastercard." };
  if (!/^\d{4}$/.test(last4)) return { error: "Check the card number." };
  if (cardholder.length < 2) return { error: "Add the name on the card." };

  const db = (await readDb());
  const booking = db.bookings.find((item) => item.id === bookingId && item.studentId === user.id);
  if (!booking || booking.status === "cancelled") return { error: "That lesson cannot be paid." };
  if (booking.paymentStatus === "paid") return { error: "This lesson is already paid." };
  const lesson = lessonById(booking.lessonKind);
  const amount = convertFromGbp(lesson?.gbp ?? db.courses.find((item) => item.id === booking.courseId)?.costPerSession ?? 25, currency);

  await updateDb((store) => {
    const row = store.bookings.find((item) => item.id === bookingId && item.studentId === user.id);
    if (!row || row.paymentStatus === "paid" || row.status === "cancelled") return;
    row.paymentStatus = "paid";
    store.payments.unshift({
      id: nid("pay"),
      studentId: user.id,
      bookingId,
      currency,
      amount,
      country,
      brand,
      last4,
      cardholder,
      createdAt: new Date().toISOString(),
    });
  });
  refresh("/portal", "/portal/sessions", "/portal/pay", "/admin", "/teach");
  redirect("/portal/pay?paid=1");
}
