import type { Metadata } from "next";
import { Cormorant_Garamond, Figtree, Noto_Naskh_Arabic } from "next/font/google";
import { TrialButton } from "@/components/trial-button";
import { readDb } from "@/lib/db";
import { getLocale } from "@/lib/locale";
import { presentCourse } from "@/lib/localize";
import { trialDays } from "@/lib/trials";
import "./globals.css";

const sans = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
});
const arabic = Noto_Naskh_Arabic({ subsets: ["arabic"], weight: ["500", "600"], variable: "--font-naskh" });

export const metadata: Metadata = {
  title: { default: "Al Habib Academy", template: "%s · Al Habib Academy" },
  description:
    "One-to-one Quran lessons in tajweed, the maqamat, and a full recitation. Book a session on WhatsApp, Teams, Zoom, or Google Meet.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang, dir } = await getLocale();
  const db = (await readDb());
  const courses = db.courses
    .filter((course) => course.published)
    .map((course) => ({ id: course.id, title: presentCourse(course, lang).title, days: trialDays(db, course.id, lang) }));
  const openDays = trialDays(db, "", lang);

  return (
    <html lang={lang} dir={dir} className={`${sans.variable} ${display.variable} ${arabic.variable}`}>
      <body className={`min-h-screen bg-paper pb-24 text-ink antialiased ${lang === "ar" ? "font-arabic" : "font-sans"}`}>
        {children}
        <TrialButton courses={courses} openDays={openDays} lang={lang} />
      </body>
    </html>
  );
}
