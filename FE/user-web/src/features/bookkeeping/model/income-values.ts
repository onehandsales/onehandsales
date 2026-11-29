import { ledgerCurrencies, ledgerDay } from "./bookkeeping-values";
import type { LedgerCurrency, LedgerIncome } from "./bookkeeping-types";
export type IncomeDraft = { name: string; amount: string; currency: LedgerCurrency; day: string; tax: Exclude<LedgerIncome["tax"], null> };
// 기능 : placeholder 금액은 비워 두고 날짜만 주입된 UTC 시계에서 초기화한다.
export function initialIncome(now: number): IncomeDraft { return { name: "", amount: "", currency: "USD", day: new Date(now).toISOString().slice(0, 10), tax: "pre" }; }
// 기능 : 수입 금액을 정수 minor로 검증하고 세전·세후 표시는 계산 없이 보존한다.
export function incomeValues(input: IncomeDraft) {
  const name = input.name.trim(); if (!name || name.length > 200) throw new Error("Enter an income name of 1–200 characters.");
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(input.amount.trim())) throw new Error("Enter a positive amount with at most two decimal places.");
  const [whole, fraction = ""] = input.amount.trim().split("."); const amountMinor = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (amountMinor <= 0) throw new Error("Income amount must be greater than zero in this preview.");
  if (!ledgerCurrencies.includes(input.currency) || !["pre", "after"].includes(input.tax)) throw new Error("Choose a supported currency and tax label.");
  if (!ledgerDay(input.day)) throw new Error("Enter a valid date from 1900-01-01 to 2100-12-31.");
  return { name, amountMinor, currency: input.currency, day: input.day, tax: input.tax };
}
