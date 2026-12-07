import type { CopyKey } from "./i18n";

export function staffLinks(t: (key: CopyKey) => string, options?: { portal?: boolean }) {
  return [
    ...(options?.portal ? [{ href: "/portal", label: t("portal") }] : []),
    { href: "/teach", label: t("schedule") },
    { href: "/teach/homework", label: t("homework") },
    { href: "/admin", label: t("office") },
    { href: "/admin/courses", label: t("courses") },
    { href: "/admin/teachers", label: t("teachers") },
    { href: "/admin/bookings", label: t("bookings") },
    { href: "/admin/homework", label: t("allHomework") },
    { href: "/admin/trials", label: t("trials") },
    { href: "/admin/students", label: t("studentsHeading") },
  ];
}
