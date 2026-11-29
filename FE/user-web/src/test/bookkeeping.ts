import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createClientStore } from "@/features/clients";
import { createTeamStore } from "@/features/team";
import { createProjectStore } from "@/features/projects";
import { createInvoiceStore } from "@/features/invoices";
import { createBookkeepingStore } from "@/features/bookkeeping";
// 기능 : 실제 기존 도메인과 같은 공급자로 장부 읽기 연결을 준비한다.
export function setupLedger() {
  const runtime = createPreviewRuntime(); const clients = createClientStore(runtime); const team = createTeamStore(runtime); const projects = createProjectStore(runtime, clients, team);
  const invoices = createInvoiceStore(runtime, projects, clients, { now: () => Date.parse("2024-02-06T23:59:59Z") }); const store = createBookkeepingStore(runtime, invoices, projects, clients);
  [clients, team, projects, invoices, store].forEach(value => value.connect()); runtime.setSession("preview-a");
  return { runtime, clients, team, projects, invoices, store, scope: ledgerScope(runtime) };
}
// 기능 : 변경된 실행 문맥의 실제 ID를 읽는다.
export function ledgerScope(runtime: ReturnType<typeof createPreviewRuntime>) { const state = runtime.getSnapshot(); return { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }; }
// 기능 : 요청마다 독립적인 취소 신호를 제공한다.
export function signal() { return new AbortController().signal; }
