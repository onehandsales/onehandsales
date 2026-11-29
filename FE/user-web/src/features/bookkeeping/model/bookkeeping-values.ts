import type { CategoryDraft, LedgerData, LedgerPeriod } from "./bookkeeping-types";

export const ledgerCurrencies = ["USD", "EUR", "GBP"] as const;
// 이유 : 캡처에 보이는 팔레트 열의 근사 색상이며 추출된 Bonsai 디자인 토큰은 아니다.
export const categoryPalette = [
  ["#ad191b", "#c72525", "#f3322c", "#dc6468", "#fac1c8"], ["#7b104b", "#b41454", "#e91157", "#e95486", "#f1b3c7"],
  ["#411475", "#711c92", "#8d249e", "#a95bba", "#d8b1dc"], ["#29177e", "#472a96", "#5d35a6", "#8768be", "#c2bcdf"],
  ["#181f68", "#2c368c", "#3948a8", "#6f7abb", "#c0bee0"], ["#113c8c", "#1768c6", "#218cf0", "#57a6ea", "#afd5f3"],
  ["#07518c", "#087bc1", "#0b9ee9", "#40b2e6", "#b1e2f4"], ["#00585a", "#07899c", "#03adc3", "#3cbed2", "#b2e4e8"],
  ["#08493b", "#086b61", "#008d80", "#4ba99f", "#b2d8d4"], ["#174b38", "#2b8135", "#40a341", "#77bd78", "#c8e6c9"],
  ["#315c20", "#58952f", "#83b93c", "#a8cf70", "#dceabd"], ["#797318", "#a5aa20", "#c6d72a", "#d8e36e", "#edf0b5"],
];
// 기능 : 공란·공백 이름과 선택되지 않은 색을 저장값과 구분한다.
export function categoryValues(input: CategoryDraft) {
  const name = input.name.trim();
  if (!name || name.length > 200) throw new Error("Enter a category name of 1–200 characters.");
  if (!categoryPalette.flat().includes(input.color)) throw new Error("Choose a category color.");
  return { name, color: input.color };
}
// 기능 : 존재하지 않는 날짜를 자동 보정하지 않고 연월일 그대로 검증한다.
export function ledgerDay(value: string) { return /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= "1900-01-01" && value <= "2100-12-31" && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value; }
// 기능 : 날짜 양끝 포함·통화별 조회를 검증한다.
export function ledgerPeriod(period: LedgerPeriod) { if (!ledgerDay(period.from) || !ledgerDay(period.to) || period.from > period.to || !ledgerCurrencies.includes(period.currency)) throw new Error("Choose a valid date range and currency."); return period; }
// 기능 : 비용일·수입 거래일 기준으로 같은 원본의 목록과 합계를 산출한다.
export function ledgerView(data: LedgerData, period: LedgerPeriod) {
  ledgerPeriod(period);
  // 기능 : 환산 없이 같은 통화와 양끝 포함 날짜만 선택한다.
  function matches(row: { day: string; currency: string }) { return row.currency === period.currency && row.day >= period.from && row.day <= period.to; }
  const expenses = data.expenses.filter(row => matches(row) && (data.includePersonal || !row.personal));
  const incomes = data.incomes.filter(matches);
  const expenseMinor = expenses.reduce((sum, row) => sum + row.amountMinor, 0);
  const manualMinor = incomes.filter(row => row.source === "manual").reduce((sum, row) => sum + row.amountMinor, 0);
  const paidMinor = incomes.filter(row => row.source === "invoice").reduce((sum, row) => sum + row.amountMinor, 0);
  return { expenses, incomes, expenseMinor, manualMinor, paidMinor, profitMinor: manualMinor + paidMinor - expenseMinor };
}
// 기능 : 원시 minor 금액을 변경하지 않고 통화별 두 자리 표시를 만든다.
export function ledgerMoney(minor: number, currency: string) { return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(minor / 100); }
// 기능 : 거래일에 로컬 시간대 변환을 적용하지 않는다.
export function ledgerDate(day: string) { return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`)); }
