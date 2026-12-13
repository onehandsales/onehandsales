import { act } from "react";
import { describe, expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "@/app/router/router";

const { element, navigate, click, choose, input, settle, waitFor } = setupPreviewApp("/app/projects", true);
const doe = '[data-project-id="studio-a:team-project-2"]';
// 기능 : 보드 카드의 실제 메뉴로 태그 편집을 연다.
async function openTags(card = doe) { await click(`${card} .project-actions-trigger`); await act(async () => document.querySelector<HTMLButtonElement>('[role="menuitem"]')!.click()); }
// 기능 : 입력에 실제 키 이벤트를 전달하고 기본 동작 차단 여부를 반환한다.
async function key(selector: string, value: string, composing = false) { const event = new KeyboardEvent("keydown", { key: value, isComposing: composing, bubbles: true, cancelable: true }); await act(async () => element(selector).dispatchEvent(event)); return event; }
// 기능 : 단계·태그의 저장 연결과 실패·조합·이탈 경계를 검증한다.
describe("G23 stages and tags", () => {
  // 기능 : 단계 메뉴의 같은 틱 연속 토글도 마지막 닫기·열기 의도를 반영한다.
  it("G23 extra review honors consecutive stage menu toggles", async () => {
    await navigate("/app/projects/studio-a%3Ateam-project-2"); await settle(); const trigger = element<HTMLButtonElement>(".project-stage-control > button");
    await act(async () => { trigger.click(); trigger.click(); });
    expect(document.querySelector(".project-stage-menu")).toBeNull(); expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await act(async () => { trigger.click(); trigger.click(); trigger.click(); });
    expect(document.querySelector(".project-stage-menu")).not.toBeNull(); await click('[role="menuitemradio"]:nth-child(2)'); await settle(); await settle();
    expect(trigger.textContent).toContain("Proposal Sent");
  });
  // 기능 : 현재 실패의 명시적 재시도는 단계와 보드에서 정상 저장하며 연속 클릭은 한 번만 처리한다.
  it("G23 extra review allows current stage and board retries", async () => {
    await navigate("/app/projects/studio-a%3Ateam-project-2"); await settle(); await choose('[aria-label="Project scenario"]', "write-error");
    await click(".project-stage-control > button"); await click('[role="menuitemradio"]:nth-child(2)'); await settle();
    await act(async () => { const retry = element<HTMLButtonElement>(".project-stage-feedback button"); retry.click(); retry.click(); }); await settle(); await settle();
    expect(element(".project-stage-control > button").textContent).toContain("Proposal Sent");
    await navigate("/app/projects"); await settle(); await choose('[aria-label="Project scenario"]', "normal"); await choose('[aria-label="Project scenario"]', "write-error"); await settle();
    // 기능 : 보드 재시도의 실제 저장 결과를 확인하도록 드래그 전달 값만 대체한다.
    function drag(selector: string, type: string) { const event = new Event(type, { bubbles: true, cancelable: true }); Object.defineProperty(event, "dataTransfer", { value: { setData() {}, effectAllowed: "", dropEffect: "" } }); element(selector).dispatchEvent(event); }
    await act(async () => { drag(doe, "dragstart"); drag('.project-column[aria-label="Contract Signed"]', "drop"); }); await settle();
    await act(async () => { const retry = element<HTMLButtonElement>(".project-move-feedback button"); retry.click(); retry.click(); }); await settle(); await settle();
    expect(element(doe).closest("section")?.getAttribute("aria-label")).toBe("Contract Signed");
  });
  // 기능 : 실패한 단계의 이전 재시도가 이후 사용자의 새 단계 선택을 덮지 못하게 한다.
  it("G23 extra review rejects an old stage retry after a newer choice", async () => {
    await navigate("/app/projects/studio-a%3Ateam-project-2"); await settle(); await choose('[aria-label="Project scenario"]', "write-error");
    await click(".project-stage-control > button"); await click('[role="menuitemradio"]:nth-child(2)'); await settle();
    const retry = element(".project-stage-feedback button");
    const props = Object.keys(retry).find(key => key.startsWith("__reactProps$"))!;
    const oldRetry = (retry as unknown as Record<string, { onClick: () => void }>)[props]!.onClick;
    await click(".project-stage-control > button");
    await act(async () => { element<HTMLButtonElement>('[role="menuitemradio"]:nth-child(3)').click(); oldRetry(); });
    await settle(); await settle(); expect(element(".project-stage-control > button").textContent).toContain("Contract Signed");
  });
  // 기능 : 실패한 보드 이동의 이전 재시도가 다른 열로의 새 드롭을 덮지 못하게 한다.
  it("G23 extra review rejects an old board retry after a newer drop", async () => {
    await choose('[aria-label="Project scenario"]', "write-error"); await settle();
    // 기능 : 저장 결과를 검증하기 위해 DataTransfer만 메모리에서 대체한다.
    function drag(selector: string, type: string) { const event = new Event(type, { bubbles: true, cancelable: true }); Object.defineProperty(event, "dataTransfer", { value: { setData() {}, effectAllowed: "", dropEffect: "" } }); element(selector).dispatchEvent(event); }
    await act(async () => { drag(doe, "dragstart"); drag('.project-column[aria-label="Proposal Sent"]', "drop"); }); await settle();
    const retry = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(button => button.textContent === "Retry move")!;
    const props = Object.keys(retry).find(key => key.startsWith("__reactProps$"))!;
    const oldRetry = (retry as unknown as Record<string, { onClick: () => void }>)[props]!.onClick;
    await act(async () => { drag(doe, "dragstart"); drag('.project-column[aria-label="Contract Signed"]', "drop"); oldRetry(); });
    await settle(); await settle(); expect(element(doe).closest("section")?.getAttribute("aria-label")).toBe("Contract Signed");
  });
  // 기능 : 취소한 추가·이름 편집의 입력 이벤트가 다시 연 편집 초안을 덮지 못하게 한다.
  it("G23 extra review isolates reopened tag editor input", async () => {
    await openTags(); await click(".project-tags-body > button");
    const box = element('[role="combobox"]'); const props = Object.keys(box).find(key => key.startsWith("__reactProps$"))!;
    const oldChange = (box as unknown as Record<string, { onChange: (event: { currentTarget: { value: string } }) => void }>)[props]!.onChange;
    await key('[role="combobox"]', "Escape"); await click(".project-tags-body > button"); await input('[role="combobox"]', "Fresh tag");
    await act(async () => oldChange({ currentTarget: { value: "Old input" } })); expect(element<HTMLInputElement>('[role="combobox"]').value).toBe("Fresh tag");
    await click(".dialog__close"); await openTags('[data-project-id="studio-a:team-project-1"]'); await click(".project-linked-tags > button"); await click('[aria-label="Rename tag Sample"]');
    const name = element(".project-tag-rename input"); const nameProps = Object.keys(name).find(key => key.startsWith("__reactProps$"))!;
    const oldName = (name as unknown as Record<string, { onChange: (event: { currentTarget: { value: string } }) => void }>)[nameProps]!.onChange;
    await click('.project-tag-rename button[type="button"]'); await click('[aria-label="Rename tag Sample"]'); await input(".project-tag-rename input", "Fresh name");
    await act(async () => oldName({ currentTarget: { value: "Old name" } })); expect(element<HTMLInputElement>(".project-tag-rename input").value).toBe("Fresh name");
    await click(".project-tag-rename .client-primary"); await settle(); await settle(); expect(element(".project-linked-tags").textContent).toContain("Fresh name");
  });
  // 기능 : 연속 조합 종료와 새 조합의 Enter는 저장하지 않고 명시적 선택만 태그를 연결한다.
  it("guards immediate composition end Enter and preserves focus after saving a tag", async () => {
    await openTags(); await click(".project-tags-body > button"); await input('[role="combobox"]', "Composed tag");
    await act(async () => { const box = element('[role="combobox"]'); box.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); box.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); const event = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }); box.dispatchEvent(event); expect(event.defaultPrevented).toBe(true); box.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); });
    expect((await key('[role="combobox"]', "Enter")).defaultPrevented).toBe(true);
    await act(async () => element('[role="combobox"]').dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })));
    await click(".project-tag-create"); const close = element(".dialog__close"); close.focus(); await settle(); await settle(); expect(element(".project-linked-tags").textContent).toContain("Composed tag"); expect(document.activeElement).toBe(close);
  });
  // 기능 : 범위 교체 직후의 오래된 이동과 취소를 차단하고 새 범위의 편집을 다시 연다.
  it("rejects a pre-cleanup scenario move and closes old editing state", async () => {
    await click(`${doe} .project-keyboard-move`); await choose('[aria-label="Stage"]', "In Review"); const form = element("#project-move-form");
    await act(async () => { const scenario = element('[aria-label="Project scenario"]') as HTMLSelectElement; scenario.value = "write-error"; scenario.dispatchEvent(new Event("change", { bubbles: true })); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); }); await settle();
    expect(document.querySelector("#project-move-form")).toBeNull(); expect(element(doe).closest("section")?.getAttribute("aria-label")).toBe("New Lead");
    await click(`${doe} .project-keyboard-move`); await choose('[aria-label="Stage"]', "In Review"); await click('[form="project-move-form"]'); await settle(); expect(element('#project-move-form [role="alert"]').textContent).toBeTruthy();
  });
  // 기능 : 닫기 직후 이전 이동 제출이 저장되지 않으며 새 창에서는 정상 재시도한다.
  it("rejects a move submitted after closing the dialog", async () => {
    await click(`${doe} .project-keyboard-move`); await choose('[aria-label="Stage"]', "In Review"); const form = element("#project-move-form");
    await act(async () => { element(".dialog__close").click(); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await new Promise(resolve => setTimeout(resolve, 250)); }); await settle();
    expect(element(doe).closest("section")?.getAttribute("aria-label")).toBe("New Lead");
  });
  // 기능 : Escape로 닫은 단계 메뉴의 이전 선택이 현재 단계나 외부 초점을 바꾸지 않는다.
  it("rejects a closed stage option and preserves external focus", async () => {
    await navigate("/app/projects/studio-a%3Ateam-project-2"); await settle(); await click(".project-stage-control > button");
    const option = element('[role="menuitemradio"]:nth-child(3)'); const outside = element(".project-context-row > a");
    await act(async () => { option.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); outside.focus(); option.click(); await new Promise(resolve => setTimeout(resolve, 250)); }); await settle();
    expect(element(".project-stage-control > button").textContent).toContain("New Lead"); expect(document.activeElement).toBe(outside);
  });
  // 기능 : 취소한 태그 입력과 새 방문 전의 이전 선택이 저장 원본을 변경하지 않는다.
  it("rejects a cancelled tag editor and a pre-cleanup route submission", async () => {
    await openTags(); await click(".project-tags-body > button"); await input('[role="combobox"]', "Cancelled tag"); const create = element(".project-tag-create");
    await act(async () => { element('[role="combobox"]').dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); create.click(); await new Promise(resolve => setTimeout(resolve, 250)); }); await settle();
    expect(element(".project-tags-body").textContent).not.toContain("Cancelled tag"); await click(".dialog__close");
    await click(`${doe} .project-keyboard-move`); await choose('[aria-label="Stage"]', "In Review"); const form = element("#project-move-form");
    await act(async () => { void router.navigate("/app/projects?visit=next"); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await new Promise(resolve => setTimeout(resolve, 250)); }); await settle();
    expect(element(doe).closest("section")?.getAttribute("aria-label")).toBe("New Lead");
  });
  // 기능 : 태그 조합 Escape는 편집을 닫지 않고 확정 이후 정상 추가가 가능하다.
  it("keeps tag composition open and commits only after confirmation", async () => {
    await openTags(); await click(".project-tags-body > button"); await input('[role="combobox"]', "Cleaning");
    await act(async () => element('[role="combobox"]').dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
    expect((await key('[role="combobox"]', "Escape", true)).defaultPrevented).toBe(true); expect(document.querySelector('[role="combobox"]')).not.toBeNull();
    await act(async () => element('[role="combobox"]').dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })));
    await key('[role="combobox"]', "Enter"); await settle(); await settle(); expect(element(".project-linked-tags").textContent).toContain("Cleaning");
    await click(".project-tags-dialog .dialog__close"); expect(element(doe).textContent).toContain("Cleaning");
  });
  // 기능 : 완전 일치 태그가 부분 일치 후보 뒤에 있어도 Enter로 정확한 ID를 연결한다.
  it("selects the exact tag instead of the first partial match", async () => {
    await openTags(); await click(".project-tags-body > button"); await input('[role="combobox"]', "Sam"); await key('[role="combobox"]', "Enter"); await settle(); await settle(); await click(".project-tags-dialog .dialog__close");
    await openTags('[data-project-id="studio-a:team-project-3"]'); await click(".project-tags-body > button"); await input('[role="combobox"]', "  sam  "); await key('[role="combobox"]', "Enter"); await settle(); await settle();
    expect(element(".project-linked-tags .project-tag").textContent).toBe("Sam");
  });
  // 기능 : 같은 경로의 새 이력은 태그 모달과 지연 저장을 폐기한다.
  it("discards pending tags when the board entry changes", async () => {
    await choose('[aria-label="Project scenario"]', "slow"); await settle(1700); await openTags(); await click(".project-tags-body > button"); await input('[role="combobox"]', "Aborted tag"); await click(".project-tag-create");
    await navigate("/app/projects?visit=2"); expect(document.querySelector(".project-tags-dialog")).toBeNull(); await settle(3300); expect(element(doe).textContent).not.toContain("Aborted tag");
  }, 12000);
  // 기능 : 실패한 키보드 이동은 배치를 유지하고 재시도 후 양쪽 열과 같은 열 순서를 갱신한다.
  it("retries a keyboard move and reorders within the destination stage", async () => {
    await choose('[aria-label="Project scenario"]', "write-error"); await settle(); await click(`${doe} .project-keyboard-move`); await choose('[aria-label="Stage"]', "In Progress"); await choose('[aria-label="Position"]', "studio-a:team-project-1"); await click('[form="project-move-form"]'); await waitFor(() => { expect(element('#project-move-form [role="alert"]').textContent).toBeTruthy(); });
    expect(element(doe).closest("section")?.getAttribute("aria-label")).toBe("New Lead");
    await click('[form="project-move-form"]'); await settle(); await settle();
    expect(Array.from(document.querySelectorAll<HTMLElement>('.project-column[aria-label="In Progress"] [data-project-id]'), node => node.dataset.projectId)).toEqual(["studio-a:team-project-2", "studio-a:team-project-1"]);
    expect(element('.project-column[aria-label="New Lead"] .project-column-heading > span').textContent).toBe("1");
  });
  // 기능 : 드래그 취소와 드롭은 같은 카드 ID·태그·양쪽 건수를 보존하며 저장한다.
  it("cancels a drag and then drops the same card into another stage", async () => {
    const card = '[data-project-id="studio-a:team-project-1"]';
    // 기능 : jsdom에 없는 DataTransfer만 대체해 실제 React 드래그 처리기를 호출한다.
    async function drag(selector: string, type: string) { const event = new Event(type, { bubbles: true, cancelable: true }); Object.defineProperty(event, "dataTransfer", { value: { setData() {}, effectAllowed: "", dropEffect: "" } }); await act(async () => element(selector).dispatchEvent(event)); }
    await drag(card, "dragstart"); await key(".project-board", "Escape"); await drag('.project-column[aria-label="Contract Signed"]', "drop"); await settle(); expect(element(card).closest("section")?.getAttribute("aria-label")).toBe("In Progress");
    const outside = element(".project-filter"); outside.focus(); await drag(card, "dragstart"); await drag('.project-column[aria-label="Contract Signed"]', "drop"); await settle(); await settle();
    expect(element(card).closest("section")?.getAttribute("aria-label")).toBe("Contract Signed"); expect(element(card).textContent).toContain("Sample"); expect(document.activeElement).toBe(outside); expect(element('.project-column[aria-label="In Progress"] .project-column-heading > span').textContent).toBe("0");
  });
  // 기능 : 태그 이름 오류의 초안·연결을 보존하고 수정 저장과 연결 해제를 검증한다.
  it("preserves invalid rename input and then saves and unlinks the tag", async () => {
    await openTags('[data-project-id="studio-a:team-project-1"]'); await click(".project-linked-tags > button"); await click('[aria-label="Rename tag Sample"]'); await input(".project-tag-rename input", " "); await click(".project-tag-rename .client-primary"); await settle();
    expect(element(".project-tag-rename input").getAttribute("aria-invalid")).toBe("true"); expect(element(".project-tags-body [role=alert]").textContent).toContain("1–60");
    await input(".project-tag-rename input", "Priority"); await click(".project-tag-rename .client-primary"); await settle(); await settle();
    await click('[aria-label="Remove tag Priority from project"]'); await settle(); await settle(); expect(document.querySelector(".project-linked-tags")).toBeNull();
    await click(".project-tags-body > button"); expect(element('[role="listbox"]').textContent).toContain("Priority");
  });
  // 기능 : 단계의 연속 선택은 마지막 의도만 저장하며 상세의 문서·금액은 그대로 둔다.
  it("keeps the latest stage choice and cancels a later choice on navigation", async () => {
    await navigate("/app/projects/studio-a%3Ateam-project-2"); await settle(); await choose('[aria-label="Project scenario"]', "slow");
    await click(".project-stage-control > button"); await click('[role="menuitemradio"]:nth-child(2)'); await click(".project-stage-control > button"); await click('[role="menuitemradio"]:nth-child(3)'); await settle(3300);
    expect(element(".project-stage-control > button").textContent).toContain("Contract Signed");
    await waitFor(() => expect(element(".project-overview-grid").textContent).toContain("No documents"));
    await click(".project-stage-control > button"); await click('[role="menuitemradio"]:nth-child(5)'); await navigate("/app/projects/studio-a%3Ateam-project-2?visit=2"); await settle(3300);
    expect(element(".project-stage-control > button").textContent).toContain("Contract Signed");
  }, 15000);
});
