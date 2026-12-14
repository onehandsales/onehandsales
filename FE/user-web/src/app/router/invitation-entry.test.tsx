import { loginThroughForm } from "@/test/auth-flow";
import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as projectFeature from "@/features/projects";
import type { PreviewRuntime } from "@/features/preview";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

const projectFactory = projectFeature.createProjectStore;
let projectStore: ReturnType<typeof projectFactory>, projectRuntime: PreviewRuntime;
// 기능 : 역할별 화면 배치와 무관하게 실제 앱이 연결한 과거 프로젝트 원본을 관찰한다.
beforeEach(() => {
  vi.spyOn(projectFeature, "createProjectStore").mockImplementation((...args) => {
    const store = projectFactory(...args), connect = store.connect;
    vi.spyOn(store, "connect").mockImplementation(() => { projectStore = store; projectRuntime = args[0]; return connect(); });
    return store;
  });
});
// 기능 : 현재 역할로 읽을 수 있는 같은 프로젝트의 기록을 복사해 수락 전후 변경 여부를 비교한다.
function recordedHistory() {
  const state = projectRuntime.getSnapshot();
  return structuredClone(projectStore.current({ actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }, "studio-invitation:team-project-2")!.recordedOverview!.activities);
}
const { element, navigate, click, choose, input, settle } = setupPreviewApp("/app/settings/team", true);
const workspace = "studio-invitation";
const invitation = `/invite/${workspace}/${workspace}%3Ainvite-jon`;
const project = `/app/projects/${workspace}%3Ateam-project-2`;
const submit = '.invitation-fields button[type="submit"]';
// 기능 : 소유자 도구에서 원본 초대 표본을 선택하고 실제 팀 링크로 진입한다.
async function openInvitation() {
  await navigate("/components"); await choose(".preview-tools label:nth-of-type(2) select", workspace);
  await navigate("/app/settings/team"); await settle();
  await navigate(invitation);
  expect(document.querySelectorAll(".invitation-header select")).toHaveLength(1);
  expect(document.querySelector(".language-footer select")).toBeNull();
  expect(element(".invitation-fields h2").textContent).toBe("Invitation email does not match");
  await click(".invitation-fields .invitation-primary"); await settle();
}
// 기능 : 초대 전용 입력에 가상 계정 이름과 비밀번호를 전달한다.
async function fillInvitation() { await input("#invited-name", "Jon Smith"); await input("#invited-password", "PreviewOnly123!"); }
// 기능 : 같은 앱 저장소에서 소유자로 돌아가 수락 또는 취소의 팀 결과를 확인한다.
async function returnOwner() {
  await navigate("/components"); await choose(".preview-tools label:first-of-type select", "preview-a");
  await choose(".preview-tools label:nth-of-type(2) select", workspace); await navigate("/app/settings/team"); await settle();
}
// 기능 : G17 발송 상태와 F002 수락 이후의 화면을 실제 라우터와 저장소로 연결한다.
describe("G18 invitation journeys", () => {
  // 기능 : 수락 후 협업자 탭 이동과 이력 복귀가 출발 문맥과 무관한 URL 값을 보존한다.
  it("G18 followup preserves project entry context across collaboration tabs", async () => {
    await openInvitation(); await fillInvitation(); await click(submit); await settle(); await settle();
    const state = { invitationAccepted: `${workspace}:invite-jon`, source: { id: "Case-ID", from: "/app/projects?keep=list" } };
    const tabState = { source: state.source };
    await act(async () => router.navigate(`${project}?keep=audit#origin`, { state })); await settle();
    expect(element(".collaboration-notice").textContent).toContain("Invitation accepted.");
    await click('.collaboration-heading nav button:nth-child(2)');
    expect(window.location.search).toBe("?keep=audit&tab=Tasks");
    expect(window.location.hash).toBe("#origin"); expect(router.state.location.state).toEqual(tabState);
    expect(document.querySelector(".collaboration-notice")).toBeNull();
    await act(async () => router.navigate(-1));
    expect(window.location.search).toBe("?keep=audit"); expect(window.location.hash).toBe("#origin"); expect(router.state.location.state).toEqual(state);
    await act(async () => router.navigate(1));
    expect(window.location.search).toBe("?keep=audit&tab=Tasks"); expect(window.location.hash).toBe("#origin"); expect(router.state.location.state).toEqual(tabState);
    expect(document.querySelector(".collaboration-notice")).toBeNull();
  });
  // 기능 : 같은 주소 새 방문에서 제거된 입력의 초점은 본문으로 복구하며 외부 초점은 유지한다.
  it("G18 batch restores removed form focus on a new history entry", async () => {
    await openInvitation(); element("#invited-name").focus();
    await navigate(invitation); expect(document.activeElement).toBe(element("#main-content"));
    element(".invitation-logo").focus(); await navigate(invitation);
    expect(document.activeElement).toBe(element(".invitation-logo"));
  });
  // 기능 : 만료 직후의 이전 수락이 새 초대 상태를 되돌리지 않으며 명시 복구 뒤 다시 실행한다.
  it("G18 batch rejects acceptance immediately after expiration", async () => {
    await openInvitation(); await fillInvitation();
    const previous = element<HTMLFormElement>("form.invitation-fields"); const status = element<HTMLSelectElement>(".invitation-tools>label select");
    await act(async () => {
      status.value = "expired"; status.dispatchEvent(new Event("change", { bubbles: true }));
      previous.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await new Promise(resolve => setTimeout(resolve, 500));
    });
    expect(element(".invitation-unavailable h2").textContent).toBe("Invitation expired");
    await choose(".invitation-tools>label select", "normal"); await fillInvitation(); await click(submit); await settle(); await settle();
    expect(window.location.pathname).toBe(project);
  });
  // 기능 : 이동으로 취소한 시도는 일회 실패를 소비하지 않고 다음 유효 시도에서만 실패한다.
  it("G18 batch preserves fail-once after canceled acceptance and supports immediate return", async () => {
    await openInvitation(); await choose(".auth-tools select", "fail-once"); await fillInvitation(); await click(submit);
    await act(async () => { await router.navigate("/help"); await router.navigate(-1); });
    await settle(); expect(element<HTMLInputElement>("#invited-name").value).toBe("");
    await fillInvitation(); await click(submit); await settle(); expect(element("#invitation-error").textContent).toContain("failed");
    await click(submit); await settle(); await settle(); expect(window.location.pathname).toBe(project);
  });
  // 기능 : 초대 별칭·문맥과 약관 뒤로가기를 보존하며 재진입 조합 상태는 폐기한다.
  it("G18 batch keeps invitation IDs query hash and history state through local detours", async () => {
    await openInvitation();
    const path = `/APP/INVITATIONS/${workspace}/${workspace}%3Ainvite-jon/?keep=audit#origin`;
    await act(async () => router.navigate(path, { state: { keep: "invitation-state" } }));
    await act(async () => element("#invited-name").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
    await click(".invitation-terms a"); expect(window.location.pathname).toBe("/legal/terms");
    await act(async () => router.navigate(-1));
    expect(window.location.search).toBe("?keep=audit"); expect(window.location.hash).toBe("#origin"); expect(router.state.location.state).toEqual({ keep: "invitation-state" });
    expect(element<HTMLAnchorElement>(".invitation-alternatives a:first-child").href).toContain(encodeURIComponent(`?keep=audit#origin`));
    await fillInvitation();
    const key = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true });
    await act(async () => element("#invited-name").dispatchEvent(key)); expect(key.defaultPrevented).toBe(true);
    await click(submit); await settle(); await settle(); expect(window.location.pathname).toBe(project);
  });
  // 기능 : 라우터 이동 직후 정리 전의 수락은 팀과 계정을 바꾸지 않는다.
  it("G18 batch rejects acceptance immediately after navigation before cleanup", async () => {
    await openInvitation(); await fillInvitation();
    const previous = element<HTMLFormElement>("form.invitation-fields");
    await act(async () => { void router.navigate("/help"); previous.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await new Promise(resolve => setTimeout(resolve, 500)); });
    expect(window.location.pathname).toBe("/help");
    await navigate(invitation); expect(element("#invited-name")).toBeTruthy();
    await returnOwner(); expect(element(`[data-team-id="${workspace}:invite-jon"]`).textContent).toContain("Invite Pending");
  });
  // 기능 : 실패 뒤 내부 초점은 입력으로 복구하고 외부로 옮긴 초점은 보존한다.
  it("G18 batch restores failed input focus without stealing external focus", async () => {
    await openInvitation(); await input("#invited-name", "Jon Smith"); await input("#invited-password", "short");
    element(submit).focus(); await click(submit); await settle();
    expect(document.activeElement).toBe(element("#invited-password"));
    await choose(".auth-tools select", "fail-once"); await fillInvitation();
    await click(submit); element(".invitation-logo").focus(); await settle();
    expect(document.activeElement).toBe(element(".invitation-logo")); expect(element("#invitation-error").textContent).toContain("failed");
  });
  // 기능 : 과거 기록을 수락 결과로 만들지 않고 같은 팀·작업·프로젝트를 역할에 따라 표시한다.
  it("accepts once and preserves recorded project history, task state and assigned access", async () => {
    await navigate("/components"); await choose(".preview-tools label:nth-of-type(2) select", workspace);
    await navigate(project); await settle();
    const history = recordedHistory();
    expect(history).toHaveLength(3);
    await navigate("/app/settings/team"); await settle(); await navigate(invitation);
    await click(".invitation-fields .invitation-primary"); await settle();
    expect(document.querySelector('input[type="email"]')).toBeNull(); expect(document.querySelector(".auth-captcha")).toBeNull();
    expect(element(".invitation-target").textContent).toContain("jon@example.test");
    await fillInvitation(); expect(element(".invitation-avatar span").textContent).toBe("JS");
    await click(submit); await click(submit); await settle(); await settle();
    expect(window.location.pathname).toBe(project); expect(element(".collaboration-notice").textContent).toContain("password was set");
    expect(recordedHistory()).toEqual(history);
    expect(document.querySelectorAll(".collaboration-activity li")).toHaveLength(history.length);
    for (const row of history) expect(element(".collaboration-activity").textContent).toContain(row.title);
    expect(element(".collaboration-time").textContent).toContain("00:01:16"); expect(element(".collaboration-time").textContent).toContain("01:00:07");
    expect(Array.from(document.querySelectorAll(".collaboration-people span"), node => node.textContent)).toEqual(["JS", "JS", "JD"]);
    await click('.collaboration-heading nav button:nth-child(2)'); await settle();
    expect(document.querySelectorAll(".task-card")).toHaveLength(1);
    expect(element('.task-board section[aria-label="Done"] .task-card').textContent).toContain("Initial Chat");
    expect(element(".task-card .task-overdue").textContent).toContain("Feb 06"); expect(element(".task-card .task-avatar").textContent).toBe("JD");
    await click('.collaboration-heading nav button:nth-child(3)'); expect(element(".project-time-layout").textContent).toContain("01:00:07");
    await click('.app-primary-nav a[href="/app/tasks"]'); await settle();
    expect(document.querySelectorAll(".task-card")).toHaveLength(1); expect(element(".task-card").textContent).toContain("Design Project with Doe Studio"); expect(document.querySelector(".task-template-link")).toBeNull();
    await navigate("/app/projects"); await settle(); expect(document.querySelectorAll(".collaboration-table-region tbody tr")).toHaveLength(1);
    expect(element(".collaboration-table-region tbody").textContent).toContain("Doe Company"); expect(element(".collaboration-date").textContent).toBe("Feb 6, 2024");
    await input('[aria-label="Search projects"]', "missing"); expect(element('.collaboration-list [role="status"]').textContent).toBe("No matching projects.");
    await input('[aria-label="Search projects"]', ""); await click(".collaboration-filters>button");
    await navigate("/app/projects?visit=again"); expect(document.querySelector("dialog")).toBeNull();
    await click(".auth-account>button"); expect(Array.from(element('nav[aria-label="Account menu"]').children, node => node.textContent)).toEqual(["Help Center", "Settings", "Logout"]);
    for (const path of ["/app/settings/company", "/app/settings/team", "/app/invoices", "/app/perks", "/app/pending/perks"]) { await navigate(path); expect(element("h1").textContent).toBe("Workspace access restricted"); expect(element("#main-content").tabIndex).toBe(-1); }
    // 기능 : 수락한 초대 사용자의 본인 모드 안내만 허용하고 회사 관리 권한과 구분한다.
    await navigate("/app/settings/client-mode"); await settle(); expect(element(".client-mode-current").textContent).toBe("Account mode: Contractor");
    await click(".client-mode-enable"); expect(element(".client-mode-business").textContent).toContain("Business");
    await click('dialog [aria-label="Close dialog"]'); expect(document.querySelector("dialog")).toBeNull();
    await navigate(`/app/projects/${workspace}%3Ateam-project-1`); await settle(); expect(element("h1").textContent).toBe("Project unavailable");
    await navigate(invitation); expect(element(".invitation-unavailable h2").textContent).toBe("Invitation already accepted");
    await returnOwner(); expect(element(`[data-team-id="${workspace}:invite-jon"]`).textContent).not.toContain("Invite Pending");
    expect(document.querySelectorAll(".team-table tbody tr")).toHaveLength(5);
    await navigate(project); await settle(); expect(recordedHistory()).toEqual(history);
    await navigate("/components"); await choose(".preview-tools label:nth-of-type(2) select", "studio-a"); await navigate("/app/tasks"); await settle();
    expect(document.querySelectorAll(".task-card")).toHaveLength(3); expect(element(".task-template-link")).toBeTruthy();
  }, 15000);
  // 기능 : 같은 경로 이력·명시 취소·만료 전환은 지연 수락과 계정 생성을 중단한다.
  it("cancels late acceptance on same-path history, explicit cancel and expiration", async () => {
    await openInvitation(); await choose(".auth-tools select", "slow"); await fillInvitation();
    await click('.invitation-avatar button'); await click(submit); await navigate(invitation); await settle(1600);
    expect(element<HTMLInputElement>("#invited-name").value).toBe(""); expect(element<HTMLInputElement>("#invited-password").value).toBe("");
    expect(element('.invitation-avatar button').getAttribute("aria-label")).toBe("Remove profile initials"); expect(element<HTMLButtonElement>(submit).disabled).toBe(false);
    await fillInvitation(); await click(submit); await click('.invitation-alternatives a:last-child'); await settle(1600);
    expect(window.location.pathname).toBe("/"); await navigate(invitation); expect(element("#invited-name")).toBeTruthy();
    await fillInvitation(); await click(submit); await choose(".invitation-tools>label select", "expired"); await settle(1600);
    expect(element(".invitation-unavailable h2").textContent).toBe("Invitation expired");
    await choose(".invitation-tools>label select", "normal"); expect(element<HTMLInputElement>("#invited-name").value).toBe("");
    await returnOwner(); expect(element(`[data-team-id="${workspace}:invite-jon"]`).textContent).toContain("Invite Pending");
  }, 15000);
  // 기능 : 조합 중 제출을 막고 실패 후 같은 입력으로 재시도하되 시나리오 변경은 이전 요청을 폐기한다.
  it("guards composition and retries one failed acceptance without losing draft input", async () => {
    await openInvitation(); await choose(".auth-tools select", "fail-once"); await fillInvitation();
    await act(async () => { element("#invited-name").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); element("form.invitation-fields").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
    await settle(); expect(element<HTMLButtonElement>(submit).disabled).toBe(false); expect(document.querySelector("#invitation-error")).toBeNull();
    await act(async () => element("#invited-name").dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })));
    await click(submit); await settle(); expect(element("#invitation-error").textContent).toContain("failed");
    expect(element<HTMLInputElement>("#invited-name").value).toBe("Jon Smith"); expect(element<HTMLInputElement>("#invited-password").value).toBe("PreviewOnly123!");
    await choose(".auth-tools select", "slow"); await fillInvitation(); await click(submit); await choose(".auth-tools select", "normal"); await settle(1600);
    expect(element<HTMLInputElement>("#invited-name").value).toBe(""); expect(element<HTMLButtonElement>(submit).disabled).toBe(false);
    await fillInvitation(); await click(submit); await settle(); await settle(); expect(window.location.pathname).toBe(project);
    await returnOwner(); expect(document.querySelectorAll(`[data-team-id="${workspace}:invite-jon"]`)).toHaveLength(1);
  }, 15000);
  // 기능 : 기존 계정은 일반 가입을 거치지 않고 로그인 후 동일 초대 URL로 복귀한다.
  it("returns an existing account from login to its invitation without general signup", async () => {
    await click(".team-heading a"); await input('#team-invite-form input[type="email"]', "blair@example.test");
    await choose("#team-invite-form select", "Collaborator"); await click(".team-project-trigger"); await click(".team-project-options label:nth-of-type(2) input");
    await click('[form="team-invite-form"]'); await settle(); await settle();
    await act(async () => router.navigate("/invite/studio-a/studio-a%3Ainvite-new-1")); await settle(); await click(".invitation-fields .invitation-primary"); await settle();
    await click('.invitation-alternatives a:first-child'); expect(window.location.pathname).toBe("/login");
    await loginThroughForm(document.body, "blair"); await settle(); await settle();
    expect(window.location.pathname).toContain("/app/invitations/"); expect(element(".invitation-fields").textContent).toContain("Accept as Blair");
    expect(document.querySelector("#invited-password")).toBeNull(); await click(submit); await settle(); await settle();
    expect(window.location.pathname).toBe("/app/projects/studio-a%3Ateam-project-2");
  }, 10000);
});
