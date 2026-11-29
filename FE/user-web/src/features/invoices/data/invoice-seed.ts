import type { InvoiceData, InvoiceState } from "../model/invoice-types";
// 기능 : 서로 다른 캡처 시점의 청구서 표본을 독립 ID로 제공하고 기존 업무 ID만 참조한다.
export function invoiceSeed(workspaceId: string, sample: InvoiceState["sample"]): InvoiceData {
  const entries = sample === "initial" ? [{ number: "1001", issued: "2024-02-07", due: "2024-03-08", totalMinor: 0, project: 2, recurring: true }] : [
    { number: "1003", issued: "2024-03-08", due: "2024-03-23", totalMinor: 2100, project: 2, recurring: false },
    { number: "1002", issued: "2024-02-08", due: "2024-03-09", totalMinor: 551775, project: 3, recurring: false },
    { number: "1001", issued: "2024-02-07", due: "2024-03-08", totalMinor: 7004, project: 2, recurring: true },
  ];
  return {
    documents: [], projectIds: [],
    invoices: entries.map(row => ({ id: `${workspaceId}:invoice-${sample}-${row.number}`, workspaceId, clientId: `${workspaceId}:client-doe`, projectId: `${workspaceId}:team-project-${row.project}`, number: row.number, issued: row.issued, due: row.due, totalMinor: row.totalMinor, paidMinor: 0, recurring: row.recurring, currency: "USD", clientName: "Doe Company", projectName: row.project === 2 ? "Design Project with Doe Studio" : "Rebranding Project" })),
    defaults: { id: `${workspaceId}:invoice-defaults`, workspaceId, revision: 0, values: { clientPaysFees: false, lateFee: "0.0", taxRate: "0.0", dueDays: "", taxId: "", note: "" } },
    presentation: { id: `${workspaceId}:invoice-presentation`, workspaceId, revision: 0, values: { layout: "Studio", paymentLayout: "Side-By-Side", timesheet: true, lockAttachments: false, partialPayments: false, tipping: false, projectName: true, hideUnits: false, preciseRate: false, otherPayment: false } },
  };
}
