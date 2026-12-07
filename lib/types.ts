export type Role = "student" | "teacher" | "developer";

export type Platform = "whatsapp" | "teams" | "zoom" | "google_meet";

export type BookingStatus = "scheduled" | "completed" | "cancelled";

export type Attendance = "unmarked" | "present" | "late" | "absent";

export type HomeworkStatus = "assigned" | "submitted" | "reviewed";

export type PaymentStatus = "unpaid" | "paid" | "waived";

export type LessonKind = "memorization" | "revision" | "tajweed";

export type LessonLocation = "online" | "in_person";

export type LessonFormat = "individual" | "group";

export type Approval = "pending" | "accepted" | "rejected";

export type Currency = "GBP" | "USD" | "EGP";

export type PayCountry = "england" | "usa" | "egypt";

export type CardBrand = "visa" | "mastercard";

export type ProgressStatus = "learning" | "memorized" | "needs_revision";

export type ActionState = {
  error?: string;
  message?: string;
  resetPath?: string;
};

export interface User {
  id: string;
  role: Role;
  name: string;
  username: string;
  email: string;
  passwordHash: string;
  phone: string;
  preferredPlatform: LessonLocation;
  yearGroup: string;
  teacherId?: string;
  createdAt: string;
}

export interface Teacher {
  id: string;
  name: string;
  email: string;
  bio: string;
  subjects: string[];
  userId: string;
  zoomLink?: string;
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  subject: string;
  level: string;
  summary: string;
  description: string;
  costPerSession: number;
  durationMinutes: number;
  teacherId: string;
  published: boolean;
}

export interface Availability {
  id: string;
  teacherId: string;
  dayOfWeek: number;
  startMinutes: number;
  endMinutes: number;
}

export interface Enrollment {
  id: string;
  studentId: string;
  courseId: string;
  createdAt: string;
}

export interface Booking {
  id: string;
  studentId: string;
  courseId: string;
  teacherId: string;
  startsAt: string;
  endsAt: string;
  platform: Platform;
  meetingDetail: string;
  lessonKind: LessonKind;
  location: LessonLocation;
  format: LessonFormat;
  groupMembers: GroupMember[];
  approval: Approval;
  status: BookingStatus;
  attendance: Attendance;
  paymentStatus: PaymentStatus;
  teacherNote: string;
  createdAt: string;
}

export interface GroupMember {
  name: string;
  phone: string;
  email: string;
}

export interface Homework {
  id: string;
  courseId: string;
  teacherId: string;
  studentId: string;
  title: string;
  instructions: string;
  dueAt: string;
  status: HomeworkStatus;
  submission: string;
  feedback: string;
  createdAt: string;
}

export interface TrialRequest {
  id: string;
  name: string;
  email: string;
  phone: string;
  courseId: string;
  platform: Platform;
  preferredTime: string;
  message: string;
  createdAt: string;
}

export interface OutboundMessage {
  id: string;
  channel: "whatsapp" | "email";
  toName: string;
  toPhone: string;
  toEmail: string;
  subject: string;
  body: string;
  link: string;
  bookingId: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  href: string;
  read: boolean;
  createdAt: string;
}

export interface Progress {
  id: string;
  studentId: string;
  surah: string;
  fromAyah: number;
  toAyah: number;
  status: ProgressStatus;
  note: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  studentId: string;
  bookingId: string;
  currency: Currency;
  amount: number;
  country: PayCountry;
  brand: CardBrand;
  last4: string;
  cardholder: string;
  createdAt: string;
}

export interface PasswordReset {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  createdAt: string;
}

export interface Database {
  users: User[];
  teachers: Teacher[];
  courses: Course[];
  availability: Availability[];
  enrollments: Enrollment[];
  bookings: Booking[];
  homework: Homework[];
  trials: TrialRequest[];
  messages: OutboundMessage[];
  notifications: Notification[];
  progress: Progress[];
  payments: Payment[];
  resets: PasswordReset[];
}
