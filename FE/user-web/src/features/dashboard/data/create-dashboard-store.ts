import { PreviewError } from "@/features/preview";
import type { PreviewRuntime, PreviewScope } from "@/features/preview";
import type { ProjectStore } from "@/features/projects";
import type { TaskStore } from "@/features/tasks";
import type { InvoiceStore } from "@/features/invoices";
import type { ProposalStore } from "@/features/proposals";
import type { ContractStore } from "@/features/contracts";
import type { FormStore } from "@/features/forms";
import type { TimeStore } from "@/features/time-tracking";

type DashboardReadError = { source: string; message: string; kind?: PreviewError["kind"] };
export type DashboardSources = { projects: ProjectStore; tasks: TaskStore; invoices: InvoiceStore; proposals: ProposalStore; contracts: ContractStore; forms: FormStore; time: TimeStore };
// 기능 : 공개 도메인 조회만 조합하고 영역별 실패·현재 접근 문맥·늦은 결과를 분리한다.
export function createDashboardStore(runtime: PreviewRuntime, sources: DashboardSources, now: () => number = Date.now) {
  let version = 0; const listeners = new Set<() => void>();
  // 기능 : 업무 원본 변경을 읽기 소비자에게 알리며 활동이나 거래를 생성하지 않는다.
  function publish() { version++; listeners.forEach(listener => listener()); }
  // 기능 : 현재 사용자·작업공간·권한 세대에 속한 읽기만 허용한다.
  function assertScope(scope: PreviewScope) { const state = runtime.getSnapshot(); if (state.session?.id !== scope.actorId || state.workspaceId !== scope.workspaceId || state.revision !== scope.revision) throw new DOMException("Dashboard scope changed", "AbortError"); }
  // 기능 : 단일 영역 실패를 다른 영역의 빈 데이터나 성공으로 바꾸지 않는다.
  async function read(scope: PreviewScope, signal: AbortSignal) {
    assertScope(scope); signal.throwIfAborted(); const expected = version;
    const results = await Promise.allSettled([sources.projects.read(scope, signal), sources.tasks.read(scope, signal), sources.invoices.read(scope, signal), sources.proposals.read(scope, signal), sources.contracts.read(scope, signal), sources.forms.read(scope, signal), sources.time.read(scope, signal)] as const);
    signal.throwIfAborted(); assertScope(scope); if (version !== expected) throw new DOMException("Dashboard data changed", "AbortError");
    const names = ["Projects", "Tasks", "Invoices", "Proposals", "Contracts", "Forms", "Time"];
    const errors: DashboardReadError[] = results.flatMap((result, index) => result.status === "rejected" ? [{ source: names[index]!, kind: result.reason instanceof PreviewError ? result.reason.kind : undefined, message: result.reason instanceof Error ? result.reason.message : "Unable to load this section." }] : []);
    return { projects: value(results[0]), tasks: value(results[1]), invoices: value(results[2]), proposals: value(results[3]), contracts: value(results[4]), forms: value(results[5]), time: value(results[6]), errors };
  }
  // 기능 : 실패 영역은 null로 남겨 성공한 빈 목록과 구분한다.
  function value<T>(result: PromiseSettledResult<T>): T | null { return result.status === "fulfilled" ? result.value : null; }
  // 기능 : 앱 수명 동안만 도메인·권한 변경을 구독한다.
  function connect() { const stops = [runtime.subscribe(publish), ...Object.values(sources).map(source => source.subscribe(publish))]; return () => stops.forEach(stop => stop()); }
  // 기능 : 안정된 버전 번호를 외부 저장소 구독에 제공한다.
  function getSnapshot() { return version; }
  // 기능 : 대시보드 읽기 구독을 등록하고 해제한다.
  function subscribe(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); }
  // 기능 : 정상 저장 버전과 구분하여 공개된 도메인 접근 문맥만 방문 수명에 전달한다.
  function getContextKey() { return JSON.stringify(Object.values(sources).map(sourceContext)); }
  // 기능 : 도메인이 공개한 접근 세대·시나리오·표본만 읽기 문맥으로 분리한다.
  function sourceContext(source: DashboardSources[keyof DashboardSources]) { const state = source.getSnapshot(); return [state.scenario, "contextRevision" in state ? state.contextRevision : null, "sample" in state ? state.sample : null]; }
  return { read, now, connect, subscribe, getSnapshot, getContextKey };
}
export type DashboardStore = ReturnType<typeof createDashboardStore>;
export type DashboardData = Awaited<ReturnType<DashboardStore["read"]>>;
