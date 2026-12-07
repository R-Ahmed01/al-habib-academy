import { Badge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { getLocale } from "@/lib/locale";
import type { ProgressStatus } from "@/lib/types";

export const metadata = { title: "Memorization" };

function label(status: ProgressStatus, t: (key: "learning" | "memorized" | "needsRevision") => string) {
  if (status === "memorized") return t("memorized");
  if (status === "needs_revision") return t("needsRevision");
  return t("learning");
}

export default async function ProgressPage() {
  const user = await requireUser(["student"]);
  const { t } = await getLocale();
  const rows = (await readDb())
    .progress.filter((item) => item.studentId === user.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div>
      <h1 className="font-display text-4xl tracking-tight">{t("progress")}</h1>
      {rows.length ? (
        <ul className="mt-6 grid gap-3">
          {rows.map((row) => (
            <li key={row.id} className="rounded-3xl border border-line bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl tracking-tight">{row.surah}</h2>
                <Badge tone={row.status === "memorized" ? "pine" : row.status === "needs_revision" ? "warn" : "neutral"}>{label(row.status, t)}</Badge>
              </div>
              <p className="mt-2 text-sm text-muted">
                {t("fromAyah")} {row.fromAyah} · {t("toAyah")} {row.toAyah}
              </p>
              {row.note ? <p className="mt-2 text-sm leading-6">{row.note}</p> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-muted">{t("progressEmpty")}</p>
      )}
    </div>
  );
}
