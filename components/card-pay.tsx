"use client";

import { useState } from "react";
import { payByCard } from "@/lib/actions";
import { translate, type CopyKey, type Lang } from "@/lib/i18n";
import { COUNTRIES, CURRENCIES, formatMoney } from "@/lib/lessons";
import type { Currency, PayCountry } from "@/lib/types";
import { fieldClass, labelClass, primaryButton } from "./ui";

const CARDS = new Set(["4242424242424242", "5555555555554444"]);

function digits(value: string) {
  return value.replace(/\D/g, "");
}

function luhn(value: string) {
  let sum = 0;
  let alt = false;
  for (let index = value.length - 1; index >= 0; index -= 1) {
    let digit = Number(value[index]);
    if (alt) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export function CardPay({
  lang,
  bookingId,
  amounts,
}: {
  lang: Lang;
  bookingId: string;
  amounts: Record<Currency, string>;
}) {
  const t = (key: CopyKey) => translate(lang, key);
  const [country, setCountry] = useState<PayCountry>("england");
  const [currency, setCurrency] = useState<Currency>("GBP");
  const [cardholder, setCardholder] = useState("");
  const [number, setNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function onCountry(value: PayCountry) {
    setCountry(value);
    setCurrency(COUNTRIES.find((item) => item.id === value)?.currency ?? "GBP");
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const pan = digits(number);
    const [monthText, yearText] = expiry.split("/");
    const month = Number(monthText);
    const year = Number(yearText);
    const now = new Date();
    const expiryOk = month >= 1 && month <= 12 && yearText?.length === 2 && (2000 + year > now.getFullYear() || (2000 + year === now.getFullYear() && month >= now.getMonth() + 1));
    const brand = pan.startsWith("4") ? "visa" : pan.startsWith("5") ? "mastercard" : "";
    if (!CARDS.has(pan) || !luhn(pan) || !brand) {
      setError(t("cardHint"));
      return;
    }
    if (!expiryOk || digits(cvc).length !== 3 || cardholder.trim().length < 2) {
      setError(t("cardHint"));
      return;
    }
    const body = new FormData();
    body.set("bookingId", bookingId);
    body.set("currency", currency);
    body.set("country", country);
    body.set("brand", brand);
    body.set("last4", pan.slice(-4));
    body.set("cardholder", cardholder.trim());
    setPending(true);
    const result = await payByCard({}, body);
    if (result?.error) {
      setError(result.error);
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid max-w-lg gap-4">
      {error ? <p className="rounded-2xl bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p> : null}
      <label className={labelClass}>
        {t("country")}
        <select value={country} onChange={(event) => onCountry(event.target.value as PayCountry)} className={fieldClass}>
          {COUNTRIES.map((item) => (
            <option key={item.id} value={item.id}>
              {t(item.id)}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        {t("currency")}
        <select value={currency} onChange={(event) => setCurrency(event.target.value as Currency)} className={fieldClass}>
          {CURRENCIES.map((item) => (
            <option key={item} value={item}>
              {item} · {amounts[item] || formatMoney(0, item, lang)}
            </option>
          ))}
        </select>
      </label>
      <p className="font-display text-4xl tracking-tight">{amounts[currency]}</p>
      <div className="flex gap-2 text-xs font-semibold">
        <span className="rounded-full bg-ink px-3 py-1 text-paper">Visa</span>
        <span className="rounded-full bg-[#eb001b] px-3 py-1 text-white">Mastercard</span>
      </div>
      <label className={labelClass}>
        {t("cardholder")}
        <input value={cardholder} onChange={(event) => setCardholder(event.target.value)} autoComplete="cc-name" required className={fieldClass} />
      </label>
      <label className={labelClass}>
        {t("cardNumber")}
        <input value={number} onChange={(event) => setNumber(event.target.value)} inputMode="numeric" autoComplete="cc-number" required className={fieldClass} placeholder="4242 4242 4242 4242" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className={labelClass}>
          {t("expiry")}
          <input value={expiry} onChange={(event) => setExpiry(event.target.value)} autoComplete="cc-exp" required placeholder="12/28" className={fieldClass} />
        </label>
        <label className={labelClass}>
          {t("cvc")}
          <input value={cvc} onChange={(event) => setCvc(event.target.value)} inputMode="numeric" autoComplete="cc-csc" required className={fieldClass} />
        </label>
      </div>
      <p className="text-xs leading-5 text-muted">{t("cardHint")}</p>
      <button className={primaryButton} disabled={pending}>
        {pending ? "…" : t("payButton")}
      </button>
    </form>
  );
}
