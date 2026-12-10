import { translate } from "@/lib/i18n/translate";
import { formatInstant } from "@/lib/i18n/formatters";
import type { Locale } from "@/lib/i18n/locale";
import { dashboardStatus } from "./dashboard-display";
import type { DashboardData } from "../data/create-dashboard-store";
import { ledgerView, type LedgerData, type LedgerPeriod } from "@/features/bookkeeping";
import type { InvoiceData } from "@/features/invoices";

// 기능 : 주입된 시각을 UTC 날짜 전용 값으로 변환한다.
export function dashboardDay(now: number) { return new Date(now).toISOString().slice(0, 10); }
// 기능 : 시간대 없는 기존 표시용 시각은 UTC 목 표본으로 읽어 실행 컴퓨터별 날짜 이동을 막는다.
export function dashboardTimestamp(value: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return Date.parse(`${value}T00:00:00Z`);
  return Date.parse(/(?:Z|[+-]\d{2}:\d{2}|UTC|GMT)$/iu.test(value) ? value : `${value} UTC`);
}
// 기능 : 날짜 경계를 UTC로 이동하고 로컬 시간대·DST의 하루 오차를 방지한다.
export function shiftDay(day: string, days: number) { return dashboardDay(Date.parse(day + "T00:00:00Z") + days * 86400000); }
// 기능 : 월말 이월 없이 현재 UTC 월을 포함한 최근 6개월 범위를 만든다.
export function dashboardSixMonths(now: number) { const date = new Date(now); return { from: dashboardDay(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - 5, 1)), to: dashboardDay(now) }; }
// 기능 : 캡처 업무일과 구분한 현재 UTC 날짜·시간대 인사말을 표시한다.
export function dashboardGreeting(now: number, locale: Locale = "en") { const hour = new Date(now).getUTCHours(); return { date: formatInstant(locale, now, "UTC", { weekday: "long", month: "long", day: "numeric" }), greeting: translate(locale, { key: hour < 12 ? "dash.morning" : hour < 18 ? "dash.afternoon" : "dash.evening" }) }; }
// 기능 : 정수 minor·실제 receipt와 기간 내 발행한 Sent 잔액만 구분해서 집계한다.
export function dashboardFinance(invoices: InvoiceData, ledger: LedgerData, period: LedgerPeriod, now: number) {
  const totals = ledgerView(ledger, period), today = dashboardDay(now);
  const documents = invoices.documents.filter(row => row.currency === period.currency && row.issued >= period.from && row.issued <= period.to && row.status === "Sent");
  const unpaid = documents.map(row => ({ id: row.id, minor: Math.max(0, row.totalMinor - row.paidMinor), overdue: row.due < today }));
  return { outstanding: unpaid.filter(row => !row.overdue).reduce((sum, row) => sum + row.minor, 0), overdue: unpaid.filter(row => row.overdue).reduce((sum, row) => sum + row.minor, 0), paid: totals.paidMinor, other: totals.manualMinor, invoiceIds: documents.map(row => row.id), incomeIds: totals.incomes.map(row => row.id) };
}
export type TimelineItem = { id: string; projectId: string; title: string; kind: string; status: string; day: string; dateLabel: string; path: string; total?: { minor: number; currency: string } };
// 기능 : 문서 상태와 날짜 의미를 별도 보존하고 같은 프로젝트·날짜의 여러 ID를 유지한다.
export function dashboardTimeline(data: DashboardData, locale: Locale = "en"): TimelineItem[] {
  return [
    ...(data.invoices?.invoices ?? []).map(row => ({ id: `invoice:${row.id}`, projectId: row.projectId, title: translate(locale, { key: "dash.invoiceTitle", values: { number: row.number } }), kind: "Invoice", total: { minor: row.totalMinor, currency: row.currency }, status: row.status ?? "Invoice", day: row.issued, dateLabel: "Issued", path: `/app/invoices/${encodeURIComponent(row.id)}` })),
    ...(data.contracts?.contracts ?? []).map(row => ({ id: `contract:${row.id}`, projectId: row.basics.projectId, title: row.title, kind: "Contract", status: row.status, day: dashboardDay(row.createdAt), dateLabel: "Drafted", path: `/app/contracts/${encodeURIComponent(row.id)}` })),
    ...(data.proposals?.proposals ?? []).filter(row => row.archivedAt === null).map(row => ({ id: `proposal:${row.id}`, projectId: row.projectId, title: row.title, kind: "Proposal", status: row.status, day: dashboardDay(row.createdAt), dateLabel: "Drafted", path: `/app/proposals/${encodeURIComponent(row.id)}` })),
  ].filter(row => data.projects?.some(project => project.id === row.projectId));
}
export type DashboardActivity = { workspaceId: string; targetKind: "Project" | "Task" | "Contract" | "Proposal" | "Form" | "FormResponse" | "Invoice"; targetId: string; id: string; at: number; actorId: string | null; actor: string; title: string; action: string; path: string | null; email?: { to: string; subject: string; message: string } };
// 기능 : 저장된 사건 ID·시각만 활동으로 투영하고 같은 문구의 다른 사건은 합치지 않는다.
export function dashboardActivities(data: DashboardData, projectId?: string, locale: Locale = "en"): DashboardActivity[] {
  const rows: DashboardActivity[] = [];
  for (const project of data.projects ?? []) {
    rows.push({ workspaceId: project.workspaceId, targetKind: "Project", targetId: project.id, id: `project:${project.id}:created`, at: dashboardTimestamp(project.created.at), actorId: null, actor: project.created.actor, title: project.created.name, action: translate(locale, { key: "dash.action.project" }), path: `/app/projects/${encodeURIComponent(project.id)}` });
    for (const event of project.recordedOverview?.activities ?? []) rows.push({ workspaceId: project.workspaceId, targetKind: "Project", targetId: project.id, id: `project:${project.id}:recorded:${event.id}`, at: dashboardTimestamp(event.at), actorId: null, actor: event.actor, title: event.title, action: translate(locale, { key: `dash.action.${event.action}` }), path: `/app/projects/${encodeURIComponent(project.id)}` });
  }
  for (const task of data.tasks ?? []) for (const event of task.activities) rows.push({ workspaceId: task.workspaceId, targetKind: "Task", targetId: task.id, id: `task:${task.id}:${event.id}`, at: dashboardTimestamp(event.at), actorId: event.actorId, actor: event.actorName, title: event.taskTitle, action: event.kind === "status" ? translate(locale, { key: "dash.action.status", values: { status: dashboardStatus(locale, event.statusName, event.statusName !== event.status) } }) : event.kind === "comment" ? translate(locale, { key: "dash.action.comment" }) : translate(locale, { key: "dash.action.assignee" }), path: task.archived ? null : `/app/tasks?task=${encodeURIComponent(task.id)}` });
  for (const row of data.contracts?.contracts ?? []) {
    const path = `/app/contracts/${encodeURIComponent(row.id)}`;
    rows.push({ workspaceId: row.workspaceId, targetKind: "Contract", targetId: row.id, id: `contract:${row.id}:created`, at: row.createdAt, actorId: row.authorId, actor: row.authorName, title: row.title, action: translate(locale, { key: "dash.action.contract" }), path });
    if (row.signature) rows.push({ workspaceId: row.workspaceId, targetKind: "Contract", targetId: row.id, id: `contract:${row.id}:${row.signature.id}`, at: row.signature.signedAt, actorId: row.signature.actorId, actor: row.signature.name, title: row.title, action: translate(locale, { key: "dash.action.signed" }), path });
  }
  for (const row of data.proposals?.proposals ?? []) {
    const path = row.archivedAt === null ? `/app/proposals/${encodeURIComponent(row.id)}` : null;
    rows.push({ workspaceId: row.workspaceId, targetKind: "Proposal", targetId: row.id, id: `proposal:${row.id}:created`, at: row.createdAt, actorId: null, actor: row.sender.name, title: row.title, action: translate(locale, { key: "dash.action.proposal" }), path });
    for (const sent of row.deliveries) rows.push({ workspaceId: row.workspaceId, targetKind: "Proposal", targetId: row.id, id: `proposal:${row.id}:${sent.id}`, at: sent.sentAt, actorId: null, actor: row.sender.name, title: row.title, action: translate(locale, { key: "dash.action.sentProposal" }), path, email: { to: sent.to, subject: sent.subject, message: sent.body } });
    if (row.acceptance) rows.push({ workspaceId: row.workspaceId, targetKind: "Proposal", targetId: row.id, id: `proposal:${row.id}:accepted`, at: row.acceptance.acceptedAt, actorId: row.acceptance.actorId, actor: translate(locale, { key: "dash.member" }), title: row.title, action: translate(locale, { key: "dash.action.accepted" }), path });
    if (row.archivedAt !== null) rows.push({ workspaceId: row.workspaceId, targetKind: "Proposal", targetId: row.id, id: `proposal:${row.id}:archived`, at: row.archivedAt, actorId: null, actor: translate(locale, { key: "dash.member" }), title: row.title, action: translate(locale, { key: "dash.action.archivedProposal" }), path: null });
  }
  for (const row of data.forms?.forms ?? []) rows.push({ workspaceId: row.workspaceId, targetKind: "Form", targetId: row.id, id: `form:${row.id}:created`, at: row.createdAt, actorId: null, actor: translate(locale, { key: "dash.member" }), title: row.content.title, action: translate(locale, { key: "dash.action.form" }), path: `/app/forms/${encodeURIComponent(row.id)}` });
  for (const row of data.forms?.responses ?? []) rows.push({ workspaceId: row.workspaceId, targetKind: "FormResponse", targetId: row.id, id: `response:${row.id}`, at: row.createdAt, actorId: null, actor: row.displayName || row.email, title: row.snapshot.content.title, action: translate(locale, { key: "dash.action.response" }), path: `/app/forms/${encodeURIComponent(row.formId)}?formView=responses&responseId=${encodeURIComponent(row.id)}` });
  for (const row of data.forms?.shares ?? []) rows.push({ workspaceId: row.workspaceId, targetKind: "Form", targetId: row.formId, id: `share:${row.id}`, at: row.createdAt, actorId: null, actor: translate(locale, { key: "dash.member" }), title: data.forms?.forms.find(form => form.id === row.formId)?.content.title ?? translate(locale, { key: "nav.forms" }), action: translate(locale, { key: "dash.action.shared" }), path: `/app/forms/${encodeURIComponent(row.formId)}`, email: { to: row.email, subject: translate(locale, { key: "dash.formInvitation" }), message: row.message } });
  for (const row of data.invoices?.documents ?? []) for (const delivery of row.deliveries) {
    const base = { workspaceId: row.workspaceId, targetKind: "Invoice" as const, targetId: row.id, actorId: delivery.actorId, actor: translate(locale, { key: "dash.member" }), title: translate(locale, { key: "dash.invoiceTitle", values: { number: row.number } }), path: `/app/invoices/${encodeURIComponent(row.id)}` };
    rows.push({ ...base, id: `invoice:${row.id}:${delivery.id}`, at: delivery.createdAt, action: delivery.mode === "send" ? translate(locale, { key: "dash.action.sentInvoice" }) : translate(locale, { key: "dash.action.scheduled" }), email: { to: delivery.recipients.map(recipient => recipient.email).join(", "), subject: delivery.subject, message: delivery.message } });
    if (delivery.cancelledAt !== null) rows.push({ ...base, id: `invoice:${row.id}:${delivery.id}:cancelled`, at: delivery.cancelledAt, actorId: null, action: translate(locale, { key: "dash.action.cancelled" }) });
  }
  return rows.filter(row => Number.isFinite(row.at) && (projectId === undefined || activityBelongsToProject(row, data, projectId))).sort((a, b) => b.at - a.at || a.id.localeCompare(b.id));
}

// 기능 : 문서·응답·공유 사건의 명시적 프로젝트 관계만 사용하고 같은 폼의 다른 프로젝트 발송을 섞지 않는다.
function activityBelongsToProject(row: DashboardActivity, data: DashboardData, projectId: string) {
  switch (row.targetKind) {
    case "Project": return row.targetId === projectId;
    case "Task": return !!data.tasks?.some(task => task.id === row.targetId && task.projectId === projectId);
    case "Contract": return !!data.contracts?.contracts.some(contract => contract.id === row.targetId && contract.basics.projectId === projectId);
    case "Proposal": return !!data.proposals?.proposals.some(proposal => proposal.id === row.targetId && proposal.projectId === projectId);
    case "Invoice": return !!data.invoices?.documents.some(invoice => invoice.id === row.targetId && invoice.projectId === projectId);
    case "FormResponse": return !!data.forms?.responses.some(response => response.id === row.targetId && response.projectId === projectId);
    case "Form": return !!data.forms?.shares.some(share => `share:${share.id}` === row.id && share.projectId === projectId);
  }
}
