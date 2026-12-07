"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, requestPasswordReset, resetPassword, signup } from "@/lib/actions";
import { translate, type Lang } from "@/lib/i18n";
import { PlatformPicker } from "./platform-picker";
import { StateForm, SubmitButton } from "./forms";
import { fieldClass, labelClass } from "./ui";

export function LoginForm({ next = "", lang }: { next?: string; lang: Lang }) {
  const t = (key: Parameters<typeof translate>[1]) => translate(lang, key);
  return (
    <StateForm action={login} className="grid gap-4">
      <input type="hidden" name="next" value={next} />
      <label className={labelClass}>
        {t("email")}
        <input name="email" type="email" required autoComplete="email" className={fieldClass} />
      </label>
      <label className={labelClass}>
        {t("password")}
        <input name="password" type="password" required autoComplete="current-password" className={fieldClass} />
      </label>
      <Link href="/forgot" className="justify-self-start text-sm font-semibold text-pine underline">
        {t("forgot")}
      </Link>
      <SubmitButton>{t("login")}</SubmitButton>
      <p className="text-sm text-muted">
        {t("newHere")}{" "}
        <Link href={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"} className="font-semibold text-pine underline">
          {t("createStudent")}
        </Link>
      </p>
    </StateForm>
  );
}

export function ForgotForm({ lang }: { lang: Lang }) {
  const t = (key: Parameters<typeof translate>[1]) => translate(lang, key);
  const [state, action] = useActionState(requestPasswordReset, {});
  if (state.resetPath) {
    return (
      <div className="grid gap-4">
        <p className="rounded-2xl bg-pine-soft px-3 py-2 text-sm text-pine">{t("forgotReady")}</p>
        <Link href={state.resetPath} className="font-semibold text-pine underline">
          {t("choosePassword")}
        </Link>
        <Link href="/login" className="text-sm font-semibold text-pine underline">
          {t("backToLogin")}
        </Link>
      </div>
    );
  }
  return (
    <form action={action} className="grid gap-4">
      {state.error ? <p className="rounded-2xl bg-rose-50 px-3 py-2 text-sm text-rose-800">{state.error}</p> : null}
      <label className={labelClass}>
        {t("email")}
        <input name="email" type="email" required autoComplete="email" className={fieldClass} />
      </label>
      <SubmitButton>{t("forgotSend")}</SubmitButton>
      <Link href="/login" className="text-sm font-semibold text-pine underline">
        {t("backToLogin")}
      </Link>
    </form>
  );
}

export function ResetForm({ token, lang }: { token: string; lang: Lang }) {
  const t = (key: Parameters<typeof translate>[1]) => translate(lang, key);
  const [state, action] = useActionState(resetPassword, {});
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="token" value={token} />
      {state.error ? <p className="rounded-2xl bg-rose-50 px-3 py-2 text-sm text-rose-800">{state.error}</p> : null}
      <label className={labelClass}>
        {t("newPassword")}
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className={fieldClass} />
      </label>
      <label className={labelClass}>
        {t("confirmPassword")}
        <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={fieldClass} />
      </label>
      <SubmitButton>{t("savePassword")}</SubmitButton>
    </form>
  );
}

export function SignupForm({ next = "", lang }: { next?: string; lang: Lang }) {
  const t = (key: Parameters<typeof translate>[1]) => translate(lang, key);
  return (
    <StateForm action={signup} className="grid gap-4">
      <input type="hidden" name="next" value={next} />
      <label className={labelClass}>
        {t("yourName")}
        <input name="name" required autoComplete="name" className={fieldClass} />
      </label>
      <label className={labelClass}>
        {t("username")}
        <input name="username" required autoComplete="username" minLength={3} maxLength={20} className={fieldClass} placeholder={t("usernameHint")} />
      </label>
      <label className={labelClass}>
        {t("email")}
        <input name="email" type="email" required autoComplete="email" className={fieldClass} />
      </label>
      <label className={labelClass}>
        {t("password")}
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className={fieldClass} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          {t("phone")}
          <input name="phone" autoComplete="tel" className={fieldClass} placeholder={t("phoneNeeded")} />
        </label>
        <label className={labelClass}>
          {t("yearGroup")}
          <input name="yearGroup" className={fieldClass} placeholder={t("yearGroupHint")} />
        </label>
      </div>
      <PlatformPicker lang={lang} />
      <SubmitButton>{t("createAccount")}</SubmitButton>
      <p className="text-sm text-muted">
        {t("alreadyJoined")}{" "}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-semibold text-pine underline">
          {t("login")}
        </Link>
      </p>
    </StateForm>
  );
}
