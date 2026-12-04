import { ledgerCurrencies, ledgerDay } from "./bookkeeping-values";
import type { LedgerCurrency, LedgerIncome } from "./bookkeeping-types";
export type IncomeDraft = { name: string; amount: string; currency: LedgerCurrency; day: string; tax: Exclude<LedgerIncome["tax"], null> };
// 기능 : 기존 검증 정책을 유지하며 첫 오류 입력의 설명·초점 대상을 전달한다.
export class IncomeValidationError extends Error {
  readonly field: keyof IncomeDraft;
  // 기능 : 오류 문구와 입력 키를 함께 보존한다.
  constructor(field: keyof IncomeDraft, message: string) { super(message); this.field = field; }
}
// 기능 : placeholder 금액은 비워 두고 날짜만 주입된 UTC 시계에서 초기화한다.
export function initialIncome(now: number): IncomeDraft { return { name: "", amount: "", currency: "USD", day: new Date(now).toISOString().slice(0, 10), tax: "pre" }; }
// 기능 : 수입 금액을 정수 minor로 검증하고 세전·세후 표시는 계산 없이 보존한다.
export function incomeValues(input: IncomeDraft) {
  const name = input.name.trim(); if (!name || name.length > 200) throw new IncomeValidationError("name", "Enter an income name of 1–200 characters.");
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(input.amount.trim())) throw new IncomeValidationError("amount", "Enter a positive amount with at most two decimal places.");
  const [whole, fraction = ""] = input.amount.trim().split("."); const amountMinor = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (amountMinor <= 0) throw new IncomeValidationError("amount", "Income amount must be greater than zero in this preview.");
  if (!ledgerCurrencies.includes(input.currency)) throw new IncomeValidationError("currency", "Choose a supported currency and tax label.");
  if (!["pre", "after"].includes(input.tax)) throw new IncomeValidationError("tax", "Choose a supported currency and tax label.");
  if (!ledgerDay(input.day)) throw new IncomeValidationError("day", "Enter a valid date from 1900-01-01 to 2100-12-31.");
  return { name, amountMinor, currency: input.currency, day: input.day, tax: input.tax };
}
