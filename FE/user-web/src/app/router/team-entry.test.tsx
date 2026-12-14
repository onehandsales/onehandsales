import { act } from "react";
import { describe, expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

const { element, navigate, click, choose, input, settle } = setupPreviewApp("/app/settings/team", true);
const scenario = ".team-tools label:first-of-type select";
// 기능 : 실제 초대 폼에서 이메일·역할·프로젝트를 선택한다.
async function fillInvite(email = "new@example.test") {
  await input('#team-invite-form input[type="email"]', email);
  await choose("#team-invite-form select", "Collaborator");
  await click(".team-project-trigger"); await click(".team-project-options label:nth-of-type(2) input");
}
// 기능 : 해당 이메일의 행 메뉴에서 제거 확인을 연다.
async function remove(email: string) { await click(`[aria-label="Actions for ${email}"]`); await click('.team-row-menu [role="menuitem"]:last-child'); }
// 기능 : 실제 앱의 초대·제거·대시보드 연결을 같은 저장소로 검증한다.
describe("G17 team journeys", () => {
  // 기능 : 이전 모달의 실제 이벤트 함수를 보관해 닫기 이후 지연 실행을 재현한다.
  function captureClick(selector: string) {
    const control = element(selector);
    const key = Object.keys(control).find(value => value.startsWith("__reactProps"))!;
    return (Reflect.get(control, key) as { onClick: () => void }).onClick;
  }
  // 기능 : 닫힌 제거 모달의 제출은 다시 열린 다른 대상이나 기존 초대를 변경하지 않는다.
  it("G17 followup rejects removal from a closed dialog after reopening", async () => {
    await choose(".team-tools label:nth-of-type(2) select", "removing"); await settle();
    await remove("jon@example.test"); const oldRemove = captureClick(".team-danger");
    await click("dialog .dialog__close"); await remove("smith@example.test");
    await act(async () => { oldRemove(); }); await settle(); await settle();
    expect(document.querySelectorAll(".team-table tbody tr")).toHaveLength(5);
    expect(element(".team-remove-body p").textContent).toContain("smith@example.test");
    await click(".team-danger"); await settle(); await settle();
    expect(document.querySelector('[data-team-id="studio-a:invite-smith"]')).toBeNull();
    expect(element('[data-team-id="studio-a:invite-jon"]').textContent).toContain("Invite Pending");
  });
  // 기능 : 닫기 직후 정리 전 제출과 이전 닫기는 새 제거 모달에 영향을 주지 않는다.
  it("G17 followup rejects submission immediately after close and stale close after reopening", async () => {
    await choose(".team-tools label:nth-of-type(2) select", "removing"); await settle();
    await remove("jon@example.test"); const oldRemove = captureClick(".team-danger");
    const oldClose = captureClick("dialog .dialog__close");
    await act(async () => { oldClose(); oldRemove(); await new Promise(resolve => setTimeout(resolve, 450)); }); await settle();
    expect(document.querySelectorAll(".team-table tbody tr")).toHaveLength(5);
    await remove("smith@example.test"); await act(async () => { oldClose(); });
    expect(element(".team-remove-body p").textContent).toContain("smith@example.test");
    await click("dialog .dialog__close");
    expect(document.activeElement).toBe(element('[aria-label="Actions for smith@example.test"]'));
  });
  // 기능 : 초대 진입과 닫기는 무관한 검색·앵커·출발 상태를 보존한다.
  it("G17 batch preserves entry URL and state while opening and closing invitations", async () => {
    await act(async () => { await router.navigate("/app/settings/team?keep=audit#origin", { state: { source: "company", nested: { id: "Case-ID" } } }); });
    await click(".team-heading a");
    expect(router.state.location.hash).toBe("#origin");
    expect(router.state.location.state).toEqual({ source: "company", nested: { id: "Case-ID" } });
    await click("dialog .dialog__close");
    expect(router.state.location.search).toBe("?keep=audit");
    expect(router.state.location.hash).toBe("#origin");
    expect(router.state.location.state).toEqual({ source: "company", nested: { id: "Case-ID" } });
  });
  // 기능 : 렌더 정리 전 다른 방문에서 실행한 이전 폼은 초대를 생성하지 않는다.
  it("G17 batch rejects stale submission immediately after router navigation", async () => {
    await click(".team-heading a"); await fillInvite("stale@example.test");
    const form = element("#team-invite-form");
    await act(async () => {
      void router.navigate("/app/settings/team?visit=next");
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await new Promise(resolve => setTimeout(resolve, 450));
    });
    await settle();
    expect(document.querySelectorAll(".team-table tbody tr")).toHaveLength(2);
    expect(document.querySelector(".team-notice")).toBeNull();
  });
  // 기능 : 한 렌더 사이의 연속 프로젝트 선택은 앞선 선택을 덮지 않는다.
  it("G17 batch combines rapid project selections", async () => {
    await click(".team-heading a"); await input('#team-invite-form input[type="email"]', "multi@example.test");
    await choose("#team-invite-form select", "Collaborator"); await click(".team-project-trigger");
    await act(async () => {
      element<HTMLInputElement>(".team-project-options label:nth-of-type(1) input").click();
      element<HTMLInputElement>(".team-project-options label:nth-of-type(2) input").click();
    });
    expect(document.querySelectorAll(".team-project-chip")).toHaveLength(2);
  });
  // 기능 : 조합 종료 키를 차단하고 새 방문에서 조합·잠금을 폐기해 실패 후 재실행한다.
  it("G17 batch keeps one-shot failure after cancelled work and resets IME per entry", async () => {
    await choose(scenario, "invite-error"); await click(".team-heading a"); await fillInvite();
    const email = element<HTMLInputElement>('#team-invite-form input[type="email"]');
    await act(async () => {
      email.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      element("#team-invite-form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      email.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      const key = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }); email.dispatchEvent(key); expect(key.defaultPrevented).toBe(true);
    });
    await click('[form="team-invite-form"]');
    await act(async () => { void router.navigate("/app/settings/team?invite=1&retry=1"); await new Promise(resolve => setTimeout(resolve, 450)); });
    await fillInvite(); await click('[form="team-invite-form"]'); await settle();
    expect(element("#team-invite-error").textContent).toContain("selections are still here");
    await click('[form="team-invite-form"]'); await settle(); await settle();
    expect(document.querySelectorAll('[data-team-id="studio-a:invite-new-1"]')).toHaveLength(1);
  });
  // 기능 : 호출 제어 제거 시 초점을 복구하고 외부로 옮긴 초점은 닫기가 빼앗지 않는다.
  it("G17 batch restores removed project focus and preserves external close focus", async () => {
    await click(".team-heading a"); await fillInvite();
    await act(async () => element(".team-project-chip button").focus()); await click(".team-project-chip button");
    expect(document.activeElement).toBe(element(".team-project-trigger"));
    const outside = element<HTMLButtonElement>(".auth-account > button");
    await act(async () => outside.focus()); await click("dialog .dialog__close");
    expect(document.activeElement).toBe(outside);
  });
  // 기능 : 범위 변경 직후 이전 조작은 새 사용자에게 초대나 안내를 만들지 않는다.
  it("G17 batch rejects stale events immediately after actor change", async () => {
    await click(".team-heading a"); await fillInvite("stale@example.test");
    const form = element("#team-invite-form");
    await act(async () => {
      const actor = element<HTMLSelectElement>(".preview-tools label:first-of-type select"); actor.value = "preview-b"; actor.dispatchEvent(new Event("change", { bubbles: true }));
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await new Promise(resolve => setTimeout(resolve, 450));
    }); await settle();
    expect(document.querySelector(".team-invite-dialog")).toBeNull();
    expect(document.body.textContent).not.toContain("stale@example.test");
    expect(document.querySelector(".team-notice")).toBeNull();
  });
  // 기능 : 이탈로 취소한 조회는 일회 오류를 소비하지 않고 현재 방문의 재시도로 복구한다.
  it("G17 batch does not consume a failed read after leaving the entry", async () => {
    await choose(scenario, "read-error");
    await act(async () => { void router.navigate("/app/settings/company"); await new Promise(resolve => setTimeout(resolve, 200)); });
    await navigate("/app/settings/team"); await settle();
    expect(element(".team-read-state [type=button]").textContent).toBe("Retry team");
    await click(".team-read-state [type=button]"); await settle();
    expect(document.querySelectorAll(".team-table tbody tr")).toHaveLength(2);
  });
  // 기능 : 같은 이력으로 즉시 돌아와도 이전 조합과 요청을 되살리지 않고 새 초대로 실행한다.
  it("G17 batch permits retry after an interrupted navigation back to the same entry", async () => {
    await click(".team-heading a"); await fillInvite();
    await act(async () => {
      element('#team-invite-form input[type="email"]').dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      await router.navigate("/app/settings/team?visit=interrupted"); await router.navigate(-1);
    });
    await fillInvite("retry@example.test"); await click('[form="team-invite-form"]'); await settle(); await settle();
    expect(element('[data-team-id="studio-a:invite-new-1"]').textContent).toContain("retry@example.test");
  });
  // 기능 : 새 방문에서 사라진 행 안내의 초점은 본문으로 복구하며 외부 초점은 보존한다.
  it("G17 batch recovers focus when navigation removes a local notice", async () => {
    await click('[aria-label="Actions for jane@example.test"]'); await click('.team-row-menu [role="menuitem"]:first-child');
    await navigate("/app/settings/team?visit=notice"); await settle();
    expect(document.querySelector("dialog")).toBeNull(); expect(document.activeElement).toBe(element("#main-content"));
  });
  // 기능 : 입력·선택·실패·중복 제출 이후에도 하나의 Pending 행만 생성하는지 확인한다.
  it("keeps project controls and failed invitation retry connected to one Pending row", async () => {
    await choose(scenario, "invite-error"); await click(".team-heading a");
    expect(element<HTMLButtonElement>('[form="team-invite-form"]').disabled).toBe(true);
    await input('#team-invite-form input[type="email"]', "new@example.test");
    expect(element<HTMLButtonElement>('[form="team-invite-form"]').disabled).toBe(true);
    await fillInvite(); expect(element(".team-project-chip").textContent).toContain("Design Project");
    await click(".team-project-clear"); expect(document.querySelector(".team-project-chip")).toBeNull();
    await click(".team-project-options label:nth-of-type(2) input");
    await act(async () => element(".team-project-options").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(document.activeElement).toBe(element(".team-project-trigger")); expect(element("dialog").hasAttribute("open")).toBe(true);
    await click('[form="team-invite-form"]'); await settle(); expect(element(".team-invite-fields [role=alert]").textContent).toContain("selections are still here");
    await click('[form="team-invite-form"]'); await click('[form="team-invite-form"]'); await settle(); await settle();
    const row = element('[data-team-id="studio-a:invite-new-1"]'); expect(row.textContent).toContain("Invite Pending"); expect(row.textContent).toContain("1 Project");
    expect(document.querySelectorAll(".team-table tbody tr")).toHaveLength(3); expect(document.activeElement).toBe(element(".team-heading a"));
    expect(element(".team-notice").textContent).toContain("Invitation created.");
    await navigate("/app/settings/team"); expect(document.querySelector(".team-notice")).toBeNull();
    await click(".team-heading a"); await fillInvite(); await click('[form="team-invite-form"]'); await settle();
    expect(element(".team-invite-fields [role=alert]").textContent).toContain("already exists");
  });
  // 기능 : 동일 URL 새 이력과 명시적 닫기가 처리 중 초대를 저장하지 않게 한다.
  it("cancels pending invitations on history change and dialog close", async () => {
    await choose(scenario, "slow"); await click(".team-heading a"); await fillInvite(); await click('[form="team-invite-form"]');
    await navigate("/app/settings/team?invite=1&visit=2"); await settle(1600);
    expect(element<HTMLInputElement>('#team-invite-form input[type="email"]').value).toBe("");
    await fillInvite("cancel@example.test"); await click('[form="team-invite-form"]'); await click("dialog .dialog__close"); await settle(1600);
    expect(window.location.search).toBe("?visit=2"); expect(document.querySelectorAll(".team-table tbody tr")).toHaveLength(2);
    expect(document.querySelector(".team-notice")).toBeNull(); expect(document.activeElement).toBe(element(".team-heading a"));
  });
  // 기능 : 제거 취소·실패·재시도는 대상 ID만 변경하고 동명 가입 멤버와 다른 초대를 보존한다.
  it("removes only the selected invitation and restores focus after cancel or success", async () => {
    await choose(".team-tools label:nth-of-type(2) select", "removing"); await settle();
    await remove("jon@example.test"); expect(element(".team-remove-body p").textContent).toContain("jon@example.test");
    await click("dialog .dialog__close"); expect(document.activeElement).toBe(element('[aria-label="Actions for jon@example.test"]'));
    expect(document.querySelectorAll(".team-table tbody tr")).toHaveLength(5);
    await choose(scenario, "remove-error"); await settle(); await remove("jon@example.test"); await click(".team-danger"); await settle();
    expect(element(".team-remove-body [role=alert]").textContent).toContain("Unable");
    await click(".team-danger"); await settle(); await settle();
    expect(document.querySelector('[data-team-id="studio-a:invite-jon"]')).toBeNull();
    expect(element('[data-team-id="studio-a:member-jon"]').textContent).toContain("Feb 8, 2024");
    expect(document.querySelectorAll(".team-table tbody tr")).toHaveLength(4); expect(document.activeElement).toBe(element(".team-heading a"));
    expect(element(".team-notice").textContent).toContain("Invitation canceled.");
    await navigate("/app/settings/team?visit=after-removal"); await settle(); expect(document.querySelector(".team-notice")).toBeNull();
    await remove("jon2@example.test"); expect(element("dialog h2").textContent).toBe("Remove this member?");
    await click("dialog .dialog__close"); expect(document.querySelectorAll(".team-table tbody tr")).toHaveLength(4);
    await choose(scenario, "slow"); await settle(1600); await remove("smith@example.test"); await click(".team-danger");
    await navigate("/app/settings/team?visit=cancel-removal"); await settle(1600);
    expect(element('[data-team-id="studio-a:invite-smith"]').textContent).toContain("Invite Pending");
  }, 10000);
  // 기능 : 초기 안내는 저장된 팀 행과 연결되고 실제 초대 화면을 통해 Pending 상태를 갱신한다.
  it("connects dashboard invitation progress and entry to the canonical team", async () => {
    await remove("jane@example.test"); await click(".team-danger"); await settle();
    await navigate("/app"); await settle();
    expect(element('.setup-checklist nav button:nth-child(2)').classList.contains("is-done")).toBe(false);
    await click('.setup-checklist nav button:nth-child(2)'); await click('.setup-checklist-detail a');
    expect(window.location.pathname).toBe("/app/settings/team"); await fillInvite(); await click('[form="team-invite-form"]'); await settle();
    await navigate("/app"); await settle();
    expect(element('.setup-checklist nav button:nth-child(2)').classList.contains("is-done")).toBe(true);
    await click(".app-menu-trigger"); await click('.workspace-menu a[href="/app/settings/team?invite=1"]'); expect(element("dialog h2").textContent).toBe("Invite Member");
  });
});
