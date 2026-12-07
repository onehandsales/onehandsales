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

it("blocks old copy immediately after real history changes before React cleanup", async () => {
  await ready(); const old = flow, write = writer();
  await act(async () => { const moved = router.navigate("/app/referral?keep=new"); await old.copy(); await moved; });
  expect(write).not.toHaveBeenCalled(); await ready(); await click("[data-copy-referral]"); expect(write).toHaveBeenCalledTimes(1);
});
it("blocks previous lookup controls synchronously while the current query refetches", async () => {
  await ready(); const old = flow, write = writer();
  await act(async () => { const lookup = old.query.refetch(); await old.copy(); await lookup; });
  expect(write).not.toHaveBeenCalled();
});
it("does not let an old notice dismiss a new pending or completed copy", async () => {
  await ready(); writer(); await click("[data-copy-referral]"); const dismiss = flow.dismiss;
  let resolve!: () => void; writer(vi.fn(() => new Promise<void>(done => { resolve = done; })));
  await click("[data-copy-referral]"); await act(async () => dismiss());
  expect(flow.status).toBe("pending"); await act(async () => resolve()); expect(flow.status).toBe("success");
  await act(async () => dismiss()); expect(flow.status).toBe("success");
});
it("does not let a closed dialog callback close a newly opened boundary", async () => {
  await ready(); await click('[aria-label="Share on Twitter"]'); const oldClose = closeDialog;
  await click("dialog .button"); await click('[aria-label="Share on Facebook"]');
  await act(async () => oldClose()); expect(element("dialog").textContent).toContain("Facebook sharing");
});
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
it("keeps a local boundary and focus through memory offline reconnect", async () => {
  await ready(); await click('[aria-label="Share on LinkedIn"]'); const heading = element("[data-dialog-heading]");
  await act(async () => { onlineManager.setOnline(false); onlineManager.setOnline(true); });
  expect(flow.query.isFetching).toBe(false); expect(document.activeElement).toBe(heading);
  await click("dialog .button"); await navigate("/app/referral?fresh=1"); await ready(); expect(document.querySelector("dialog")).toBeNull();
});
it("retries only a current read failure offline and rejects its previous retry after recovery", async () => {
  await act(async () => onlineManager.setOnline(false)); await choose('.preview-tools label:nth-of-type(3) select', 'read-error');
  await waitFor(() => expect(flow.query.isError).toBe(true)); const retry = flow.retry;
  await click('.referral-state .button'); await ready();
  await act(async () => expect(retry()).toBe(false)); expect(flow.query.isFetching).toBe(false);
});
