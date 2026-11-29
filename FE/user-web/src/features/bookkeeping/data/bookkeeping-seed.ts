import type { LedgerCategory, LedgerData } from "../model/bookkeeping-types";

// 기능 : 원본에서 보인 분류와 거래를 독립 가상 ID로 만들며 다른 캡처 합계를 맞추는 거래는 추가하지 않는다.
export function bookkeepingSeed(workspaceId: string): LedgerData {
  const groups: [string, string, string[]][] = [
    ["ADS & MARKETING", "#df874b", ["Advertising"]], ["COGS", "#e9b44c", ["Cost of Labor", "Materials & Supplies", "Misc COGS"]],
    ["COMMISSIONS & FEES", "#5d8ca7", ["Misc Fees", "Payment Processing Fees"]], ["MEALS & ENTERTAINMENT", "#de6b71", ["Business Meals", "Client Entertainment"]],
    ["OFFICE EXPENSES", "#6e8bae", ["Electronics & Furniture", "Home Office", "Other Office Expenses"]],
    ["OTHER EXPENSES", "#7fc88a", ["Business Insurance", "Depletion", "Depreciation", "Other Expenses", "Subscriptions & Memberships", "Taxes & Licenses", "Utilities", "Work Devices & Software"]],
    ["PERSONAL", "#838a86", ["Personal"]],
  ];
  const categories: LedgerCategory[] = groups.flatMap(([group, color, names]) => names.map(name => ({ id: `${workspaceId}:ledger-category:${name.toLowerCase().replace(/[^a-z]+/g, "-")}`, workspaceId, name, color, group, locked: true })));
  // 기능 : 표본 비용의 분류를 이름 변환 대신 생성된 분류 ID에 연결한다.
  function category(name: string) { return categories.find(row => row.name === name)!.id; }
  return { categories, includePersonal: true, expenses: [
    { id: `${workspaceId}:ledger-expense:lunch`, workspaceId, revision: 0, name: "Lunch", amountMinor: 1000, currency: "USD", day: "2024-02-01", categoryId: category("Personal"), personal: true, billable: false, reimbursed: false, clientId: null, projectId: null, recurring: null, hasReceipt: false, note: "" },
    { id: `${workspaceId}:ledger-expense:prints`, workspaceId, revision: 0, name: "Prints", amountMinor: 3000, currency: "USD", day: "2024-02-05", categoryId: category("Personal"), personal: true, billable: false, reimbursed: false, clientId: null, projectId: null, recurring: null, hasReceipt: false, note: "" },
    { id: `${workspaceId}:ledger-expense:travel`, workspaceId, revision: 0, name: "Travel expenses", amountMinor: 12500, currency: "USD", day: "2024-02-05", categoryId: category("Advertising"), personal: false, billable: false, reimbursed: false, clientId: null, projectId: null, recurring: { interval: 30, unit: "days" }, hasReceipt: true, note: "" },
  ], incomes: [{ id: `${workspaceId}:ledger-income:upwork`, workspaceId, name: "Payout from Upwork", amountMinor: 10000, currency: "USD", day: "2024-02-01", tax: "pre", source: "manual", invoiceId: null, receiptId: null, clientId: null, projectId: null }] };
}
