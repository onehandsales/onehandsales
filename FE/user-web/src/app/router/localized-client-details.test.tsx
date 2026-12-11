import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as clients from "@/features/clients";
import * as portals from "@/features/client-portal";
import * as time from "@/features/time-tracking";
import { setupPreviewApp } from "@/test/preview-app";

const clientFactory = clients.createClientStore, portalFactory = portals.createPortalStore, timeFactory = time.createTimeStore;
let client: ReturnType<typeof clientFactory>, portal: ReturnType<typeof portalFactory>, timer: ReturnType<typeof timeFactory>;
let runtime: Parameters<typeof portalFactory>[0];
// 기능 : 실제 조회/연결에 사용된 저장소를 관찰하고 언어 전환의 중복 요청을 검출한다.
beforeEach(() => {
  vi.spyOn(clients, "createClientStore").mockImplementation((...args) => {
    const store = clientFactory(...args), read = store.read;
    vi.spyOn(store, "read").mockImplementation((...input) => { client = store; return read(...input); });
    vi.spyOn(store, "edit"); return store;
  });
  vi.spyOn(portals, "createPortalStore").mockImplementation((...args) => {
    const store = portalFactory(...args), read = store.read;
    vi.spyOn(store, "read").mockImplementation((...input) => { portal = store; runtime = args[0]; return read(...input); });
    vi.spyOn(store, "save"); return store;
  });
  vi.spyOn(time, "createTimeStore").mockImplementation((...args) => {
    const store = timeFactory(...args), connect = store.connect;
    vi.spyOn(store, "connect").mockImplementation(() => { timer = store; return connect(); }); return store;
  });
});
const app = setupPreviewApp("/app/clients/studio-a%3Aclient-doe?keep=TG08#detail", true, "ko");
// 기능 : 실제 클릭처럼 링크에 초점을 둔 채 이동해 본문 복구와 명시 복귀의 순서를 검증한다.
it("restores a portal origin after focused navigation without stealing external focus", async () => {
  await app.navigate("/app/clients?tab=portal&keep=TG08#settings"); await app.settle();
  for (const target of ["view", "brand"]) {
    await act(async () => { const link = app.element(`[data-portal-focus="${target}"]`); link.focus(); link.click(); }); await app.settle();
    await act(async () => { const back = app.element(target === "view" ? ".portal-admin-view > a" : ".portal-brand-return"); back.focus(); back.click(); }); await app.settle();
    expect(document.activeElement).toBe(app.element(`[data-portal-focus="${target}"]`));
  }
  await app.click('[data-portal-focus="view"]'); await app.settle();
  await app.click(".portal-admin-view > a"); await act(async () => app.element(".auth-account > button").focus()); await app.settle();
  expect(document.activeElement).toBe(app.element(".auth-account > button"));
});
// 기능 : 고객에서 연 프로젝트 생성을 취소하면 같은 고객의 새 진입 링크로 돌아간다.
it("returns focus to the customer project trigger after cancelling its route modal", async () => {
  await app.waitFor(() => expect(document.querySelector('[data-client-project-create]')).not.toBeNull());
  await act(async () => { const link = app.element('[data-client-project-create]'); link.focus(); link.click(); });
  await app.waitFor(() => expect(document.querySelector('dialog input[name="name"]')).not.toBeNull());
  await app.input('dialog input[name="name"]', '취소 Cancel 取消'); await app.click('dialog .dialog__close'); await app.settle();
  expect(document.activeElement).toBe(app.element('[data-client-project-create]'));
  expect(window.location.search + window.location.hash).toBe('?keep=TG08#detail');
  expect(app.element('.client-project-list').textContent).not.toContain('취소 Cancel 取消');
});
// 기능 : 세부 보기의 링크를 바꾸면 교체된 활성 링크로 돌아가고 사용자가 옮긴 초점은 유지한다.
it("restores the selected customer view link only when its previous focus was lost", async () => {
  const invoice = '.client-work-tabs a[href*="section=invoices"]';
  await app.waitFor(() => expect(document.querySelector(invoice)).not.toBeNull());
  const previous = app.element(invoice);
  await act(async () => { previous.focus(); previous.click(); });
  await app.waitFor(() => expect(app.element(invoice).getAttribute("aria-current")).toBe("page"));
  expect(previous.isConnected).toBe(false);
  expect(document.activeElement).toBe(app.element(invoice));
  expect(location.search + location.hash).toBe("?keep=TG08&section=invoices#detail");

  const outside = app.element(".auth-account > button");
  const next = app.element('.client-work-tabs a[href*="section=forms"]');
  await act(async () => { next.focus(); next.click(); outside.focus(); });
  expect(app.element('.client-work-tabs a[aria-current="page"]').getAttribute("href")).toContain("section=forms");
  expect(document.activeElement).toBe(outside);
});
// 기능 : 정상 계정 메뉴 또는 열린 모달에서 언어만 변경한다.
async function language(locale: string) {
  if (document.querySelector("dialog .language-selector select")) { await app.choose("dialog .language-selector select", locale); return; }
  await app.click(".auth-account > button"); await app.choose(".language-selector select", locale); await app.click(".auth-account > button");
}
// 기능 : 파일 대화상자를 대체하되 실제 헤더 초안·저장 경로는 유지한다.
async function select(file: File) { await act(async () => { const input = app.element<HTMLInputElement>('dialog input[type="file"]'); Object.defineProperty(input, "files", { configurable: true, value: [file] }); input.dispatchEvent(new Event("change", { bubbles: true })); }); }

// 기능 : 값 실패/재시도 중 언어만 바꿔도 같은 입력·타이머·세션을 유지하고 쓰기를 반복하지 않는다.
it("preserves raw client values, timer identity and session through localized failure and retry", async () => {
  await app.choose(".client-tools select", "write-error"); await app.settle();
  await app.click(".app-track"); await app.click('[aria-label="Start timer"]'); await app.click(".app-track");
  const beforeTimer = timer.getSnapshot().timer;
  expect(beforeTimer?.startedAt).not.toBeNull();
  await app.click('.client-work-tabs a[href*="section=info"]');
  await app.click('[data-field-id="studio-a:client-field-1"] button');
  await app.input(".client-value-form input", "원문 日本語 +82-123");
  const form = app.element(".client-value-form"), reads = vi.mocked(client.read).mock.calls.length;
  await language("ja"); expect(app.element(".client-value-form")).toBe(form);
  expect(app.element<HTMLInputElement>(".client-value-form input").value).toBe("원문 日本語 +82-123");
  await app.click('.client-value-form [type="submit"]');
  await app.waitFor(() => expect(app.element('.client-field-row [role="alert"]').textContent).toContain("保存"));
  await language("en"); expect(app.element('.client-field-row [role="alert"]').textContent).toContain("Unable to save");
  await language("ko"); expect(app.element('.client-field-row [role="alert"]').textContent).toContain("저장");
  expect(client.read).toHaveBeenCalledTimes(reads); expect(client.edit).toHaveBeenCalledTimes(1);
  expect(timer.getSnapshot().timer).toEqual(beforeTimer);
  await app.click('.client-value-form [type="submit"]'); await app.click('.client-value-form [type="submit"]');
  await app.waitFor(() => expect(app.element(".client-field-value").textContent).toBe("원문 日本語 +82-123"));
  expect(client.edit).toHaveBeenCalledTimes(2);
  expect(window.location.search + window.location.hash).toBe("?keep=TG08&section=info#detail");
  expect(app.element(".auth-account > button").getAttribute("aria-label")).toBe("Alex");
  expect(timer.getSnapshot().timer).toEqual(beforeTimer);
});

// 기능 : 헤더 파일·확정 ID를 언어와 분리하고 저장 후 조회 실패는 쓰기 없이 복구한다.
it("retains header draft and committed ID across locales without duplicate saving", async () => {
  vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue({ close: vi.fn() }));
  await app.navigate("/app/clients?tab=portal&keep=TG08#settings"); await app.settle();
  await app.click(".client-portal-upload");
  await select(new File(["invalid"], "bad.txt", { type: "text/plain" }));
  await language("ja"); expect(app.element('dialog [role="alert"]').textContent).toContain("2MB以下");
  const file = new File(["header"], "헤더 日本語.png", { type: "image/png" }); await select(file);
  const form = app.element("dialog form"), reads = vi.mocked(portal.read).mock.calls.length;
  const session = runtime.getSnapshot();
  for (const locale of ["en", "ko", "ja"]) { await language(locale); expect(app.element("dialog form")).toBe(form); expect(form.textContent).toContain(file.name); }
  expect(portal.read).toHaveBeenCalledTimes(reads); expect(portal.save).not.toHaveBeenCalled(); expect(runtime.getSnapshot()).toBe(session);
  const read = vi.mocked(portal.read).getMockImplementation()!; let fail = true;
  vi.mocked(portal.read).mockImplementation(async (...args) => { const value = await read(...args); if (fail && value.settings.header) throw new Error("readback failed"); return value; });
  await app.click('dialog [type="submit"]');
  await app.waitFor(() => expect(app.element('dialog [role="alert"]').textContent).toContain("保存"));
  const id = app.element("[data-header-id]").getAttribute("data-header-id"); expect(id).toBeTruthy();
  await language("en"); expect(app.element('dialog [role="alert"]').textContent).toContain("Settings were saved");
  await language("ko"); expect(app.element('dialog [role="alert"]').textContent).toContain("저장은 완료");
  expect(portal.save).toHaveBeenCalledTimes(1); fail = false;
  await app.click('dialog [type="submit"]'); await app.waitFor(() => expect(document.querySelector("dialog")).toBeNull());
  expect(portal.save).toHaveBeenCalledTimes(1); expect(app.element("[data-header-id]").getAttribute("data-header-id")).toBe(id);
  expect(vi.mocked(portal.save).mock.calls[0]?.[1].patch).toEqual({ header: file });
  expect(window.location.search + window.location.hash).toBe("?tab=portal&keep=TG08#settings");
});
