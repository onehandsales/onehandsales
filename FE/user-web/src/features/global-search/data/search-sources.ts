import type { ClientStore } from "@/features/clients";
import type { ProjectStore } from "@/features/projects";
import type { TaskStore } from "@/features/tasks";
import type { ProposalStore } from "@/features/proposals";
import type { ContractStore } from "@/features/contracts";
import type { InvoiceStore } from "@/features/invoices";
import type { SearchItem, SearchSource, SearchDisplay } from "../model/search-types";

// 기능 : 여섯 원본의 조회·시나리오 수명을 검색에 제공하고 업무 저장값은 변경하지 않는다.
export function searchSources(stores: { clients: ClientStore; projects: ProjectStore; tasks: TaskStore; proposals: ProposalStore; contracts: ContractStore; invoices: InvoiceStore }): SearchSource[] {
  // 기능 : 실제 내부 ID의 상세 경로와 화면 표시를 구성한다.
  function item(kind: SearchItem["kind"], id: string, title: string, relation: string, detail: string, terms = "", display?: SearchDisplay): SearchItem {
    const paths = { Client: "clients", Project: "projects", Task: "tasks", Invoice: "invoices", Contract: "contracts", Proposal: "proposals" };
    return { kind, id, title, relation, detail, terms, display, path: kind === "Task" ? `/app/tasks?task=${encodeURIComponent(id)}` : `/app/${paths[kind]}/${encodeURIComponent(id)}` };
  }
  // 기능 : 날짜 전용 값은 UTC 표시로 변환하되 원본 날짜와 상태를 변경하지 않는다.
  function date(value: string) { const stamp = Date.parse(value); return Number.isFinite(stamp) ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(stamp) : value; }
  return [
    { getContextKey: () => stores.clients.getSnapshot().contextRevision, subscribe: stores.clients.subscribe, read: async (scope, signal) => { const data = await stores.clients.read(scope, signal); return data.clients.map(row => item("Client", row.id, `${data.contacts.find(c => c.id === row.defaultContactId)?.name ?? row.displayName} – ${row.displayName}`, row.companyName, "", row.displayName)); } },
    { getContextKey: () => stores.projects.getSnapshot().contextRevision, subscribe: stores.projects.subscribe, read: async (scope, signal) => (await stores.projects.read(scope, signal)).map(row => item("Project", row.id, row.name, row.clientName, row.startDate ? `Started ${date(row.startDate)}` : row.stage, "", { status: row.stage, date: row.startDate ? { kind: "started", value: row.startDate } : undefined })) },
    { getContextKey: () => stores.tasks.getSnapshot().scenario, subscribe: stores.tasks.subscribe, read: async (scope, signal) => (await stores.tasks.read(scope, signal)).filter(row => !row.archived).map(row => item("Task", row.id, row.title, row.projectName, `${row.status}${row.dueDate ? ` · Due ${date(row.dueDate)}` : ""}`, "", { status: stores.tasks.statuses(scope).items.find(item => item.id === row.status)?.name ?? row.status, customStatus: stores.tasks.statuses(scope).items.some(item => item.id === row.status && item.name !== row.status), date: row.dueDate ? { kind: "due", value: row.dueDate } : undefined })) },
    { getContextKey: () => stores.invoices.getSnapshot().scenario, subscribe: stores.invoices.subscribe, read: async (scope, signal) => (await stores.invoices.read(scope, signal)).invoices.map(row => item("Invoice", row.id, `${row.clientName} Invoice`, `${row.projectName} – ${row.clientName}`, `${new Intl.NumberFormat("en-US", { style: "currency", currency: row.currency }).format(row.totalMinor / 100)} · ${date(row.issued)} · ${row.status ?? "Invoice"}`, `${row.number} ${row.clientName} 청구서 ${row.clientName}の請求書`, { status: row.status ?? "Invoice", invoice: { clientName: row.clientName, amount: row.totalMinor / 100, currency: row.currency, issued: row.issued } })) },
    { getContextKey: () => stores.contracts.getSnapshot().scenario, subscribe: stores.contracts.subscribe, read: async (scope, signal) => { const data = await stores.contracts.read(scope, signal); return data.contracts.map(row => item("Contract", row.id, row.title, `${data.projects.find(p => p.id === row.basics.projectId)?.name ?? ""} – ${row.basics.clientName}`, row.status, "", { status: row.status })); } },
    { getContextKey: () => stores.proposals.getSnapshot().scenario, subscribe: stores.proposals.subscribe, read: async (scope, signal) => { const data = await stores.proposals.read(scope, signal); return data.proposals.filter(row => !row.archivedAt).map(row => item("Proposal", row.id, row.title, `${data.projects.find(p => p.id === row.projectId)?.name ?? ""} – ${data.clients.clients.find(c => c.id === row.clientId)?.displayName ?? ""}`, row.status, "", { status: row.status })); } },
  ];
}
