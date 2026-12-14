import { act, type FormEvent } from "react";
import { describe, expect, it } from "vitest";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";

const { element, navigate, click, choose, input, settle } = setupPreviewApp("/app/clients", true);
// 기능 : React 정리 전 이미 전달된 제어 콜백을 보관하여 닫기 직후의 오래된 이벤트를 재현한다.
function handlers<T>(node: HTMLElement): T { return Reflect.get(node, Object.keys(node).find(key => key.startsWith("__reactProps"))!) as T; }
// 기능 : 고객 모달의 회사·기본 연락처를 실제 제어 입력으로 채운다.
async function fillClient(name = "Review Company") {
  await input('#new-client-form input[placeholder="Smith Co."]', name);
  await input('#new-client-form input[placeholder="Jane Smith"]', "Review Contact");
  await input('#new-client-form input[type="email"]', "review@example.test");
}
// 기능 : 합성 키 입력의 기본 취소 여부와 현재 제어의 동작을 함께 확인한다.
async function key(selector: string, value: string, composing = false) {
  const event = new KeyboardEvent("keydown", { key: value, isComposing: composing, bubbles: true, cancelable: true });
  await act(async () => element(selector).dispatchEvent(event));
  return event;
}
// 기능 : 고객 생성·조회·취소와 이미 연결된 프로젝트 선택의 동일 객체 경계를 검증한다.
describe("G19 client journeys", () => {
  // 기능 : 같은 방문의 하위 고객 모달을 닫은 직후 남은 제출을 거부하고 새 모달은 정상 실행한다.
  it("G19 followup rejects a closed nested form before React cleanup and permits reopening", async () => {
    await navigate("/app/projects?create=project&keep=audit#origin"); await settle();
    await input(".project-title-field input", "Preserved project");
    await click(".project-client-trigger"); await click(".project-new-client"); await fillClient("Closed customer");
    const oldForm = element<HTMLFormElement>("#new-client-form");
    const submit = handlers<{ onSubmit: (event: FormEvent<HTMLFormElement>) => void }>(oldForm).onSubmit;
    const close = handlers<{ onClick: () => void }>(element(".client-dialog .dialog__close")).onClick;
    await act(async () => { close(); submit({ preventDefault() {}, currentTarget: oldForm } as FormEvent<HTMLFormElement>); await new Promise(resolve => setTimeout(resolve, 350)); });
    await settle(); expect(element<HTMLInputElement>(".project-title-field input").value).toBe("Preserved project");
    await click(".project-client-trigger"); expect(element('[role="listbox"]').textContent).not.toContain("Closed customer");
    await click(".project-new-client"); await fillClient("Reopened customer"); await click('[form="new-client-form"]'); await settle(); await settle();
    expect(element(".project-client-trigger").textContent).toContain("Reopened customer");
    expect(window.location.search).toBe("?create=project&keep=audit"); expect(window.location.hash).toBe("#origin");
    await navigate("/app/clients"); await settle(); expect(document.querySelectorAll(".client-table tbody tr")).toHaveLength(3);
    expect(element(".client-table").textContent).not.toContain("Closed customer");
  });
  // 기능 : 고객 상세 왕복의 일반 이력 복귀가 목록 검색·정렬·hash와 기존 state를 보존한다.
  it("G19 followup preserves list history state through detail and back", async () => {
    const origin = "/app/clients?q=Sample&sort=name-desc&keep=audit#rows"; const state = { audit: { source: "caller" } };
    await act(async () => router.navigate(origin, { state })); await settle(); await click(".client-table tbody tr a"); await settle();
    expect(element("h1").textContent).toBe("Sample Client");
    await act(async () => router.navigate(-1)); await settle();
    expect(window.location.pathname + window.location.search + window.location.hash).toBe(origin); expect(router.state.location.state).toEqual(state);
    expect(element<HTMLInputElement>(".client-search input").value).toBe("Sample");
  });
  // 기능 : 실제 이동 직후 정리 전의 이전 제출이 고객을 생성하거나 목적지를 되돌리지 않는다.
  it("G19 batch rejects a stale creation submit before route cleanup", async () => {
    await click(".clients-heading-actions a"); await settle(); await fillClient("Stale customer");
    const oldForm = element("#new-client-form");
    await act(async () => { void router.navigate("/app/clients?visit=next"); oldForm.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await new Promise(resolve => setTimeout(resolve, 500)); });
    await settle(); expect(window.location.search).toBe("?visit=next");
    expect(document.querySelectorAll(".client-table tbody tr")).toHaveLength(2);
  });
  // 기능 : 검색 조합의 늦은 확정은 새 방문의 검색과 주소를 덮지 않는다.
  it("G19 batch ignores an old search composition after router navigation", async () => {
    const search = element<HTMLInputElement>(".client-search input");
    await act(async () => search.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
    await input(".client-search input", "old");
    await act(async () => { void router.navigate("/app/clients?q=Sample&keep=next#new"); search.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); });
    expect(window.location.search).toBe("?q=Sample&keep=next"); expect(window.location.hash).toBe("#new");
  });
  // 기능 : 준비 완료가 모달을 재생성하거나 닫기 버튼에 둔 사용자 초점을 빼앗지 않는다.
  it("G19 batch preserves the dialog and close focus while preparing", async () => {
    await navigate("/app/settings/profile"); await settle(); await navigate("/app/settings/profile?create=client");
    const dialog = element<HTMLDialogElement>("dialog"); const close = element<HTMLButtonElement>("dialog .dialog__close"); close.focus();
    await settle(); expect(element("dialog")).toBe(dialog); expect(document.activeElement).toBe(close);
  });
  // 기능 : 이탈로 취소한 조회와 저장은 일회 오류를 소비하지 않고 재진입에서 다시 실행된다.
  it("G19 batch preserves fail-once state across cancelled reads and writes", async () => {
    await choose(".client-tools select", "read-error");
    await act(async () => { void router.navigate("/app/settings/profile"); await new Promise(resolve => setTimeout(resolve, 250)); });
    await navigate("/app/clients"); await settle(); expect(element(".status-panel").textContent).toContain("Unable to load clients");
    await click(".status-panel button"); await settle();
    await choose(".client-tools select", "write-error"); await click(".clients-heading-actions a"); await settle(); await fillClient("Cancelled");
    await act(async () => { element("#new-client-form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); void router.navigate("/app/clients"); await new Promise(resolve => setTimeout(resolve, 250)); });
    await click(".clients-heading-actions a"); await settle(); await fillClient("Retry"); await click('[form="new-client-form"]'); await settle();
    expect(element('#new-client-form [role=alert]').textContent).toContain("inputs are preserved");
    await click('[form="new-client-form"]'); await settle(); await settle(); expect(element("h1").textContent).toBe("Retry");
    await navigate("/app/clients"); await settle(); expect(document.querySelectorAll(".client-table tbody tr")).toHaveLength(3);
  });
  // 기능 : 사용자 변경 직후의 이전 폼과 같은 이력으로 즉시 돌아온 조합은 새 실행에 남지 않는다.
  it("G19 batch isolates actor changes and resumes after an interrupted navigation", async () => {
    await click(".clients-heading-actions a"); await settle(); await fillClient("Old actor"); const form = element("#new-client-form");
    await act(async () => {
      const actor = element<HTMLSelectElement>(".preview-tools label:first-of-type select"); actor.value = "preview-b"; actor.dispatchEvent(new Event("change", { bubbles: true }));
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await new Promise(resolve => setTimeout(resolve, 250));
    });
    await choose(".preview-tools label:first-of-type select", "preview-a"); await navigate("/app/clients?create=client"); await settle();
    await act(async () => { element('#new-client-form input[name=contactName]').dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); await router.navigate("/app/clients?visit=interrupted"); await router.navigate(-1); });
    await settle(); await fillClient("Fresh entry"); await click('[form="new-client-form"]'); await settle(); await settle();
    expect(element("h1").textContent).toBe("Fresh entry"); await navigate("/app/clients"); await settle(); expect(element(".client-table").textContent).not.toContain("Old actor");
  });
  // 기능 : 같은 경로 탭 전환으로 안내 호출 요소가 제거되면 본문을 복구하고 외부 초점은 보존한다.
  it("G19 batch repairs removed notice focus without stealing outside focus", async () => {
    await navigate("/app/clients?tab=automations"); await settle(); element(".client-automation .client-primary").focus(); await click(".client-automation .client-primary");
    await navigate("/app/clients?visit=next"); await settle(); expect(document.querySelector("dialog")).toBeNull(); expect(document.activeElement).toBe(element("#main-content"));
    await navigate("/app/clients?tab=automations"); await settle(); element(".client-automation .client-primary").focus(); await click(".client-automation .client-primary");
    const outside = element<HTMLButtonElement>(".auth-account > button"); outside.focus(); await navigate("/app/clients?visit=outside"); await settle(); expect(document.activeElement).toBe(outside);
  });
  // 기능 : 고객 검색·정렬과 생성 취소가 기존 query·hash 및 복귀 위치를 보존한다.
  it("preserves unrelated query and hash across search, sorting and creation cancellation", async () => {
    await navigate("/app/clients?keep=1#client-results"); await settle();
    await input(".client-search input", "Sample"); expect(window.location.hash).toBe("#client-results");
    await click(".client-table th:first-child button"); expect(window.location.hash).toBe("#client-results");
    const origin = window.location.pathname + window.location.search + window.location.hash;
    await click(".clients-heading-actions a"); await settle(); expect(window.location.hash).toBe("#client-results");
    await click(".client-dialog .dialog__close"); expect(window.location.pathname + window.location.search + window.location.hash).toBe(origin);
    expect(new URLSearchParams(window.location.search).get("keep")).toBe("1");
    await navigate("/app/settings/company?visit=menu#company"); await settle();
    await click(".app-new"); await click('.app-create-menu [role="menuitem"]'); await settle(); await click(".client-dialog .dialog__close");
    expect(window.location.pathname + window.location.search + window.location.hash).toBe("/app/settings/company?visit=menu#company");
  });
  // 기능 : 한글 검색 조합은 확정 전 URL과 목록에 반영하지 않고 새 이력에서 폐기한다.
  it("keeps an unfinished search composition separate from committed navigation", async () => {
    await act(async () => element(".client-search input").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
    await input(".client-search input", "고");
    expect(new URLSearchParams(window.location.search).has("q")).toBe(false);
    expect(document.querySelectorAll(".client-table tbody tr")).toHaveLength(2);
    await act(async () => element(".client-search input").dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })));
    expect(new URLSearchParams(window.location.search).get("q")).toBe("고");
    await act(async () => element(".client-search input").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
    await input(".client-search input", "고객"); await navigate("/app/clients?q=고&visit=2");
    expect(element<HTMLInputElement>(".client-search input").value).toBe("고");
    await act(async () => router.navigate(-1));
    expect(element<HTMLInputElement>(".client-search input").value).toBe("고");
    await input(".client-search input", "Sample"); expect(new URLSearchParams(window.location.search).get("q")).toBe("Sample");
  });
  // 기능 : 한 번 생성한 고객과 태그가 목록·상세·프로젝트 선택에 같은 ID로 전달된다.
  it("creates once after retry and keeps the saved customer across list and project selection", async () => {
    await choose(".client-tools select", "write-error"); await click(".clients-heading-actions a"); await settle(); await fillClient();
    await click(".client-tag-selection button"); await click(".client-tag-popover label:first-child input"); await click(".client-tag-popover button");
    await click('[form="new-client-form"]'); await settle();
    expect(element('#new-client-form [role="alert"]').textContent).toContain("inputs are preserved");
    await click('[form="new-client-form"]'); await click('[form="new-client-form"]'); await settle(); await settle();
    expect(element("h1").textContent).toBe("Review Company"); expect(element(".client-contact").textContent).toContain("review@example.test");
    expect(element(".client-detail-heading .client-tag").textContent).toBe("Client");
    const detailPath = window.location.pathname;
    await navigate("/app/clients"); await settle();
    expect(document.querySelectorAll('[data-client-id="studio-a:client-new-1"]')).toHaveLength(1);
    await input(".client-search input", "Review Company"); await click('.client-table tbody tr a'); await settle();
    expect(window.location.pathname).toBe(detailPath);
    await click('[aria-label="Add project"]'); await settle();
    expect(element(".project-dialog").textContent).toContain("New Project");
    expect(new URLSearchParams(window.location.search).get("projectClient")).toBe("studio-a:client-new-1");
  });
  // 기능 : 태그 선택의 Escape는 모달 전체가 아니라 선택창만 닫고 진입 버튼으로 복귀한다.
  it("closes only the tag chooser on Escape and preserves the client draft", async () => {
    await click(".clients-heading-actions a"); await settle(); await fillClient(); await click(".client-tag-selection button");
    const event = await key(".client-tag-popover input", "Escape");
    expect(event.defaultPrevented).toBe(true); expect(document.querySelector(".client-tag-popover")).toBeNull();
    expect(element<HTMLDialogElement>(".client-dialog").open).toBe(true);
    expect(document.activeElement).toBe(element(".client-tag-selection button"));
    expect(element<HTMLInputElement>('#new-client-form input[type="email"]').value).toBe("review@example.test");
  });
  // 기능 : 한글 조합 중 Escape와 Enter가 모달 취소나 고객 제출로 이어지지 않는다.
  it("suppresses composing Escape and Enter without submitting", async () => {
    await click(".clients-heading-actions a"); await settle(); await fillClient();
    const selector = '#new-client-form input[type="email"]';
    await act(async () => element(selector).dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
    expect((await key(selector, "Escape", true)).defaultPrevented).toBe(true);
    expect((await key(selector, "Enter", true)).defaultPrevented).toBe(true);
    await click('[form="new-client-form"]'); await settle(); expect(element<HTMLDialogElement>(".client-dialog").open).toBe(true);
    await act(async () => element(selector).dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })));
    await click('[form="new-client-form"]'); await settle(); await settle(); expect(element("h1").textContent).toBe("Review Company");
  });
  // 기능 : 필수 입력 오류가 해당 입력과 연결되고 첫 수정 대상으로 초점이 이동한다.
  it("focuses and describes the invalid contact input", async () => {
    await click(".clients-heading-actions a"); await settle(); await click('[form="new-client-form"]');
    const contact = element<HTMLInputElement>('#new-client-form input[placeholder="Jane Smith"]');
    expect(document.activeElement).toBe(contact);
    expect(contact.getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById(contact.getAttribute("aria-describedby") ?? "")?.textContent).toContain("contact name");
  });
  // 기능 : 생성 성공 안내는 해당 고객에게만 나타나고 이력으로 다시 방문해도 재생하지 않는다.
  it("does not replay a creation notice on history return or a different customer", async () => {
    await click(".clients-heading-actions a"); await settle(); await fillClient(); await click('[form="new-client-form"]'); await settle(); await settle();
    expect(element(".client-notice").textContent).toContain("Client added successfully.");
    await navigate("/app/clients"); await act(async () => router.navigate(-1)); await settle();
    expect(element("h1").textContent).toBe("Review Company"); expect(document.querySelector(".client-notice")).toBeNull();
    await act(async () => router.navigate("/app/clients/studio-a%3Aclient-sample", { state: { createdClientId: "studio-a:client-new-1" } })); await settle();
    expect(element("h1").textContent).toBe("Sample Client"); expect(document.querySelector(".client-notice")).toBeNull();
  });
  // 기능 : 처리 중 같은 경로의 새 이력과 명시적 닫기가 늦은 고객 생성을 취소한다.
  it("cancels pending creation on navigation and close without changing saved rows", async () => {
    await choose(".client-tools select", "slow"); await click(".clients-heading-actions a"); await settle(1700); await fillClient("Aborted"); await click('[form="new-client-form"]');
    await navigate("/app/clients?create=client&visit=2"); await settle(1700);
    expect(element<HTMLInputElement>('#new-client-form input[placeholder="Smith Co."]').value).toBe("");
    await fillClient("Closed"); await click('[form="new-client-form"]'); await click(".client-dialog .dialog__close"); await settle(1700);
    expect(window.location.search).toBe("?visit=2"); expect(document.querySelectorAll(".client-table tbody tr")).toHaveLength(2);
  }, 12000);
  // 기능 : 이미 구현된 프로젝트의 고객 추가를 취소하거나 저장해도 프로젝트 제목 초안을 유지한다.
  it("preserves the existing project draft across nested client cancel and creation", async () => {
    await navigate("/app/projects?create=project"); await settle();
    await input(".project-title-field input", "Existing project draft");
    await click(".project-client-trigger"); await click(".project-new-client"); await fillClient("Cancelled nested");
    await click(".client-dialog .dialog__close"); expect(element<HTMLInputElement>(".project-title-field input").value).toBe("Existing project draft");
    await click(".project-client-trigger"); await click(".project-new-client"); await fillClient("Selected nested client");
    await click('[form="new-client-form"]'); await settle(); await settle();
    expect(element<HTMLInputElement>(".project-title-field input").value).toBe("Existing project draft");
    expect(element(".project-client-trigger").textContent).toContain("Selected nested client");
    await click(".project-client-trigger"); expect(element('[role="option"][aria-selected="true"]').textContent).toContain("review@example.test");
    await navigate("/app/clients"); await settle();
    expect(element('[data-client-id="studio-a:client-new-1"]').textContent).toContain("Selected nested client");
    expect(element(".client-table").textContent).not.toContain("Cancelled nested");
  });
  // 기능 : 고객 탭의 관찰 제어와 미수록 인계·브랜드 설정 복귀를 실제 URL로 구분한다.
  it("connects portal, automation and settings tabs without claiming unrecorded actions succeeded", async () => {
    await choose(".clients-heading-actions select", "portal");
    await settle(); expect(element('[data-portal-focus="view"]').getAttribute("href")).toContain("portalPreview=studio-a%3Aportal-settings");
    await click(".client-portal-url"); expect(element(".portal-copy-message").textContent).toContain("could not be copied");
    await click(".client-banner-close"); expect(document.querySelector(".client-portal-banner")).toBeNull();
    await click(".client-portal-caption a"); await settle(); expect(window.location.pathname).toBe("/app/settings/branding");
    await act(async () => router.navigate(-1)); await settle(); expect(element(".client-portal-preview")).toBeTruthy();
    await choose(".clients-heading-actions select", "automations"); expect(element(".client-automation h2").textContent).toBe("Workflow Automation");
    await click(".client-automation .client-primary"); expect(element("dialog h2").textContent).toBe("Action unavailable"); await click("dialog .dialog__close");
    await choose(".clients-heading-actions select", "settings"); expect(document.querySelectorAll(".client-tag-row")).toHaveLength(2);
    expect(element(".client-fields-section").textContent).toContain("3 Fields");
  });
});
