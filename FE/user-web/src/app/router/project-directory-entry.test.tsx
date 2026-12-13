import { act } from "react";
import { describe, expect, it } from "vitest";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";

const { element, navigate, click, choose, input, settle, waitFor } = setupPreviewApp("/app/projects", true);
const search = '[aria-label="Search projects"]';
// 기능 : 실제 앱에서 보기 전환·검색·필터·표 메뉴의 연결과 이력 격리를 검증한다.
describe("G22 project directory", () => {
  // 기능 : 정렬로 표의 초점을 잃거나 사라진 지우기 버튼에 초점이 남지 않는지 확인한다.
  it("keeps focus at the sorted header and returns clear to the search field", async () => {
    await navigate("/app/projects?view=list");
    const sort = element<HTMLButtonElement>(".project-table th:first-child button");
    sort.focus();
    await click(".project-table th:first-child button");
    expect(sort.parentElement?.getAttribute("aria-sort")).toBe("descending");
    expect(document.activeElement).toBe(sort);

    await input(search, "Design");
    const clear = element<HTMLButtonElement>(".project-list-tools .client-text-action");
    clear.focus();
    await click(".project-list-tools .client-text-action");
    expect(element<HTMLInputElement>(search).value).toBe("");
    expect(document.activeElement).toBe(element(search));
  });

  // 기능 : 같은 틱의 연속 메뉴 토글이 마지막 닫기·다시 열기 의도와 접근 상태를 유지한다.
  it("G22 extra review honors consecutive action menu toggles", async () => {
    const trigger = element<HTMLButtonElement>(".project-actions-trigger");
    await act(async () => { trigger.click(); trigger.click(); });
    expect(document.querySelector(".project-action-menu")).toBeNull(); expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await act(async () => { trigger.click(); trigger.click(); trigger.click(); });
    expect(document.querySelector(".project-action-menu")).not.toBeNull(); expect(trigger.getAttribute("aria-expanded")).toBe("true");
    await act(async () => document.querySelector(".project-action-menu")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(document.activeElement).toBe(trigger);
  });
  // 기능 : 연속 보기 선택과 시나리오 변경이 이전 메뉴·필터를 남기지 않는지 확인한다.
  it("keeps the last view intent and closes scope-owned menus", async () => {
    await act(async () => { element('[aria-label="Project views"] button:nth-child(2)').click(); element('[aria-label="Project views"] button:first-child').click(); });
    expect(new URLSearchParams(window.location.search).get("view")).toBe("board");
    await click(".project-actions-trigger"); await choose('[aria-label="Project scenario"]', "slow"); expect(document.querySelector('[role="menu"]')).toBeNull();
    await choose('[aria-label="Project scenario"]', "normal"); await settle(); await click(".project-filter"); await choose('[aria-label="Project scenario"]', "slow"); expect(document.querySelector("#project-filter-form")).toBeNull();
  });
  // 기능 : 범위 변경 직후 입력을 거부하고 즉시 이력 복귀 뒤 새 입력은 정상 처리한다.
  it("isolates scenario changes and restarts after an immediate history return", async () => {
    const field = element<HTMLInputElement>(search);
    const oldChange = Reflect.get(field, Object.keys(field).find(key => key.startsWith("__reactProps"))!).onChange as (event: { currentTarget: HTMLInputElement }) => void;
    await act(async () => { const scenario = element<HTMLSelectElement>('[aria-label="Project scenario"]'); scenario.value = "slow"; scenario.dispatchEvent(new Event("change", { bubbles: true })); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "Old"); oldChange({ currentTarget: field }); });
    expect(window.location.search).toBe(""); await choose('[aria-label="Project scenario"]', "normal"); await settle();
    await act(async () => { void router.navigate("/app/projects?temporary=1"); void router.navigate(-1); }); await settle();
    await input(search, "Consulting"); expect(new URLSearchParams(window.location.search).get("q")).toBe("Consulting");
    await click(".project-list-tools .client-text-action"); expect(element<HTMLInputElement>(search).value).toBe("");
  });
  // 기능 : 라우터 이동 직후 이전 검색과 필터 적용이 새 방문의 조건을 되돌리지 않는지 확인한다.
  it("rejects old search and filter events before route cleanup", async () => {
    await click(".project-filter"); await choose('[aria-label="Stage"]', "In Progress");
    const form = element<HTMLFormElement>("#project-filter-form"); const field = element<HTMLInputElement>(search);
    await act(async () => {
      void router.navigate("/app/projects?view=list&q=Design&keep=1#next", { state: { retained: true } });
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "Consulting"); field.dispatchEvent(new Event("input", { bubbles: true }));
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(router.state.location.search).toBe("?view=list&q=Design&keep=1"); expect(router.state.location.hash).toBe("#next"); expect(router.state.location.state).toEqual({ retained: true });
  });
  // 기능 : 닫힌 필터와 메뉴의 이전 조작이 조건이나 목적지를 변경하지 않는지 확인한다.
  it("rejects closed filter and row menu actions before cleanup", async () => {
    await click(".project-filter"); await choose('[aria-label="Stage"]', "In Progress");
    const form = element<HTMLFormElement>("#project-filter-form"); const close = element(".dialog__close");
    await act(async () => { close.click(); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
    expect(window.location.search).toBe("");
    await navigate("/app/projects?view=list"); await click(".project-actions-trigger");
    const menu = document.querySelector<HTMLElement>('[role="menu"]')!; const item = menu.querySelector<HTMLButtonElement>("button")!;
    await act(async () => { menu.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); element(search).focus(); item.click(); });
    expect(window.location.pathname).toBe("/app/projects"); expect(document.activeElement).toBe(element(search));
  });
  // 기능 : 연속 조합 확정·일반 입력·보기 변경이 마지막 검색과 외부 문맥을 함께 유지한다.
  it("merges consecutive search intents and view changes", async () => {
    await navigate("/app/projects?keep=1#list"); const field = element<HTMLInputElement>(search); const list = element('[aria-label="Project views"] button:nth-child(2)');
    await act(async () => {
      field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "Con"); field.dispatchEvent(new Event("input", { bubbles: true }));
      field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "Consulting"); field.dispatchEvent(new Event("input", { bubbles: true })); list.click();
    });
    expect(new URLSearchParams(window.location.search).get("q")).toBe("Consulting"); expect(new URLSearchParams(window.location.search).get("view")).toBe("list"); expect(new URLSearchParams(window.location.search).get("keep")).toBe("1"); expect(window.location.hash).toBe("#list"); expect(element<HTMLInputElement>(search).value).toBe("Consulting");
  });
  // 기능 : 보기·필터·정렬 변경이 외부 query·hash·상태와 뒤로가기 문맥을 보존한다.
  it("preserves navigation context through views, filters, sort and history", async () => {
    await act(async () => router.navigate("/app/projects?keep=1#board", { state: { retained: true } })); await settle();
    await click('[aria-label="Project views"] button:nth-child(2)');
    expect(window.location.hash).toBe("#board"); expect(router.state.location.state).toEqual({ retained: true });
    await click(".project-filter"); await choose('[aria-label="Stage"]', "New Lead"); await click('[form="project-filter-form"]');
    await click(".project-table th:first-child button");
    const params = new URLSearchParams(window.location.search); expect(params.get("keep")).toBe("1"); expect(params.get("stage")).toBe("New Lead"); expect(params.get("dir")).toBe("desc");
    await click(".project-list-tools .client-text-action"); expect(new URLSearchParams(window.location.search).get("stage")).toBeNull();
    await act(async () => router.navigate(-1)); expect(new URLSearchParams(window.location.search).get("stage")).toBe("New Lead"); expect(window.location.hash).toBe("#board");
  });
  // 기능 : 조합 입력은 확정될 때만 검색하며 이력 이동 뒤의 늦은 조합 완료는 폐기한다.
  it("commits composition only in its originating entry", async () => {
    const count = document.querySelectorAll("[data-project-id]").length;
    await act(async () => element(search).dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
    await input(search, "Consulting"); expect(window.location.search).toBe(""); expect(document.querySelectorAll("[data-project-id]")).toHaveLength(count);
    await act(async () => element(search).dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })));
    expect(new URLSearchParams(window.location.search).get("q")).toBe("Consulting"); expect(document.querySelectorAll("[data-project-id]")).toHaveLength(1);
    await act(async () => element(search).dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))); await input(search, "Old draft");
    await navigate("/app/projects?q=Design&view=list"); await act(async () => element(search).dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })));
    expect(element<HTMLInputElement>(search).value).toBe("Design"); expect(new URLSearchParams(window.location.search).get("q")).toBe("Design");
  });
  // 기능 : 새 이력으로 이동하면 적용하지 않은 필터 초안과 열린 모달을 버린다.
  it("discards filter drafts on a new route entry", async () => {
    await click(".project-filter"); await choose('[aria-label="Stage"]', "In Progress");
    await navigate("/app/projects?view=list&stage=New+Lead"); expect(document.querySelector("#project-filter-form")).toBeNull();
    await click(".project-filter"); expect(element<HTMLSelectElement>('[aria-label="Stage"]').value).toBe("New Lead");
    await click(".dialog__close"); expect(new URLSearchParams(window.location.search).get("stage")).toBe("New Lead");
  });
  // 기능 : 새 목록 이력은 이전 행 메뉴를 닫고 미제공 삭제 안내는 데이터를 유지한다.
  it("closes stale row menus and keeps projects after an unavailable delete", async () => {
    await navigate("/app/projects?view=list"); await click(".project-table tbody tr .project-actions-trigger");
    await navigate("/app/projects?view=list&dir=desc"); expect(document.querySelector('[role="menu"]')).toBeNull();
    const count = document.querySelectorAll("[data-project-id]").length; await click(".project-table tbody tr .project-actions-trigger");
    await act(async () => document.querySelector<HTMLButtonElement>('[role="menuitem"]:last-child')!.click());
    expect(element("dialog").textContent).toContain("currently unavailable"); await click(".dialog__close"); expect(document.querySelectorAll("[data-project-id]")).toHaveLength(count);
  });
  // 기능 : 두 보기의 ID·금액·빈 열·메뉴와 상세 왕복 후 보드 위치를 함께 검증한다.
  it("shares projects across views and restores board position after detail return", async () => {
    const ids = Array.from(document.querySelectorAll<HTMLElement>("[data-project-id]"), node => node.dataset.projectId).sort();
    expect(document.querySelectorAll(".project-column")).toHaveLength(5); element(".project-board").scrollLeft = 420;
    await click('[aria-label="Project views"] button:nth-child(2)'); expect(Array.from(document.querySelectorAll<HTMLElement>("[data-project-id]"), node => node.dataset.projectId).sort()).toEqual(ids);
    await waitFor(() => expect(element(".project-table tbody tr td:nth-child(5)").textContent).toBe("$0.00"));
    await click(".project-table tbody tr .project-actions-trigger");
    expect(Array.from(document.querySelectorAll('[role="menuitem"]'), node => node.textContent)).toEqual(["View Project", "Mark Completed", "Archive Project", "Delete Project"]);
    await act(async () => document.querySelector<HTMLButtonElement>('[role="menuitem"]')!.click()); await settle(); expect(window.location.pathname).toContain("/app/projects/studio-a");
    await act(async () => router.navigate(-1)); await settle(); expect(document.querySelector(".project-table")).not.toBeNull();
    await click('[aria-label="Project views"] button:first-child'); expect(element(".project-board").scrollLeft).toBe(420);
  });
});
