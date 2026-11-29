import type { PreviewScope } from "@/features/preview";
import type { ProjectStore } from "@/features/projects";
import type { InvoiceContent, InvoiceDocument, InvoiceItem, InvoiceTime, InvoiceTimeSelection } from "../model/invoice-types";
import { invoiceTimeQuantity, invoiceTimeRange } from "../model/invoice-time";
import { copyContent, newInvoiceItem } from "../model/invoice-content";
// 기능 : 원본 시간 조회와 문서 snapshot 준비를 분리하며 시간/타이머 저장소에는 쓰지 않는다.
export function invoiceTimeAdapter(projects: ProjectStore, document: (scope: PreviewScope, id: string) => InvoiceDocument, wait: (scope: PreviewScope, signal: AbortSignal, write?: boolean) => Promise<void>, failWrite: () => void, generation: () => number) {
  const attempts = new Map<string, InvoiceItem[]>(); const issued = new Map<string, InvoiceItem>();
  // 기능 : 시간 항목의 배열과 출처를 독립 복사한다.
  function clone(items: InvoiceItem[]) { return copyContent({ items, tax: "0", discount: "0", header: null, logo: null, hideLogo: false, attachments: [] }).items; }
  // 기능 : 문서와 동일 고객/프로젝트의 실제 미청구 기록만 ID별로 반환한다.
  async function timeOptions(scope: PreviewScope, id: string, signal: AbortSignal): Promise<InvoiceTime[]> {
    const expected = generation(); const row = document(scope, id); await wait(scope, signal); const projectsData = await projects.read(scope, signal); await wait(scope, signal);
    if (generation() !== expected) throw new DOMException("Time query replaced", "AbortError");
    const project = projectsData.find(value => value.id === row.projectId && value.clientId === row.clientId && value.workspaceId === scope.workspaceId); if (!project) throw new Error("Invoice project is unavailable in this workspace.");
    return project.timeEntries.filter(entry => entry.billable !== false && entry.billingStatus !== "billed" && !entry.rateMissing).map(entry => ({ id: entry.id, taskId: entry.taskId, taskName: entry.taskName, memberId: entry.memberId, day: entry.day, seconds: entry.seconds, rateMinor: entry.rateMinor, amountMinor: entry.amountMinor, note: entry.note ?? "", workspaceId: scope.workspaceId, projectId: project.id, clientId: project.clientId }));
  }
  // 기능 : 준비된 또는 저장된 출처 snapshot만 재사용하고 조작된 시간 연결을 거부한다.
  function validateSnapshots(content: InvoiceContent, row: InvoiceDocument) {
    for (const item of content.items.filter(value => value.time)) {
      const source = issued.get(`${row.id}:${item.id}`) ?? row.content.items.find(value => value.id === item.id);
      if (!source?.time || JSON.stringify(source.time) !== JSON.stringify(item.time) || item.time!.some(entry => entry.projectId !== row.projectId || entry.clientId !== row.clientId || entry.workspaceId !== row.workspaceId)) throw new Error("Time snapshot is unavailable or was modified. Select time again.");
    }
  }
  // 기능 : 선택 의도의 첫 snapshot을 고정하고 실패·중복에도 동일 항목 ID를 초안으로 반환한다.
  async function prepareTime(scope: PreviewScope, id: string, selection: InvoiceTimeSelection, intent: string, signal: AbortSignal) {
    const expected = generation(); selection = { ...selection, ids: [...selection.ids], previous: clone(selection.previous) }; invoiceTimeRange(selection.from, selection.to); const row = document(scope, id); const previous = clone(selection.previous); validateSnapshots({ ...row.content, items: previous }, row);
    const key = `${scope.workspaceId}:${scope.actorId}:${id}:${intent}`; const rows = await timeOptions(scope, id, signal); await wait(scope, signal, true);
    let items = attempts.get(key);
    if (!items) {
      const existing = previous.flatMap(item => item.time ?? []); const ids = [...new Set(selection.ids)];
      if (!ids.length) throw new Error("Select at least one available time record.");
      const selected = ids.map(timeId => existing.find(entry => entry.id === timeId) ?? rows.find(entry => entry.id === timeId));
      if (selected.some(entry => !entry || entry.day < selection.from || entry.day > selection.to)) throw new Error("Selected time is no longer available in this period. Review the selection.");
      const groups = new Map<number, InvoiceTime[]>(); for (const entry of selected as InvoiceTime[]) groups.set(entry.rateMinor, [...(groups.get(entry.rateMinor) ?? []), { ...entry }]);
      items = [...groups].map(([rate, entries]) => ({ ...newInvoiceItem(id), name: "Project Hours Worked", quantity: invoiceTimeQuantity(entries), price: (rate / 100).toFixed(2), unit: "hour", time: entries })); attempts.set(key, clone(items));
    }
    if (generation() !== expected) throw new DOMException("Time selection replaced", "AbortError");
    failWrite(); items.forEach(item => issued.set(`${id}:${item.id}`, clone([item])[0]!)); return clone(items);
  }
  // 기능 : Reset에서만 준비 의도·snapshot 영수증을 폐기한다.
  function reset() { attempts.clear(); issued.clear(); }
  return { timeOptions, prepareTime, validateSnapshots, reset };
}
