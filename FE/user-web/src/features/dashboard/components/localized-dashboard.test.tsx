import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as dashboard from "@/features/dashboard";
import { dashboardActivities } from "../model/dashboard-values";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "@/app/router/router";

const factory = dashboard.createDashboardStore;
let dependencies: Parameters<typeof factory>, reads = 0;
// 기능 : 언어 전환에 따른 읽기와 원본 저장을 실제 공개 저장소 경계에서 관찰한다.
beforeEach(function observeDashboard() {
  reads = 0;
  vi.spyOn(dashboard, "createDashboardStore").mockImplementation((...args) => {
    dependencies = args; const store = factory(...args), read = store.read;
    vi.spyOn(store, "read").mockImplementation((...input) => { reads++; return read(...input); });
    return store;
  });
});
describe("TG06 localized dashboard", () => {
  const app = setupPreviewApp("/app?timeFrom=2024-02-06&timeTo=2024-02-07&keep=tg06#origin", true, "ko");
  // 기능 : 준비 안내를 숨기고 다시 보일 때 선택한 항목과 보이는 제어의 초점을 유지한다.
  it("reopens the setup checklist with the selected item and visible focus", async () => {
    await app.click(".workspace-setup > summary");
    await app.click(".setup-checklist nav button:nth-child(2)");
    const hide = app.element(".setup-hide");
    await act(async () => { hide.focus(); hide.click(); });
    const show = app.element(".setup-show");
    expect(document.activeElement).toBe(show);
    await act(async () => show.click());
    expect(app.element<HTMLDetailsElement>(".workspace-setup").open).toBe(true);
    expect(document.activeElement).toBe(app.element(".workspace-setup > summary"));
    expect(app.element(".setup-checklist nav button:nth-child(2)").getAttribute("aria-pressed")).toBe("true");
  });
  // 기능 : 기간 초안·같은 사건 ID·원본 금액은 언어 변경과 무관하게 보존한다.
  it("keeps period drafts, activity identity and amounts without refetching on locale changes", async () => {
    await app.waitFor(() => expect(app.element('.dashboard-time-totals').textContent).toContain("01:00:07"));
    await app.input('.dashboard-period [aria-label="시간 기록 시작일"]', "2024-02-01");
    const input = app.element<HTMLInputElement>('.dashboard-period [aria-label="시간 기록 시작일"]');
    const activities = Array.from(document.querySelectorAll('[data-activity-id]'));
    const ids = activities.map(row => row.getAttribute('data-activity-id')), count = reads;
    await app.click('.auth-account>button');
    const language = app.element<HTMLSelectElement>(".auth-account-popover select");
    await act(async () => language.focus());
    for (const locale of ['ja', 'en']) {
      await app.choose('.auth-account-popover select', locale);
      expect(input.value).toBe("2024-02-01"); expect(document.activeElement).toBe(language);
      expect(Array.from(document.querySelectorAll('[data-activity-id]'))).toEqual(activities);
      expect(Array.from(document.querySelectorAll('[data-activity-id]')).map(row => row.getAttribute('data-activity-id'))).toEqual(ids);
      expect(app.element('.dashboard-time-totals').textContent).toContain("20.04");
    }
    await app.settle(); expect(reads).toBe(count);
    await app.click('[data-dashboard-period="time"]');
    expect(router.state.location.search).toContain('timeFrom=2024-02-01');
    expect(router.state.location.search).toContain('keep=tg06'); expect(router.state.location.hash).toBe('#origin');
  });
  // 기능 : 부분 오류는 현재 언어로 갱신하고 명시적 재시도 전에는 성공이나 빈 활동으로 바꾸지 않는다.
  it("keeps a partial failure until explicit retry and preserves stored activity data", async () => {
    await act(async () => dependencies[1].forms.setScenario('read-error'));
    await app.waitFor(() => expect(app.element('[aria-label="대시보드 활동"] [role=alert]').textContent).toContain('불러오지 못했어요'));
    const count = reads;
    await app.click('.auth-account>button'); await app.choose('.auth-account-popover select', 'ja');
    expect(app.element('[aria-label="ダッシュボードのアクティビティ"] [role=alert]').textContent).toContain('読み込めませんでした');
    await app.settle(); expect(reads).toBe(count);
    await app.click('[aria-label="ダッシュボードのアクティビティ"] [role=alert] button');
    await app.waitFor(() => expect(document.querySelector('[aria-label="ダッシュボードのアクティビティ"] [role=alert]')).toBeNull());
    const state = dependencies[0].getSnapshot();
    const scope = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision };
    let data!: Awaited<ReturnType<ReturnType<typeof factory>["read"]>>;
    await act(async () => { data = await factory(...dependencies).read(scope, new AbortController().signal); });
    const before = structuredClone(data), ko = dashboardActivities(data, undefined, 'ko'), ja = dashboardActivities(data, undefined, 'ja');
    expect(ko.map(row => row.id)).toEqual(ja.map(row => row.id));
    expect(ko.map(row => row.at)).toEqual(ja.map(row => row.at));
    expect(ko.map(row => row.title)).toEqual(ja.map(row => row.title));
    expect(data).toEqual(before);
  });
});
