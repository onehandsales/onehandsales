import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as forms from "@/features/forms";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

const factory = forms.createFormStore;
let store: ReturnType<typeof factory>;
let runtime: Parameters<typeof factory>[0];
// 기능 : 실제 저장소와 실행 범위를 관찰하고 메모리 조회만 실패시킨다.
beforeEach(function observeStore() { vi.spyOn(forms, "createFormStore").mockImplementation((source, clients, projects, now) => { const instance = factory(source, clients, projects, now); const read = instance.read; vi.spyOn(instance,"read").mockImplementation((...args) => { runtime = source; store = instance; return read(...args); }); return instance; }); });
const app = setupPreviewApp("/app/forms", true);
// 기능 : 이전 렌더의 제어를 보관해 React 정리 전 경합을 재현한다.
function handler(node: HTMLElement, name = "onClick") { const key = Object.keys(node).find(value => value.startsWith("__reactProps"))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!; }
// 기능 : 현재 화면 문구로 조작 대상을 구분한다.
function button(text: string) { const node = Array.from(app.element(".forms-workspace").querySelectorAll("button")).find(value => value.textContent?.trim() === text); if (!node) throw new Error(text); return node; }
// 기능 : 현재 범위의 원본 폼 수를 UI 조회와 독립적으로 확인한다.
async function rows() { const state = runtime.getSnapshot(); return (await store.read({actorId:state.session!.id, workspaceId:state.workspaceId!, revision:state.revision},new AbortController().signal)).forms; }

// 기능 : 이력 전환 직후 이전 진입과 생성이 새 방문을 덮거나 저장하지 못한다.
it("G44 rejects entry and creation before route cleanup", async () => {
  const open = handler(button("New Form"));
  await act(async () => { void router.navigate("/app/forms?external=new#destination", {state:{origin:"next"}}); open(); });
  expect(router.state.location.search).toBe("?external=new");
  await app.navigate("/app/forms?create=form"); await app.settle(); const create = handler(app.element(".form-new-options button"));
  await act(async () => { void router.navigate("/app/forms?external=final#end"); create(); }); await app.settle();
  expect(router.state.location.hash).toBe("#end"); expect(await rows()).toHaveLength(0);
});
// 기능 : 재열린 탐색기에 이전 닫기와 적용 이벤트가 영향을 주지 않는다.
it("G44 isolates prior Close and Use after a new history entry", async () => {
  await app.navigate("/app/forms?create=form"); await app.settle();
  const close = handler(app.element(".dialog__close")), create = handler(app.element(".form-new-options button"));
  await app.click(".dialog__close"); await app.navigate("/app/forms?create=form"); await app.settle(); const key = router.state.location.key;
  await act(async () => { close(); create(); }); await app.settle();
  expect(router.state.location.key).toBe(key); expect(await rows()).toHaveLength(0);
});
// 기능 : 빠른 연속 검색은 마지막 입력을 보존하되 이탈 뒤 이전 검색은 폐기한다.
it("G44 retains consecutive search and rejects its stale callback", async () => {
  await app.navigate("/app/forms?create=template"); await app.settle();
  const change = handler(app.element('[aria-label="Search form templates"]'), "onChange");
  await act(async () => { change({target:{value:"app"}}); change({target:{value:"application"}}); });
  expect(router.state.location.search).toContain("templateSearch=application");
  await app.navigate("/app/forms?external=next"); await act(async () => change({target:{value:"old"}}));
  expect(router.state.location.search).toBe("?external=next");
});
// 기능 : 확정 생성 이후 조회 실패는 같은 ID 조회로 복구하고 생성 명령을 반복하지 않는다.
it("G44 recovers a committed ID lookup without another create", async () => {
  await app.navigate("/app/forms?create=form"); await app.settle(); const create = vi.spyOn(store,"create");
  vi.spyOn(store,"current").mockImplementationOnce(() => { throw new Error("Saved ID lookup unavailable"); });
  await app.click(".form-new-options button"); await app.settle();
  expect(document.body.textContent).toContain("Saved ID lookup unavailable"); expect(create).toHaveBeenCalledTimes(1);
  await act(async () => button("Retry saved form lookup").click()); await app.settle(); await app.settle();
  expect(create).toHaveBeenCalledTimes(1); expect(await rows()).toHaveLength(1); expect(document.querySelector(".form-editor-toolbar")).not.toBeNull();
});
// 기능 : 복구된 조회의 이전 Retry는 새 조회를 시작하지 않는다.
it("G44 rejects a consumed read Retry and preserves outside focus", async () => {
  await app.choose('[aria-label="Form scenario"]',"read-error"); await app.settle();
  const read = vi.spyOn(store,"read"), retry = handler(button("Retry loading forms"));
  await act(async () => retry()); await app.settle(); const count = read.mock.calls.length;
  await act(async () => { app.element(".app-track").focus(); retry(); }); await app.settle();
  expect(read).toHaveBeenCalledTimes(count); expect(document.activeElement).toBe(app.element(".app-track"));
});
// 기능 : 연속 템플릿 클릭과 실패 Retry는 첫 선택만 저장하고 새 방문은 독립 ID를 만든다.
it("G44 pins the first competing template and separates intentional creation", async () => {
  await app.choose('[aria-label="Form scenario"]',"write-error"); await app.settle();
  await app.navigate("/app/forms?create=template&templateIndustry=Design"); await app.settle();
  const blank = handler(app.element(".form-blank-card button")), graphic = handler(app.element('[data-template-id="form-template:graphic"] .form-text-action'));
  await act(async () => { graphic(); blank(); }); await app.settle();
  const retry = handler(button("Retry creation")); await act(async () => retry()); await app.settle(); await app.settle();
  expect((await rows())[0]?.templateId).toBe("form-template:graphic");
  await app.navigate("/app/forms?create=form"); await app.settle(); await act(async () => retry());
  await app.click(".form-new-options button"); await app.settle(); await app.settle();
  expect(await rows()).toHaveLength(2);
});
// 기능 : 조합 중과 종료 확정 Enter는 적용을 차단하고 다음 명시적 선택만 저장한다.
it("G44 blocks composition and 229 without dropping the finished search", async () => {
  await app.navigate("/app/forms?create=template"); await app.settle();
  const panel = app.element(".form-template-layout").parentElement!;
  const change = handler(app.element('[aria-label="Search form templates"]'),"onChange");
  await act(async () => { handler(panel,"onCompositionStart")(); change({target:{value:"application"}}); });
  expect(router.state.location.search).not.toContain("templateSearch");
  await act(async () => { handler(panel,"onCompositionEnd")(); panel.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",keyCode:229,bubbles:true,cancelable:true})); handler(app.element(".form-blank-card button"))(); });
  expect(router.state.location.search).toContain("templateSearch=application"); expect(await rows()).toHaveLength(0);
  await app.settle(); await app.click(".form-blank-card button"); await app.settle(); await app.settle(); expect(await rows()).toHaveLength(1);
});
// 기능 : 역할 변경은 이전 소유자의 쓰기를 폐기하고 멤버 읽기를 유지한다.
it("G44 rejects old owner controls while retaining member reads", async () => {
  await app.navigate("/app/forms?create=form"); await app.settle(); const create = handler(app.element(".form-new-options button"));
  await act(async () => { const state = runtime.getSnapshot(); runtime.openSession({...state.session!,role:"member",memberships:{"studio-a":{role:"member"}}}); create(); }); await app.settle();
  expect(await rows()).toHaveLength(0); expect(app.element<HTMLButtonElement>(".form-new-options button").disabled).toBe(true);
});
// 기능 : 명시적 닫기와 생성은 실제 목적지 조회 후 초점을 복귀하되 외부 초점을 보존한다.
it("G44 returns owned focus after close and creation without stealing outside focus", async () => {
  await act(async () => { button("New Form").focus(); button("New Form").click(); }); await app.settle();
  await app.click(".dialog__close"); await app.settle(); expect(document.activeElement).toBe(button("New Form"));
  await app.navigate("/app/forms?create=form"); await app.settle(); await app.click(".form-new-options button");
  await app.waitFor(() => expect(document.activeElement).toBe(document.querySelector("#form-title")));
  await app.navigate("/app/forms?create=form"); await app.settle();
  await act(async () => { app.element<HTMLButtonElement>(".form-new-options button").click(); app.element(".app-track").focus(); });
  await app.waitFor(() => expect(document.querySelector("#form-title")).not.toBeNull()); expect(document.activeElement).toBe(app.element(".app-track"));
});
// 기능 : 저장 직후 두 조회가 실패해도 확정 ID 안내와 열린 탐색기를 보존한다.
it("G44 retains committed recovery across a failed list refresh", async () => {
  await app.navigate("/app/forms?create=form"); await app.settle();
  const create = vi.spyOn(store,"create");
  vi.spyOn(store,"read").mockRejectedValueOnce(new Error("Refresh failed"));
  vi.spyOn(store,"current").mockImplementationOnce(() => { throw new Error("Lookup failed"); });
  await app.click(".form-new-options button"); await app.settle(); await app.settle();
  expect(document.body.textContent).toContain("Refresh failed"); expect(document.body.textContent).toContain("Your form was saved.");
  await act(async () => button("Retry loading forms").click()); await app.settle();
  await act(async () => button("Retry saved form lookup").click()); await app.settle();
  expect(create).toHaveBeenCalledTimes(1); expect(await rows()).toHaveLength(1);
});
