import { act } from "react";
import { describe, expect, it } from "vitest";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";

const path = "/app/projects/studio-a%3Ateam-project-2";
const { element, navigate, click, choose, input, settle, waitFor } = setupPreviewApp(path, true);
// 기능 : 상세 탭의 실제 버튼을 눌러 화면 전환을 검증한다.
async function tab(name: string) { await act(async () => Array.from(document.querySelectorAll<HTMLButtonElement>('[aria-label="Project sections"] button')).find(button => button.textContent === name)!.click()); }
// 기능 : 조합 키가 편집 종료로 전파되는지 확인한다.
async function compositionEscape(selector: string) { await act(async () => { const node = element(selector); node.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); node.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", isComposing: true, bubbles: true, cancelable: true })); }); }
// 기능 : 실제 저장 완료 화면이 나타날 때까지 React 비동기 작업을 확인한다.
async function saved(name?: string) { await settle(); await waitFor(() => { expect(element(".project-updated-notice").textContent).toContain("successfully updated"); if (name) expect(element(".project-title-row h1").textContent).toBe(name); }); }
// 기능 : 상세 저장과 URL·입력 수명의 경계를 실제 앱 저장소로 검증한다.
describe("G24 project detail entry", () => {
  // 기능 : 메뉴 별칭은 같은 객체를 읽고 ID의 대소문자·없는 객체·조회 오류를 구분한다.
  it("keeps encoded project identity through aliases and separates missing objects from read errors", async () => {
    const alias = "/APP/PROJECTS/studio-a%3Ateam-project-2/"; await act(async () => router.navigate(`${alias}?tab=Settings&source=client#keep`, { state: { retained: "source" } })); await settle();
    expect(element<HTMLInputElement>('[aria-label="Project Title"]').value).toBe("Design Project with Doe Studio"); expect(document.title).toContain("Projects"); await tab("Overview"); expect(router.state.location.pathname).toBe(alias); expect(router.state.location.hash).toBe("#keep"); expect(router.state.location.state).toEqual({ retained: "source" });
    await navigate("/app/projects/studio-a%3ATeam-project-2"); await settle(); expect(element(".clients-read-state h1").textContent).toBe("Project unavailable");
    await choose('[aria-label="Project scenario"]', "read-error"); expect(element<HTMLSelectElement>('[aria-label="Project scenario"]').value).toBe("read-error"); await waitFor(() => { expect(document.querySelector(".clients-read-state h1")?.textContent).toBe("Projects unavailable"); }); await click('.clients-read-state[role="alert"] button'); await settle(); expect(element(".clients-read-state h1").textContent).toBe("Project unavailable"); await navigate(path); await settle(); expect(element(".project-title-row h1").textContent).toBe("Design Project with Doe Studio");
  });
  // 기능 : 시나리오 변경은 보존된 이름 초안 밖의 초점을 빼앗지 않는다.
  it("preserves external focus across a scenario change while renaming", async () => {
    await click('[aria-label="Edit project name"]'); await input('[aria-label="Project name"]', "Preserved draft"); const outside = element(".project-context-row > a"); outside.focus(); await choose('[aria-label="Project scenario"]', "write-error"); await settle(); expect(document.activeElement).toBe(outside); expect(element<HTMLInputElement>('[aria-label="Project name"]').value).toBe("Preserved draft");
  });
  // 기능 : 이전 저장 안내의 닫기가 이후 이름 저장 안내를 닫지 않는다.
  it("rejects an old update notice dismissal after another rename", async () => {
    await click('[aria-label="Edit project name"]'); await input('[aria-label="Project name"]', "First update"); await click(".project-name-editor .client-primary"); await saved(); const old = element('[aria-label="Dismiss project update"]'); const property = Object.keys(old).find(key => key.startsWith("__reactProps$"))!; const dismiss = (old as unknown as Record<string, { onClick: () => void }>)[property]!.onClick;
    await click('[aria-label="Edit project name"]'); await input('[aria-label="Project name"]', "Second update"); await click(".project-name-editor .client-primary"); await saved(); await act(async () => dismiss()); expect(element(".project-updated-notice").textContent).toContain("successfully updated"); await click('[aria-label="Dismiss project update"]'); expect(document.querySelector(".project-updated-notice")).toBeNull();
  });
  // 기능 : 조합 종료 직후 Enter와 이전 Cancel이 새 이름 초안을 확정하거나 폐기하지 않는다.
  it("isolates reopened name editors and consecutive composition events", async () => {
    await click('[aria-label="Edit project name"]'); const oldCancel = element('[aria-label="Cancel project name edit"]');
    const property = Object.keys(oldCancel).find(key => key.startsWith("__reactProps$"))!; const callback = (oldCancel as unknown as Record<string, { onClick: () => void }>)[property]!.onClick;
    await click('[aria-label="Cancel project name edit"]'); await click('[aria-label="Edit project name"]'); await input('[aria-label="Project name"]', "New edit"); await act(async () => callback()); expect(element<HTMLInputElement>('[aria-label="Project name"]').value).toBe("New edit");
    await act(async () => { const box = element('[aria-label="Project name"]'); box.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); box.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); const event = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }); box.dispatchEvent(event); expect(event.defaultPrevented).toBe(true); element(".project-name-editor").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); box.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); });
    await settle(); expect(document.querySelector(".project-updated-notice")).toBeNull();
    await act(async () => element('[aria-label="Project name"]').dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }))); await click(".project-name-editor .client-primary"); await saved("New edit");
  });
  // 기능 : 설정 실패 안내는 외부 초점을 보존하고 입력을 유지한 채 재시도한다.
  it("preserves external focus and settings inputs on write failure", async () => {
    await choose('[aria-label="Project scenario"]', "write-error"); await settle(); await tab("Settings"); await input('[aria-label="Hourly Rate"]', "42.50"); await click(".project-settings-card .client-primary"); const outside = element(".project-context-row > a"); outside.focus(); await settle();
    expect(element('.project-settings-card [role="alert"]').textContent).toContain("preserved"); expect(document.activeElement).toBe(outside); expect(element<HTMLInputElement>('[aria-label="Hourly Rate"]').value).toBe("42.50"); await click(".project-settings-card .client-primary"); await saved();
  });
  // 기능 : 새 방문과 범위 교체 직후 이전 안내·작업 진입은 새 화면에 남지 않는다.
  it("guards local notices and linked task entry across navigation", async () => {
    const email = element(".project-activity .client-pill"); await act(async () => { void router.navigate(`${path}?visit=notice`); email.click(); }); expect(document.querySelector(".dialog")).toBeNull();
    await click(".project-activity .client-pill"); expect(element(".dialog").textContent).toContain("Send Email"); await choose('[aria-label="Project scenario"]', "write-error"); expect(document.querySelector(".dialog")).toBeNull(); await settle();
    await tab("Time Tracking"); const task = element(".project-time-task"); await act(async () => { void router.navigate(`${path}?tab=Overview&visit=task#keep`); task.click(); }); expect(router.state.location.search).toBe("?tab=Overview&visit=task"); expect(router.state.location.hash).toBe("#keep");
  });
  // 기능 : 취소 직후 정리 전 이전 이름 제출이 저장하거나 다음 편집 초안을 닫지 못한다.
  it("rejects a cancelled name submission before cleanup", async () => {
    await click('[aria-label="Edit project name"]'); await input('[aria-label="Project name"]', "Cancelled rename"); const form = element(".project-name-editor");
    await act(async () => { element('[aria-label="Cancel project name edit"]').click(); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await new Promise(resolve => setTimeout(resolve, 250)); }); await settle();
    expect(element(".project-title-row h1").textContent).toBe("Design Project with Doe Studio"); expect(document.querySelector(".project-updated-notice")).toBeNull();
  });
  // 기능 : 이름 편집 종료의 예약 초점이 사용자가 선택한 고객 링크를 빼앗지 않는다.
  it("preserves external focus when cancelling a name edit", async () => {
    await click('[aria-label="Edit project name"]'); const outside = element(".project-context-row > a");
    await act(async () => { element('[aria-label="Cancel project name edit"]').click(); outside.focus(); }); await settle(40); expect(document.activeElement).toBe(outside);
  });
  // 기능 : 실제 이동 직후 이전 탭과 설정 취소가 새 URL을 덮지 않는다.
  it("rejects stale tab and settings cancel after real navigation", async () => {
    const oldTab = element('[aria-label="Project sections"] button:last-child');
    await act(async () => { void router.navigate(`${path}?visit=next#keep`, { state: { marker: "next" } }); oldTab.click(); });
    expect(router.state.location.search).toBe("?visit=next"); expect(router.state.location.hash).toBe("#keep"); expect(router.state.location.state).toEqual({ marker: "next" });
    await tab("Settings"); const cancel = element(".project-settings-card .project-edit-cancel");
    await act(async () => { void router.navigate(`${path}?tab=Team&visit=after`); cancel.click(); }); expect(router.state.location.search).toBe("?tab=Team&visit=after");
  });
  // 기능 : 탭은 외부 복귀 문맥을 보존하고 현재 탭 재선택은 초안을 유지한다.
  it("preserves route context and the current settings draft", async () => {
    await act(async () => router.navigate(`${path}?source=client#project`, { state: { returnTo: "/app/clients" } })); await tab("Settings");
    expect(router.state.location.hash).toBe("#project"); expect(router.state.location.state).toEqual({ returnTo: "/app/clients" }); expect(router.state.location.search).toContain("source=client");
    await input('[aria-label="Project Title"]', "Draft kept"); const entry = router.state.location.key; await tab("Settings"); expect(router.state.location.key).toBe(entry); expect(element<HTMLInputElement>('[aria-label="Project Title"]').value).toBe("Draft kept");
    await tab("Team"); expect(element(".project-members").textContent).toContain("Alex"); await act(async () => router.navigate(-1)); expect(element<HTMLInputElement>('[aria-label="Project Title"]').value).toBe("Design Project with Doe Studio");
  });
  // 기능 : 이름 조합 취소는 폼을 유지하고 버튼 취소 뒤 재편집은 저장할 수 있다.
  it("keeps composing names open and resets composition after cancellation", async () => {
    await click('[aria-label="Edit project name"]'); await compositionEscape('[aria-label="Project name"]'); expect(document.querySelector(".project-name-editor")).not.toBeNull();
    await click('[aria-label="Cancel project name edit"]'); await click('[aria-label="Edit project name"]'); await input('[aria-label="Project name"]', "Renamed cleaning"); await click(".project-name-editor .client-primary"); await saved("Renamed cleaning");
    expect(element(".project-title-row h1").textContent).toBe("Renamed cleaning"); await waitFor(() => expect(element(".project-activity").textContent).toContain("Design Project with Doe"));
    await navigate(`${path}?visit=2`); expect(document.querySelector(".project-updated-notice")).toBeNull();
    await navigate("/app/projects?view=list"); await settle(); expect(element('[data-project-id="studio-a:team-project-2"]').textContent).toContain("Renamed cleaning");
  }, 10000);
  // 기능 : 이름 검증 오류는 해당 입력과 연결되고 수정 후 재시도가 가능하다.
  it("focuses and describes an invalid project name", async () => {
    await click('[aria-label="Edit project name"]'); await input('[aria-label="Project name"]', "   "); await click(".project-name-editor .client-primary"); await settle();
    const field = element<HTMLInputElement>('[aria-label="Project name"]'); expect(field.getAttribute("aria-invalid")).toBe("true"); expect(document.activeElement).toBe(field); expect(document.getElementById(field.getAttribute("aria-describedby")!)?.textContent).toContain("1–200");
    await input('[aria-label="Project name"]', "Valid name"); await click(".project-name-editor .client-primary"); await saved();
  });
  // 기능 : 설정 조합 Esc와 기간 검증은 초안을 버리지 않으며 오류 입력에 초점을 둔다.
  it("keeps composing settings and identifies the invalid date", async () => {
    await tab("Settings"); await compositionEscape('[aria-label="Project Title"]'); expect(document.querySelector(".project-settings-layout")).not.toBeNull();
    await act(async () => element('[aria-label="Project Title"]').dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })));
    await input('[aria-label="End Date"]', "2024-02-01"); await click(".project-settings-card .client-primary"); await settle(); const field = element<HTMLInputElement>('[aria-label="End Date"]');
    expect(field.getAttribute("aria-invalid")).toBe("true"); expect(document.activeElement).toBe(field); expect(document.getElementById(field.getAttribute("aria-describedby")!)?.textContent).toContain("on or after"); expect(router.state.location.search).toContain("Settings");
  });
  // 기능 : 설정 전체 저장·종료일 지우기·재진입과 과거 시간기록 불변을 확인한다.
  it("saves the whole settings draft without repricing historical time", async () => {
    await tab("Time Tracking"); const timeBefore = element(".project-time-entries").textContent; await tab("Settings"); await input('[aria-label="Project Title"]', "Cleaning plan"); await input('[aria-label="Hourly Rate"]', "35.75"); await input('[aria-label="End Date"]', "2024-02-21"); await click('[aria-label="Send my client auto-reminders"]');
    await act(async () => { const node = element<HTMLTextAreaElement>('[aria-label="Description"]'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(node, "**Weekly** cleaning"); node.dispatchEvent(new Event("input", { bubbles: true })); });
    await click(".project-settings-card .client-primary"); await saved("Cleaning plan"); expect(element(".project-title-row h1").textContent).toBe("Cleaning plan");
    await tab("Settings"); expect(document.querySelector(".project-updated-notice")).toBeNull(); expect(element<HTMLInputElement>('[aria-label="Hourly Rate"]').value).toBe("35.75"); expect(element<HTMLInputElement>('[aria-label="End Date"]').value).toBe("2024-02-21"); expect(element<HTMLInputElement>('[aria-label="Send my client auto-reminders"]').checked).toBe(false); expect(element<HTMLTextAreaElement>('[aria-label="Description"]').value).toBe("**Weekly** cleaning");
    element('[aria-label="Clear end date"]').focus(); await click('[aria-label="Clear end date"]'); expect(document.activeElement).toBe(element('[aria-label="End Date"]')); await click(".project-settings-card .client-primary"); await saved(); await tab("Settings"); expect(element<HTMLInputElement>('[aria-label="End Date"]').value).toBe(""); await tab("Time Tracking"); expect(element(".project-time-entries").textContent).toBe(timeBefore); expect(element(".project-time-totals").textContent).toContain("$20.04");
    await act(async () => router.navigate(-2)); expect(document.querySelector(".project-updated-notice")).toBeNull();
  }, 12000);
  // 기능 : 지연 저장 중 이탈은 설정을 갱신하지 않고 기존 값으로 다시 진입한다.
  it("aborts a pending settings save when the detail entry changes", async () => {
    await choose('[aria-label="Project scenario"]', "slow"); await settle(1700); await tab("Settings"); await input('[aria-label="Project Title"]', "Aborted settings"); await click(".project-settings-card .client-primary"); await navigate(`${path}?tab=Settings&visit=2`); await settle(3300);
    expect(element<HTMLInputElement>('[aria-label="Project Title"]').value).toBe("Design Project with Doe Studio"); expect(document.querySelector(".project-updated-notice")).toBeNull();
  }, 12000);
  // 기능 : 이름 동시 변경으로 낡은 설정이 덮어쓰지 못하며 새 값 불러오기와 저장 실패 재시도를 제공한다.
  it("recovers stale settings and retries a failed atomic save", async () => {
    await tab("Settings"); await input('[aria-label="Project Title"]', "Stale draft"); await click('[aria-label="Edit project name"]'); await input('[aria-label="Project name"]', "Newer title"); await click(".project-name-editor .client-primary"); await saved("Newer title");
    await click(".project-settings-card .client-primary"); await settle(); expect(element('.project-settings-card [role="alert"]').textContent).toContain("changed"); expect(element<HTMLInputElement>('[aria-label="Project Title"]').value).toBe("Stale draft"); element('.project-settings-card [role="alert"] button').focus(); await click('.project-settings-card [role="alert"] button'); expect(element<HTMLInputElement>('[aria-label="Project Title"]').value).toBe("Newer title"); expect(document.activeElement).toBe(element('[aria-label="Project Title"]'));
    await input('[aria-label="Hourly Rate"]', "-1"); await click(".project-settings-card .client-primary"); expect(element('[aria-label="Hourly Rate"]').getAttribute("aria-invalid")).toBe("true"); await input('[aria-label="Hourly Rate"]', "21.50");
    await choose('[aria-label="Project scenario"]', "write-error"); await settle(); await click(".project-settings-card .client-primary"); await waitFor(() => { expect(element('.project-settings-card [role="alert"]').textContent).toContain("preserved"); }); expect(element<HTMLInputElement>('[aria-label="Hourly Rate"]').value).toBe("21.50");
    await click(".project-settings-card .client-primary"); await saved(); await tab("Settings"); expect(element<HTMLInputElement>('[aria-label="Hourly Rate"]').value).toBe("21.50");
  }, 12000);
});
