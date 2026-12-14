import { act } from "react";
import { describe, expect, it } from "vitest";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";

const { element, navigate, click, choose, input, settle, waitFor } = setupPreviewApp("/app/projects", true);
const submit = '[form="new-project-form"]';
// 기능 : 프로젝트 고객 선택에서 실제 기본 연락처 행을 선택한다.
async function selectClient(index = 0) { await click(".project-client-trigger"); await click(`.project-client-menu [role="option"]:nth-child(${index + 1})`); }
// 기능 : 생성 폼의 조합 키가 브라우저 기본 동작으로 전파되는지 확인한다.
async function key(value: string) { const event = new KeyboardEvent("keydown", { key: value, isComposing: true, bubbles: true, cancelable: true }); await act(async () => element(".project-title-field input").dispatchEvent(event)); return event; }
// 기능 : 두 생성 경로·실패/취소·이력과 고객 연결을 실제 앱에서 검증한다.
describe("G21 project creation", () => {
  // 기능 : 같은 틱의 조합 종료 제출과 이전 종료의 새 조합 해제를 막고 명시적 생성을 허용한다.
  it("G21 extra review rejects composition end submission until input settles", async () => {
    await click(".project-directory-heading a"); await settle(); await selectClient(); await input(".project-title-field input", "Composed project");
    await act(async () => {
      const title = element(".project-title-field input");
      title.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      title.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }); title.dispatchEvent(enter);
      expect(enter.defaultPrevented).toBe(true);
      element("#new-project-form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      title.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    });
    await act(async () => element("#new-project-form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    await settle(); expect(document.querySelector('[data-project-id="studio-a:project-new-1"]')).toBeNull();
    await act(async () => element(".project-title-field input").dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })));
    await click(submit); await settle(); await settle(); expect(element('[data-project-id="studio-a:project-new-1"]').textContent).toContain("Composed project");
  });
  // 기능 : 닫힌 고객 선택의 이전 행이 선택값과 외부 초점을 바꾸지 못하게 한다.
  it("G21 followup rejects closed client picker options", async () => {
    await click(".project-directory-heading a"); await settle(); await selectClient();
    await click(".project-client-trigger");
    const option = element<HTMLButtonElement>('.project-client-menu [role="option"]:nth-child(2)');
    const title = element<HTMLInputElement>(".project-title-field input");
    await act(async () => {
      option.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      title.focus(); option.click();
    });
    expect(element(".project-client-trigger").textContent).toContain("Doe Company");
    expect(document.activeElement).toBe(title);
  });
  // 기능 : 하위 고객 폼으로 전환한 직후 이전 부모 제출이 프로젝트를 생성하지 않게 한다.
  it("G21 followup suspends parent submission during nested client editing", async () => {
    await click(".project-directory-heading a"); await settle(); await selectClient();
    await input(".project-title-field input", "Parent draft"); await click(".project-client-trigger");
    const parent = element("#new-project-form");
    await act(async () => {
      element<HTMLButtonElement>(".project-new-client").click();
      parent.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await new Promise(resolve => setTimeout(resolve, 250));
    });
    expect(document.querySelector("#new-client-form")).not.toBeNull();
    await click(".client-dialog .dialog__close");
    expect(element<HTMLInputElement>(".project-title-field input").value).toBe("Parent draft");
    await click(".project-dialog .dialog__close"); await settle();
    expect(document.querySelector('[data-project-id="studio-a:project-new-1"]')).toBeNull();
  });
  // 기능 : 부모 프로젝트 시나리오 교체 직후 하위 고객 요청이 늦게 저장되지 않는지 확인한다.
  it("G21 batch cancels nested client work when the parent context changes", async () => {
    await click(".project-directory-heading a"); await settle(); await click(".project-client-trigger"); await click(".project-new-client");
    await input('#new-client-form input[name="contactName"]', "Aborted child"); await input('#new-client-form input[name="email"]', "child@example.test");
    await click('[form="new-client-form"]');
    await act(async () => {
      const scenario = element<HTMLSelectElement>('[aria-label="Project scenario"]'); scenario.value = "write-error"; scenario.dispatchEvent(new Event("change", { bubbles: true }));
      await new Promise(resolve => setTimeout(resolve, 250));
    });
    await navigate("/app/clients"); await settle();
    expect(document.querySelectorAll(".client-table tbody tr")).toHaveLength(2);
    expect(element(".client-table").textContent).not.toContain("Aborted child");
  });
  // 기능 : 생성 폼의 고객 준비 조회를 취소한 뒤 재시도에서도 같은 모달과 초점을 유지한다.
  it("G21 batch preserves read failure and dialog focus through retry", async () => {
    await navigate("/app/clients"); await settle(); await choose(".client-tools select", "read-error");
    await act(async () => { await router.navigate("/help"); await new Promise(resolve => setTimeout(resolve, 250)); });
    await navigate("/app?create=project"); await settle();
    const dialog = element(".project-dialog"); const close = element(".project-dialog .dialog__close");
    expect(dialog.textContent).toContain("Unable to load clients");
    const retry = Array.from(dialog.querySelectorAll<HTMLButtonElement>("button")).find(button => button.textContent === "Retry project form")!;
    await act(async () => retry.click()); close.focus(); await settle();
    expect(element(".project-dialog")).toBe(dialog); expect(document.activeElement).toBe(close);
    expect(element<HTMLInputElement>(".project-title-field input").value).toBe("");
  });
  // 기능 : 사용자 변경과 즉시 이력 복귀가 이전 조합·제출 잠금을 다음 생성에 남기지 않는다.
  it("G21 batch isolates actor changes and interrupted navigation", async () => {
    await click(".project-directory-heading a"); await settle(); await selectClient(); await input(".project-title-field input", "Old actor project");
    const form = element("#new-project-form");
    await act(async () => {
      const actor = element<HTMLSelectElement>(".preview-tools label:first-of-type select"); actor.value = "preview-b"; actor.dispatchEvent(new Event("change", { bubbles: true }));
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await new Promise(resolve => setTimeout(resolve, 250));
    });
    await choose(".preview-tools label:first-of-type select", "preview-a"); await navigate("/app/projects?create=project"); await settle();
    await act(async () => { element(".project-title-field input").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); await router.navigate("/app/projects?interrupted=true"); await router.navigate(-1); });
    await settle(); await selectClient(); await input(".project-title-field input", "Fresh project"); await click(submit); await settle(); await settle();
    expect(element('[data-project-id="studio-a:project-new-1"]').textContent).toContain("Fresh project");
    expect(element(".project-board").textContent).not.toContain("Old actor project");
  });
  // 기능 : 프로젝트 하위에서 저장한 고객 ID를 그대로 선택하며 고객 취소와 프로젝트 취소를 분리한다.
  it("G21 batch creates one nested client and preserves the project draft", async () => {
    await click(".project-directory-heading a"); await settle(); await input(".project-title-field input", "Nested project");
    await click(".project-client-trigger"); await click(".project-new-client");
    await input('#new-client-form input[name="contactName"]', "Nested Contact"); await input('#new-client-form input[name="email"]', "nested@example.test");
    await click('[form="new-client-form"]'); await click('[form="new-client-form"]'); await settle();
    expect(element<HTMLInputElement>(".project-title-field input").value).toBe("Nested project");
    expect(element(".project-client-trigger").textContent).toContain("Nested Contact");
    await click(submit); await settle(); await settle();
    await click('[data-project-id="studio-a:project-new-1"] a'); await settle();
    expect(element(".project-context-row > a").getAttribute("href")).toContain("studio-a%3Aclient-new-1");
    await click(".project-context-row > a"); await waitFor(() => expect(element(".client-project-list").textContent).toContain("Nested project"));
  });
  // 기능 : 준비 완료가 같은 모달과 사용자가 선택한 닫기 초점을 유지하는지 확인한다.
  it("G21 batch preserves the preparation dialog and close focus", async () => {
    await navigate("/app/settings/profile"); await settle();
    await navigate("/app?create=project&keep=audit#origin");
    const dialog = element("dialog"); const close = element("dialog .dialog__close"); close.focus();
    await settle();
    expect(element("dialog")).toBe(dialog); expect(document.activeElement).toBe(close);
    expect(element<HTMLInputElement>(".project-title-field input").value).toBe("");
  });
  // 기능 : 실제 이동 직후 이전 화면의 제출과 닫기가 새 방문이나 저장 원본을 바꾸지 않는지 확인한다.
  it("G21 batch rejects stale submit and close before route cleanup", async () => {
    await click(".project-directory-heading a"); await settle(); await selectClient(); await input(".project-title-field input", "Stale project");
    const form = element("#new-project-form"); const close = element(".project-dialog .dialog__close");
    await act(async () => {
      await router.navigate("/app/projects?keep=new#visit", { state: { retained: "new" } });
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); close.click();
      await new Promise(resolve => setTimeout(resolve, 250));
    });
    expect(router.state.location.search).toBe("?keep=new"); expect(router.state.location.hash).toBe("#visit");
    expect(router.state.location.state).toEqual({ retained: "new" });
    await settle(); expect(document.querySelector('[data-project-id="studio-a:project-new-1"]')).toBeNull();
  });
  // 기능 : 떠난 방문의 요청이 실패를 소비하지 않고 새 방문의 첫 제출에서만 일회 오류를 내는지 확인한다.
  it("G21 batch aborts pending writes before cleanup without consuming failure", async () => {
    await choose('[aria-label="Project scenario"]', "write-error"); await click(".project-directory-heading a"); await settle();
    await selectClient(); await input(".project-title-field input", "Cancelled write"); await click(submit);
    await act(async () => { await router.navigate("/app/projects?visit=new"); await new Promise(resolve => setTimeout(resolve, 250)); });
    await settle(); await click(".project-directory-heading a"); await settle(); await selectClient(); await input(".project-title-field input", "Retry project");
    await click(submit); await settle();
    expect(element('#new-project-form [role="alert"]').textContent).toContain("Unable to create");
    await click(submit); await settle(); await settle();
    expect(element('[data-project-id="studio-a:project-new-1"]').textContent).toContain("Retry project");
  });
  // 기능 : 생성 모달 취소는 원래 query·hash·상태를 보존한다.
  it("preserves navigation context when cancelling from either entry", async () => {
    for (const path of ["/app/projects?keep=1#board", "/app/clients/studio-a%3Aclient-doe?keep=1#projects"]) {
      await act(async () => router.navigate(path, { state: { retained: true } })); await settle();
      await click(path.includes("/clients/") ? '[aria-label="Add project"]' : ".project-directory-heading a"); await settle();
      await click(".project-dialog .dialog__close");
      expect(window.location.pathname + window.location.search + window.location.hash).toBe(path);
      expect(router.state.location.state).toEqual({ retained: true });
    }
  });
  // 기능 : 조합 Enter/Escape를 차단하고 고객 하위 폼을 다녀온 뒤 정상 제출한다.
  it("guards composing keys and clears composition on the nested client transition", async () => {
    await click(".project-directory-heading a"); await settle(); await input(".project-title-field input", "Composing title");
    await act(async () => element(".project-title-field input").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
    expect((await key("Escape")).defaultPrevented).toBe(true); expect((await key("Enter")).defaultPrevented).toBe(true);
    await click(".project-client-trigger"); await click(".project-new-client"); await click(".client-dialog .dialog__close");
    await selectClient(); await click(submit); await settle(); await settle();
    expect(element('[data-project-id="studio-a:project-new-1"]').textContent).toContain("Composing title");
  });
  // 기능 : 필수 오류는 수정할 입력과 연결되고 해당 제어로 초점이 이동한다.
  it("focuses and describes invalid title and client controls", async () => {
    await click(".project-directory-heading a"); await settle(); await click(submit); await settle();
    const title = element<HTMLInputElement>(".project-title-field input");
    expect(document.activeElement).toBe(title); expect(title.getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById(title.getAttribute("aria-describedby") ?? "")?.textContent).toContain("title");
    await input(".project-title-field input", "Title"); await click(submit); await settle();
    const client = element(".project-client-trigger"); expect(document.activeElement).toBe(client);
    expect(client.getAttribute("aria-invalid")).toBe("true");
  });
  // 기능 : 고객 고정 생성 결과를 같은 고객·목록에 표시하고 과거 성공 안내를 재생하지 않는다.
  it("creates from the fixed client and does not replay success on history return", async () => {
    await navigate("/app/clients/studio-a%3Aclient-doe"); await settle(); await click('[aria-label="Add project"]'); await settle();
    expect(document.querySelector(".project-client-trigger")).toBeNull();
    await input(".project-title-field input", "Client project"); await click(submit); await click(submit); await settle(); await settle();
    expect(element("h1").textContent).toBe("Client project"); expect(element(".project-context-row").textContent).toContain("Doe Company");
    expect(element(".client-notice").textContent).toContain("Project created successfully");
    await navigate("/app/clients/studio-a%3Aclient-doe"); await waitFor(() => { expect(element(".client-project-list").textContent).toContain("Client project"); });
    await act(async () => router.navigate(-1)); await settle(); expect(document.querySelector(".client-notice")).toBeNull();
  });
  // 기능 : 열 생성의 단계·샘플 안내와 저장 실패 재시도는 한 프로젝트만 남긴다.
  it("retries a column creation once while preserving sample selection and title", async () => {
    await choose('[aria-label="Project scenario"]', "write-error"); await click('[aria-label="New project in In Progress"]'); await settle();
    await selectClient(1); expect(element(".project-sample-note").textContent).toContain("automatically");
    await input(".project-title-field input", "Column project"); await click(submit); await settle();
    expect(element('#new-project-form [role="alert"]').textContent).toContain("preserved");
    await click(submit); await click(submit); await settle(); await settle();
    expect(element('.project-column[aria-label="In Progress"] [data-project-id="studio-a:project-new-1"]').textContent).toContain("Column project");
    expect(document.querySelectorAll('[data-project-id="studio-a:project-new-1"]')).toHaveLength(1);
  });
  // 기능 : 같은 URL의 새 이력에서 이전 생성 요청과 제목 초안을 폐기한다.
  it("cancels a delayed creation when its route entry is replaced", async () => {
    await choose('[aria-label="Project scenario"]', "slow"); await click(".project-directory-heading a"); await settle(1700);
    await selectClient(); await input(".project-title-field input", "Aborted project"); await click(submit);
    await navigate("/app/projects?create=project&visit=2"); await settle(1700);
    expect(element<HTMLInputElement>(".project-title-field input").value).toBe("");
    await click(".project-dialog .dialog__close"); await settle(1700); expect(document.querySelector('[data-project-id="studio-a:project-new-1"]')).toBeNull();
  }, 12000);
});
