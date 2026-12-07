import { act } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { onlineManager } from "@tanstack/react-query";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";
import * as hooks from "@/features/referral/hooks/use-referral";
import * as dialogs from "@/components/ui/dialog";

const original = hooks.useReferral, originalDialog = dialogs.Dialog;
let flow: ReturnType<typeof original>, closeDialog: () => void;
beforeEach(() => {
  vi.spyOn(hooks, "useReferral").mockImplementation((...args) => { flow = original(...args); return flow; });
  vi.spyOn(dialogs, "Dialog").mockImplementation(props => { closeDialog = props.onClose; return originalDialog(props); });
});
const { element, click, navigate, choose, waitFor } = setupPreviewApp("/app/referral?keep=life#link", true);
const descriptor = Object.getOwnPropertyDescriptor(navigator, "clipboard");
afterEach(() => { onlineManager.setOnline(true); if (descriptor) Object.defineProperty(navigator, "clipboard", descriptor); else Reflect.deleteProperty(navigator, "clipboard"); });
// 기능 : 실제 클립보드 대신 메모리 쓰기 Promise만 공급한다.
function writer(writeText = vi.fn().mockResolvedValue(undefined)) { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } }); return writeText; }
// 기능 : 현재 조회된 추천 대상만 검증에 사용한다.
async function ready() { await waitFor(() => expect(element("[data-referral-id]")).toBeTruthy()); }

// 기능 : 실제 이력 변경 직후 과거 복사를 차단한다.
it("blocks old copy immediately after real history changes before React cleanup", async () => {
  await ready(); const old = flow, write = writer();
  await act(async () => { const moved = router.navigate("/app/referral?keep=new"); await old.copy(); await moved; });
  expect(write).not.toHaveBeenCalled(); await ready(); await click("[data-copy-referral]"); expect(write).toHaveBeenCalledTimes(1);
});
// 기능 : 재조회 시작 직후 과거 복사를 차단한다.
it("blocks previous lookup controls synchronously while the current query refetches", async () => {
  await ready(); const old = flow, write = writer();
  await act(async () => { const lookup = old.query.refetch(); await old.copy(); await lookup; });
  expect(write).not.toHaveBeenCalled();
});
// 기능 : 과거 안내 닫기가 새 복사 결과를 바꾸지 못하게 한다.
it("does not let an old notice dismiss a new pending or completed copy", async () => {
  await ready(); writer(); await click("[data-copy-referral]"); const dismiss = flow.dismiss;
  let resolve!: () => void; writer(vi.fn(() => new Promise<void>(done => { resolve = done; })));
  await click("[data-copy-referral]"); await act(async () => dismiss());
  expect(flow.status).toBe("pending"); await act(async () => resolve()); expect(flow.status).toBe("success");
  await act(async () => dismiss()); expect(flow.status).toBe("success");
});
// 기능 : 재열린 안내를 과거 Close가 닫지 못하게 한다.
it("does not let a closed dialog callback close a newly opened boundary", async () => {
  await ready(); await click('[aria-label="Share on Twitter"]'); const oldClose = closeDialog;
  await click("dialog .button"); await click('[aria-label="Share on Facebook"]');
  await act(async () => oldClose()); expect(element("dialog").textContent).toContain("Facebook sharing");
});
// 기능 : 상위와 모달 조합을 분리하고 일반 Enter를 보존한다.
it("isolates dialog composition and blocks only composition confirmation keys", async () => {
  await ready(); const write = writer(); const target = element("[data-referral-url]");
  await act(async () => {
    target.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    target.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
    const key = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true });
    target.dispatchEvent(key); expect(key.defaultPrevented).toBe(true); element("[data-copy-referral]").click();
  }); expect(write).not.toHaveBeenCalled();
  await click('[aria-label="Share on Twitter"]');
  await act(async () => element("dialog .button").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
  await click("dialog .dialog__close"); await click("[data-copy-referral]"); expect(write).toHaveBeenCalledTimes(1);
  const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
  await act(async () => element("[data-copy-referral]").dispatchEvent(enter)); expect(enter.defaultPrevented).toBe(false);
});
// 기능 : 메모리 reconnect에서 현재 안내와 초점을 보존한다.
it("keeps a local boundary and focus through memory offline reconnect", async () => {
  await ready(); await click('[aria-label="Share on LinkedIn"]'); const heading = element("[data-dialog-heading]");
  await act(async () => { onlineManager.setOnline(false); onlineManager.setOnline(true); });
  expect(flow.query.isFetching).toBe(false); expect(document.activeElement).toBe(heading);
  await click("dialog .button"); await navigate("/app/referral?fresh=1"); await ready(); expect(document.querySelector("dialog")).toBeNull();
});
// 기능 : 복구된 조회의 이전 Retry를 차단한다.
it("retries only a current read failure offline and rejects its previous retry after recovery", async () => {
  await act(async () => onlineManager.setOnline(false)); await choose('.preview-tools label:nth-of-type(3) select', 'read-error');
  await waitFor(() => expect(flow.query.isError).toBe(true)); const retry = flow.retry;
  await click('.referral-state .button'); await ready();
  await act(async () => expect(retry()).toBe(false)); expect(flow.query.isFetching).toBe(false);
});
// 기능 : URL 복구가 이미 선택한 외부 닫기 초점을 빼앗지 않는다.
it("preserves external Close focus through URL recovery", async () => {
  await navigate('/app/referral?actorId=other&keep=recovery#link'); const outside = element('.referral-close'); outside.focus();
  await click('.referral-content .button'); await ready(); expect(document.activeElement).toBe(outside); expect(router.state.location.search).toBe('?keep=recovery');
});
// 기능 : 재조회로 사라진 URL의 조합 상태를 다음 현재 복사에 적용하지 않는다.
it("discards input composition when the current referral is reread", async () => {
  await ready(); const write = writer(); await act(async () => element('[data-referral-url]').dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })));
  await act(async () => { await flow.query.refetch(); }); await ready(); await click('[data-copy-referral]'); expect(write).toHaveBeenCalledTimes(1);
});
// 기능 : 중첩 안내의 종료 확정 키가 즉시 Back을 실행하지 않고 명시 닫기는 다음 복사를 잠그지 않는다.
it("isolates boundary compositionend from Back activation", async () => {
  await ready(); await click('[aria-label="Share on Twitter"]'); const back = element('dialog .button');
  await act(async () => {
    back.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })); back.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    const key = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }); back.dispatchEvent(key); expect(key.defaultPrevented).toBe(true); back.click();
  }); expect(document.querySelector('dialog')).not.toBeNull(); await click('dialog .dialog__close'); writer(); await click('[data-copy-referral]'); expect(flow.status).toBe('success');
});
// 기능 : 같은 처리 구간에서 공유 안내를 연 뒤 배경 X가 새 안내를 건너뛰어 화면을 종료하지 않는다.
it("keeps the first local boundary ahead of an immediate page Close", async () => {
  await ready(); await act(async () => { element('[aria-label="Share on Twitter"]').click(); element('.referral-close').click(); });
  expect(router.state.location.pathname).toBe('/app/referral'); expect(element('dialog').textContent).toContain('Twitter sharing');
  await click('dialog .dialog__close'); await click('.referral-close'); expect(router.state.location.pathname).toBe('/app');
});
// 기능 : 재조회 전 Promise의 거부/finally가 새 복사의 잠금·결과를 지우지 못하게 한다.
it("keeps a fresh pending copy locked when a pre-refetch write rejects late", async () => {
  await ready(); let rejectOld!: (error: Error) => void; const old = writer(vi.fn(() => new Promise<void>((_resolve, reject) => { rejectOld = reject; })));
  await click('[data-copy-referral]'); expect(old).toHaveBeenCalledTimes(1);
  await act(async () => { await flow.query.refetch(); }); await ready();
  let resolveNew!: () => void; const fresh = writer(vi.fn(() => new Promise<void>(resolve => { resolveNew = resolve; })));
  await click('[data-copy-referral]'); await act(async () => { rejectOld(new Error('old memory write')); }); expect(flow.status).toBe('pending');
  await act(async () => { expect(await flow.copy()).toBe(false); }); expect(fresh).toHaveBeenCalledTimes(1);
  await act(async () => resolveNew()); expect(flow.status).toBe('success'); expect(flow.error).toBeNull();
});
// 기능 : 현재 안내의 재조회와 새 방문 이후 이전 화면 종료 잠금이 남지 않는다.
it("releases the boundary page lock on a new read and new visit", async () => {
  await ready(); await click('[aria-label="Share on Twitter"]'); await act(async () => { await flow.query.refetch(); }); await ready();
  expect(document.querySelector('dialog')).toBeNull(); await click('.referral-close'); expect(router.state.location.pathname).toBe('/app');
  await navigate('/app/referral'); await ready(); await click('[aria-label="Share on Twitter"]'); await navigate('/app/referral?new=visit'); await ready();
  await click('.referral-close'); expect(router.state.location.pathname).toBe('/app');
});
