import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as dashboard from "@/features/dashboard";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";

const factory = dashboard.createDashboardStore;
let store: ReturnType<typeof factory>, dependencies: Parameters<typeof factory>, reads = 0;
let signals: AbortSignal[] = [];
// 기능 : 실제 공개 저장소를 관찰하여 조회·수동 생성과 UI 사건의 경계를 검사한다.
beforeEach(function observe() { reads = 0; signals = []; vi.spyOn(dashboard, "createDashboardStore").mockImplementation((...args) => { const instance = factory(...args), read = instance.read; vi.spyOn(instance, "read").mockImplementation((...input) => { store = instance; dependencies = args; reads++; signals.push(input[1]); return read(...input); }); return instance; }); });
const path = "/app?timeFrom=2024-02-06&timeTo=2024-02-07&external=keep#dashboard";
const app = setupPreviewApp(path, true);
// 기능 : 정리 전 보관된 React 제어로 실제 이력 변경과 연속 입력 경합을 검사한다.
function props(node: HTMLElement): Record<string, (event?: unknown) => void> { return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[Object.keys(node).find(key => key.startsWith("__reactProps$"))!]!; }
// 기능 : 같은 렌더에서 두 날짜를 입력해도 첫 입력이 사라지지 않아야 한다.
it("G72 snapshots consecutive period fields without losing the first input", async () => {
  const from = props(app.element('[aria-label="time from"]')).onChange!, to = props(app.element('[aria-label="time to"]')).onChange!, submit = props(app.element('[aria-label="time period"]')).onSubmit!;
  await act(async () => { from({ target: { value: "2024-02-01" } }); to({ target: { value: "2024-02-10" } }); submit({ preventDefault() {} }); });
  expect(router.state.location.search).toContain("timeFrom=2024-02-01"); expect(router.state.location.search).toContain("timeTo=2024-02-10"); expect(router.state.location.hash).toBe("#dashboard");
});
// 기능 : 조합 종료 직후 제출과 229를 같은 입력 의도로 처리하지 않는다.
it("G72 rejects composition-end and 229 implicit submissions", async () => {
  const form = app.element('[aria-label="time period"]');
  await app.input('[aria-label="time from"]', "2024-02-01"); const submit = props(form).onSubmit!;
  await act(async () => { form.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); form.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); submit({ preventDefault() {} }); });
  expect(router.state.location.search).toContain("timeFrom=2024-02-06");
  await app.settle(20);
  await act(async () => { form.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true })); submit({ preventDefault() {} }); });
  expect(router.state.location.search).toContain("timeFrom=2024-02-06");
});
// 기능 : 라우터가 이동한 직후 이전 제출이 새 URL을 덮지 않는다.
it("G72 rejects a period submit before React cleans up the previous history", async () => {
  await app.input('[aria-label="time from"]', "2024-02-01"); const submit = props(app.element('[aria-label="time period"]')).onSubmit!;
  await act(async () => { void router.navigate(path + "-new"); submit({ preventDefault() {} }); });
  expect(router.state.location.hash).toBe("#dashboard-new"); expect(router.state.location.search).toContain("timeFrom=2024-02-06");
});
// 기능 : 닫기 전의 콜백으로 복원된 홍보 카드를 다시 숨길 수 없다.
it("G72 rejects an earlier promotion close after restore", async () => {
  const close = props(app.element('[aria-label="Dismiss promotion"]')).onClick!;
  await app.click('[aria-label="Dismiss promotion"]'); await app.click('.dashboard-promo-restore');
  await act(async () => { app.element('.app-track').focus(); close(); });
  expect(document.querySelector('.dashboard-promo')).not.toBeNull(); expect(document.activeElement).toBe(app.element('.app-track'));
});
// 기능 : 이전 방문의 링크를 직접 실행해도 현재 상세로 이동하지 않는다.
it("G72 rejects old quick creation immediately after history", async () => {
  const node = app.element('.setup-shortcuts a'), click = props(node).onClick; const preventDefault = vi.fn();
  await act(async () => { void router.navigate(path + "-new"); click?.({ preventDefault }); });
  expect(preventDefault).toHaveBeenCalled(); expect(router.state.location.hash).toBe("#dashboard-new");
});

// 기능 : 복구된 부분 오류의 이전 Retry는 추가 읽기나 외부 초점 이동을 만들지 않는다.
it("G72 rejects recovered Retry and preserves focus", async () => {
  await act(async () => dependencies[1].forms.setScenario("read-error"));
  await app.waitFor(() => expect(document.querySelector('[aria-label="Dashboard activity"] [role="alert"] button')).not.toBeNull());
  const node = app.element('[aria-label="Dashboard activity"] [role="alert"] button'), retry = props(node).onClick!;
  await act(async () => { node.focus(); retry(); });
  await app.waitFor(() => expect(document.querySelector('[aria-label="Dashboard activity"] [role="alert"]')).toBeNull());
  expect(document.activeElement?.getAttribute("aria-label")).toContain("query status"); const count = reads;
  await act(async () => { app.element('.app-track').focus(); retry(); });
  expect(reads).toBe(count); expect(document.activeElement).toBe(app.element('.app-track'));
});
// 기능 : 실제 저장 목 메일의 재열기에서 이전 Close를 차단하고 저장 사건은 보존한다.
it("G72 separates stored email openings and rejects old Close", async () => {
  const state = dependencies[0].getSnapshot(), scope = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }, proposals = dependencies[1].proposals;
  await act(async () => {
    const row = await proposals.create(scope, { templateId: "proposal-template:creative-design", clientId: "studio-a:client-doe", clientName: "", clientEmail: "", projectId: "studio-a:team-project-2", projectName: "" }, "g72-mail", new AbortController().signal);
    await proposals.send(scope, row.id, row.revision, { to: row.recipient.email, subject: "G72 stored message", body: "Read only", expiration: { kind: "none" } }, "g72-send", new AbortController().signal);
  });
  await app.waitFor(() => expect(document.querySelector('.dashboard-activities button')).not.toBeNull());
  const before = await proposals.read(scope, new AbortController().signal);
  await app.click('.dashboard-activities button'); const close = props(app.element('[aria-label="Close dialog"]')).onClick!;
  await app.click('[aria-label="Close dialog"]'); await app.click('.dashboard-activities button');
  await act(async () => { app.element('.app-track').focus(); close(); });
  expect(document.querySelector('dialog')?.textContent).toContain("G72 stored message"); expect(document.activeElement).toBe(app.element('.app-track'));
  expect(await proposals.read(scope, new AbortController().signal)).toEqual(before);
});
// 기능 : 기간 오류는 첫 필드와 연결하며 외부 초점을 가진 정상 제출은 초점을 가져오지 않는다.
it("G72 connects period errors and preserves external focus on apply", async () => {
  const form = app.element('[aria-label="time period"]');
  await app.input('[aria-label="time from"]', ""); await app.click('[data-dashboard-period="time"]');
  const from = app.element('[aria-label="time from"]'); expect(document.activeElement).toBe(from); expect(from.getAttribute("aria-invalid")).toBe("true"); expect(document.getElementById(from.getAttribute("aria-describedby")!)?.textContent).toContain("valid dates");
  await app.input('[aria-label="time from"]', "2024-02-01"); const submit = props(form).onSubmit!;
  await act(async () => { app.element('.app-track').focus(); submit({ preventDefault() {} }); });
  await app.settle(); expect(router.state.location.search).toContain("timeFrom=2024-02-01"); expect(document.activeElement).toBe(app.element('.app-track'));
});
// 기능 : 정상 도메인 저장은 기간 초안을 보존하고 범위 변경은 이전 제출·차트 초점을 차단한다.
it("G72 keeps drafts on normal publish and rejects old chart after scope change", async () => {
  await app.input('[aria-label="time from"]', "2024-02-01");
  await app.waitFor(() => expect(document.querySelector('[data-dashboard-task-id] input')).not.toBeNull()); await app.click('[data-dashboard-task-id] input'); await app.settle();
  expect(app.element<HTMLInputElement>('[aria-label="time from"]').value).toBe("2024-02-01");
  await app.waitFor(() => expect(document.querySelector('.dashboard-time-bars button')).not.toBeNull());
  const target = app.element('.dashboard-time-bars button'), keyDown = props(target).onKeyDown!, focus = vi.spyOn(target, "focus");
  await act(async () => { dependencies[0].setWorkspace("studio-a-two"); keyDown({ key: "Home", preventDefault() {}, currentTarget: target }); });
  expect(focus).not.toHaveBeenCalled();
});

// 기능 : 같은 방문의 영역 재마운트는 자동 조회 반복을 만들지 않고 이동은 진행 신호를 즉시 취소한다.
it("G72 shares a settled read and aborts the old visit immediately", async () => {
  await app.waitFor(() => expect(document.querySelector('.dashboard-time-bars button')).not.toBeNull()); const count = reads;
  await app.settle(150); expect(reads).toBe(count);
  await act(async () => dependencies[1].time.setScenario("slow"));
  await app.waitFor(() => expect(signals.at(-1)?.aborted).toBe(false)); const signal = signals.at(-1)!;
  await act(async () => { void router.navigate(path + "-new"); expect(signal.aborted).toBe(true); });
  await app.waitFor(() => expect(document.querySelector('.dashboard-time-bars button')).not.toBeNull()); expect(router.state.location.hash).toBe("#dashboard-new");
});
// 기능 : 재무 기간의 이전 Apply와 장부 링크는 이동 직후 현재 이력을 덮지 않는다.
it("G72 guards finance apply and return controls across history", async () => {
  const submit = props(app.element('.ledger-period')).onSubmit!, link = props(app.element('.ledger-dashboard a')).onClick!, preventDefault = vi.fn();
  await act(async () => { void router.navigate(path + "-new"); submit({ preventDefault() {} }); link({ preventDefault }); });
  expect(preventDefault).toHaveBeenCalled(); expect(router.state.location.hash).toBe("#dashboard-new"); expect(router.state.location.search).not.toContain("ledgerFrom");
});

// 기능 : 현재 선택을 다시 누른 뒤에도 닫기·복원이 가능하고 이전 폼 제출은 취소 후 차단된다.
it("G72 keeps same promotion controls usable and invalidates cancelled period submissions", async () => {
  await app.click('[aria-label="Workflow promotion"]'); await app.click('[aria-label="Dismiss promotion"]'); expect(document.querySelector('.dashboard-promo-restore')).not.toBeNull();
  await app.input('[aria-label="time from"]', "2024-02-01"); const submit = props(app.element('[aria-label="time period"]')).onSubmit!, cancel = props(app.element('[aria-label="time period"] button[type="button"]')).onClick!;
  const key = router.state.location.key; await act(async () => { cancel(); submit({ preventDefault() {} }); });
  expect(router.state.location.key).toBe(key); expect(app.element<HTMLInputElement>('[aria-label="time from"]').value).toBe("2024-02-06");
});

// 기능 : 읽기 대체의 많은 사건을 연속 펼쳐도 누락하지 않으며 실제 업무 저장소에는 쓰지 않는다.
it("G72 accumulates Load more intent without writing synthetic source events", async () => {
  const read = vi.mocked(store.read).getMockImplementation()!;
  vi.mocked(store.read).mockImplementation(async (...args) => {
    const data = await read(...args), task = data.tasks?.[0];
    if (task) task.activities = Array.from({ length: 45 }, (_, index) => ({ id: `memory-event-${index}`, kind: "status", actorId: args[0].actorId, actorName: "Memory actor", at: "2024-02-06T12:00:00Z", taskTitle: "Same text", status: "Done", statusName: "Done" }));
    return data;
  });
  await act(async () => dependencies[1].time.setScenario("normal"));
  await app.waitFor(() => expect(document.querySelectorAll('[data-activity-id]')).toHaveLength(20));
  const more = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(node => node.textContent === "Load more activity")!, click = props(more).onClick!;
  await act(async () => { click(); click(); });
  expect(document.querySelectorAll('[data-activity-id]').length).toBeGreaterThanOrEqual(45);
  const state = dependencies[0].getSnapshot(), scope = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision };
  expect((await dependencies[1].tasks.read(scope, new AbortController().signal))[0]!.activities.some(row => row.id.startsWith("memory-event"))).toBe(false);
});

// 기능 : 기간 확정 직후 같은 URL의 새 이력이 덮이면 이전 확정 초점도 폐기한다.
it.each(["time", "finance"])("G72 final rejects pending %s focus after a second identical history", async kind => {
  const selector = kind === "time" ? '[data-dashboard-period="time"]' : '.ledger-period button';
  const form = kind === "time" ? '[aria-label="time period"]' : '.ledger-period';
  await app.input(kind === "time" ? '[aria-label="time from"]' : '[aria-label="Bookkeeping from"]', "2024-02-01");
  const submit = props(app.element(form)).onSubmit!;
  await act(async () => { app.element(selector).focus(); submit({ preventDefault() {} }); const next = router.state.location; void router.navigate({ pathname: next.pathname, search: next.search, hash: next.hash }, { state: next.state }); });
  expect(document.activeElement === app.element(selector)).toBe(false);
});

// 기능 : 오류 재조회가 차트를 교체해도 현재 Retry의 초점을 유지하고 외부 초점은 보존한다.
it.each([['time', false], ['time', true], ['projects', false], ['projects', true]] as const)("G72 extra review retains %s Retry focus, external=%s", async (domain, external) => {
  await act(async () => dependencies[1][domain].setScenario("read-error"));
  const region = domain === "time" ? '[aria-label="Dashboard time"]' : '[aria-label="Project timeline"]';
  await app.waitFor(() => expect(document.querySelector(`${region} [role="alert"] button`)).not.toBeNull());
  const button = app.element(`${region} [role="alert"] button`), host = button.closest('[aria-label$="query status"]'), retry = props(button).onClick!;
  await act(async () => { (external ? app.element('.app-track') : button).focus(); retry(); });
  await app.waitFor(() => expect(document.querySelector(`${region} [role="alert"]`)).toBeNull());
  await app.waitFor(() => expect(document.querySelector(domain === "time" ? '.dashboard-time-bars button' : '.dashboard-timeline')).not.toBeNull());
  expect(document.activeElement === (external ? app.element('.app-track') : host)).toBe(true);
  const count = reads; await act(async () => retry()); expect(reads).toBe(count);
});
// 기능 : 독립 시간 오류에는 빈 활동을 안내하고 활동 원본의 오류는 빈 상태로 오인하지 않는다.
it.each(["time", "projects"] as const)("G72 extra review keeps empty activity distinct from a %s error", async domain => {
  const read = vi.mocked(store.read).getMockImplementation()!;
  vi.mocked(store.read).mockImplementation(async (...args) => {
    const data = await read(...args);
    data.projects = []; data.tasks = [];
    if (data.invoices) { data.invoices.invoices = []; data.invoices.documents = []; }
    if (data.contracts) data.contracts.contracts = [];
    if (data.proposals) data.proposals.proposals = [];
    if (data.forms) { data.forms.forms = []; data.forms.responses = []; data.forms.shares = []; }
    return data;
  });
  await act(async () => dependencies[1][domain].setScenario("denied"));
  await app.waitFor(() => expect(app.element(domain === "time" ? '[aria-label="Dashboard time"]' : '[aria-label="Project timeline"]').textContent).toContain(domain === "projects" ? "permission" : "unavailable"));
  expect(app.element('[aria-label="Dashboard activity"]').textContent?.includes("No activity yet.")).toBe(domain === "time");
});
// 기능 : 열린 메일에 이전 열기가 중복 도착해도 닫기 의도가 무효화되지 않는다.
it("G72 extra review keeps a stored email closable after duplicate Open", async () => {
  const state = dependencies[0].getSnapshot(), scope = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }, proposals = dependencies[1].proposals;
  await act(async () => { const row = await proposals.create(scope, { templateId: "proposal-template:creative-design", clientId: "studio-a:client-doe", clientName: "", clientEmail: "", projectId: "studio-a:team-project-2", projectName: "" }, "extra-mail", new AbortController().signal); await proposals.send(scope, row.id, row.revision, { to: row.recipient.email, subject: "Stored email", body: "Read only", expiration: { kind: "none" } }, "extra-send", new AbortController().signal); });
  await app.waitFor(() => expect(document.querySelector('.dashboard-activities button')).not.toBeNull());
  const open = props(app.element('.dashboard-activities button')).onClick!; await act(async () => open());
  const close = props(app.element('[aria-label="Close dialog"]')).onClick!; await act(async () => open()); await act(async () => close());
  expect(document.querySelector('dialog')).toBeNull();
});
