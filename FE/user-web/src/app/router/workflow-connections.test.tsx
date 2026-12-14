import { act } from "react";
import { describe, expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

// 기능 : 기존 별칭·대시보드·검색의 실제 라우터 왕복에서 출발 조회 조건과 이력 상태를 검증한다.
describe("G83 workflow return contexts", () => {
  const app = setupPreviewApp("/app");
  // 기능 : 같은 목 초대 ID를 실제 수락 경로로 확정하고 배정 프로젝트 도착을 확인한다.
  async function acceptAssignedInvitation() {
    await app.navigate("/components");
    await app.choose(".preview-tools label:nth-of-type(2) select", "studio-invitation");
    await app.navigate("/invite/studio-invitation/studio-invitation%3Ainvite-jon");
    await app.waitFor(() => expect(app.element(".invitation-fields h2").textContent).toBe("Invitation email does not match"));
    await app.click(".invitation-fields .invitation-primary");
    await app.waitFor(() => expect(document.querySelector("#invited-name")).not.toBeNull());
    await app.input("#invited-name", "Jon Smith"); await app.input("#invited-password", "PreviewOnly123!");
    await app.click('.invitation-fields button[type="submit"]');
    await app.waitFor(() => expect(router.state.location.pathname).toBe("/app/projects/studio-invitation%3Ateam-project-2"));
  }
  // 기능 : 소유자의 기존 목록 주소가 정식 주소로 바뀌어도 출발 문맥을 잃지 않는지 확인한다.
  it.each([
    ["clients", "/app/clients"], ["projects", "/app/projects"],
    ["tasks", "/app/tasks"], ["team", "/app/settings/team"],
  ])("preserves the %s legacy entry context", async (legacy, target) => {
    await act(async () => router.navigate(`/app/pending/${legacy}?keep=scope#saved`, { state: { context: "g83-existing-entry" } }));
    await app.waitFor(() => expect(router.state.location.pathname).toBe(target));
    expect(router.state.location).toMatchObject({ search: "?keep=scope", hash: "#saved", state: { context: "g83-existing-entry" } });
  });

  // 기능 : 별칭 대시보드에서 연 타임라인 문서를 같은 기간·상태로 되돌린다.
  it("returns a timeline detail to the canonical dashboard with alias context intact", async () => {
    await act(async () => router.navigate("/APP/?timelineFrom=2024-02-01&timelineTo=2024-02-29&keep=alias#summary", { state: { context: "g83-dashboard" } }));
    await app.waitFor(() => expect(document.querySelector('.dashboard-timeline-point>button')).not.toBeNull());
    await app.click('.dashboard-timeline-point>button');
    const detail = new URL(app.element<HTMLAnchorElement>('.dashboard-document-popover a').href).pathname;
    await app.click('.dashboard-document-popover a');
    await app.waitFor(() => expect(router.state.location.pathname).toBe(detail));
    await app.waitFor(() => expect(app.element('.search-return').textContent).toBe('Back to dashboard'));
    await app.click('.search-return');
    expect(router.state.location).toMatchObject({ pathname: '/app', search: '?timelineFrom=2024-02-01&timelineTo=2024-02-29&keep=alias', hash: '#summary', state: { context: 'g83-dashboard' } });
  });

  // 기능 : 별칭 대시보드의 검색 결과와 실제 프로젝트 상세 왕복을 확인한다.
  it("returns a searched project to a dashboard alias without losing context", async () => {
    await act(async () => router.navigate('/APP/?keep=search#summary', { state: { context: 'g83-search' } }));
    await app.click('.global-search-trigger'); await app.input('[aria-label="Search OneHand CRM"]', 'Design');
    await app.waitFor(() => expect(app.element<HTMLButtonElement>('[data-search-kind="Project"]').disabled).toBe(false));
    await app.click('[data-search-kind="Project"]');
    await app.waitFor(() => expect(app.element('.search-return').textContent).toBe('Back to search origin'));
    await app.click('.search-return');
    expect(router.state.location).toMatchObject({ pathname: '/app', search: '?keep=search', hash: '#summary', state: { context: 'g83-search' } });
  });

  // 기능 : 라우터가 허용한 대문자 목록에서 시작한 검색도 같은 목록 문맥으로 복귀한다.
  it("review: returns search results to a mixed-case internal list", async () => {
    await act(async () => router.navigate('/APP/PROJECTS/?keep=list#summary', { state: { context: 'g83-list-search' } }));
    await app.click('.global-search-trigger'); await app.input('[aria-label="Search OneHand CRM"]', 'Design');
    await app.waitFor(() => expect(app.element<HTMLButtonElement>('[data-search-kind="Project"]').disabled).toBe(false));
    await app.click('[data-search-kind="Project"]');
    await app.waitFor(() => expect(app.element('.search-return').textContent).toBe('Back to search origin'));
    await app.click('.search-return');
    expect(router.state.location).toMatchObject({ pathname: '/APP/PROJECTS/', search: '?keep=list', hash: '#summary', state: { context: 'g83-list-search' } });
  });

  // 기능 : 수락한 초대의 허용 경로 별칭을 복구하면서 미배정 프로젝트와 관리 화면의 차단을 유지한다.
  it.each([
    ["/app/pending/projects", "/app/projects"], ["/app/pending/tasks", "/app/tasks"],
    ["/app", "/app/projects"], ["/APP/", "/app/projects"],
    ["/app/projects/", "/app/projects"], ["/APP/PROJECTS", "/app/projects"],
    ["/app/tasks/", "/app/tasks"], ["/APP/TASKS", "/app/tasks"],
  ])("preserves assigned access and context from invitation entry %s", async (entry, target) => {
    await acceptAssignedInvitation();
    await act(async () => router.navigate(`${entry}?keep=assigned#saved`, { state: { context: "g83-invitation" } }));
    await app.waitFor(() => expect(router.state.location).toMatchObject({ pathname: target, search: "?keep=assigned", hash: "#saved", state: { context: "g83-invitation" } }));
    await app.waitFor(() => expect(document.querySelector(target === "/app/projects" ? ".collaboration-table-region tbody tr" : ".task-card")).not.toBeNull());
    expect(document.querySelectorAll(target === "/app/projects" ? ".collaboration-table-region tbody tr" : ".task-card")).toHaveLength(1);
    await app.navigate("/app/projects/studio-invitation%3Ateam-project-1");
    await app.waitFor(() => expect(app.element("h1").textContent).toBe("Project unavailable"));
    for (const denied of ["/app/pending/clients", "/app/pending/team", "/app/settings/team", "/app/invoices", "/app/perks", "/APP/SETTINGS/TEAM/", "/APP/PROJECTS/extra/segment"]) {
      await app.navigate(denied);
      expect(app.element("h1").textContent).toBe("Workspace access restricted");
    }
  });

  // 기능 : 경로 대소문자 정규화가 프로젝트 ID 자체를 바꾸거나 다른 객체 접근을 허용하지 않게 확인한다.
  it("review: preserves the exact assigned project ID through a detail alias", async () => {
    await acceptAssignedInvitation();
    await act(async () => router.navigate('/APP/PROJECTS/studio-invitation%3Ateam-project-2/?keep=detail#time', { state: { context: 'g83-invited-detail' } }));
    await app.waitFor(() => expect(router.state.location).toMatchObject({ pathname: '/app/projects/studio-invitation%3Ateam-project-2', search: '?keep=detail', hash: '#time', state: { context: 'g83-invited-detail' } }));
    await app.waitFor(() => expect(app.element('.collaboration-time').textContent).toContain('01:00:07'));
    await app.navigate('/APP/PROJECTS/Studio-invitation%3Ateam-project-2/');
    await app.waitFor(() => expect(app.element('h1').textContent).toBe('Project unavailable'));
    expect(router.state.location.pathname).toBe('/app/projects/Studio-invitation%3Ateam-project-2');
  });
});
