import "server-only";
import { cookies } from "next/headers";
import { translate, type CopyKey, type Lang } from "./i18n";

export async function getLocale() {
  const jar = await cookies();
  const lang: Lang = jar.get("alhabib_lang")?.value === "ar" ? "ar" : "en";
  return {
    lang,
    dir: lang === "ar" ? ("rtl" as const) : ("ltr" as const),
    t: (key: CopyKey) => translate(lang, key),
  };
}
