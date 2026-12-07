import { act, type MouseEvent } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { onlineManager } from "@tanstack/react-query";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";
import * as hooks from "@/features/perks/hooks/use-perks";
import * as dialogs from "@/components/ui/dialog";

const original = hooks.usePerks, originalDialog = dialogs.Dialog;
let query: ReturnType<typeof original>, closeDialog: () => void;
beforeEach(() => {
  vi.spyOn(hooks, "usePerks").mockImplementation((...args) => { query = original(...args); return query; });
  vi.spyOn(dialogs, "Dialog").mockImplementation(props => { closeDialog = props.onClose; return originalDialog(props); });
});
const { element, click, navigate, choose, waitFor } = setupPreviewApp("/app/perks?keep=life#cards", true);
afterEach(() => onlineManager.setOnline(true));
// 기능 : 실제 현재 카탈로그가 준비된 뒤만 후속 조작을 검사한다.
async function ready() { await waitFor(() => expect(element("[data-perks-catalog]")).toBeTruthy()); }
// 기능 : React 정리 전후의 동일 콜백을 검사하고 DOM 분리로 이벤트가 사라지는 우연에 의존하지 않는다.
function captureClick(node: HTMLElement) {
  const key = Object.keys(node).find(value => value.startsWith("__reactProps$"))!;
  const props = (node as unknown as Record<string, { onClick: (event: MouseEvent<HTMLElement>) => void }>)[key]!;
  // 기능 : Link의 기본 이동도 실제 이벤트처럼 preventDefault 결과를 소비하게 한다.
  return () => { const event = { currentTarget: node, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, button: 0 }; props.onClick(event as MouseEvent<HTMLElement>); };
}
// 기능 : 같은 방문의 중복 Open에서는 최초 CTA와 진입 초점만 유지한다.
it("locks the first CTA before a second open in the same processing turn", async () => {
  await ready(); await act(async () => { element('[data-perk-cta="pollen-membership"]').click(); element('[data-perk-cta="stride-insurance"]').click(); });
  expect(element("dialog").textContent).toContain("Pollen"); await click("dialog .dialog__close"); expect(document.activeElement).toBe(element('[data-perk-cta="pollen-membership"]'));
});
// 기능 : 실제 이동 직후 이전 CTA·Dashboard 콜백은 새 방문을 바꾸지 않는다.
it("rejects old CTA and dashboard callbacks immediately after navigation", async () => {
  await ready(); const open = captureClick(element('[data-perk-cta="stride-insurance"]')), back = captureClick(element('[data-perks-dashboard]'));
  await act(async () => { const moved = router.navigate('/app/perks?keep=new'); open(); back(); await moved; });
  expect(router.state.location.search).toBe('?keep=new'); await ready(); expect(document.querySelector('dialog')).toBeNull();
});
// 기능 : Query 시작과 같은 처리 구간에 과거 카탈로그의 CTA를 열지 않는다.
it("blocks old cards synchronously while their current query refetches", async () => {
  await ready(); const open = captureClick(element('[data-perk-cta="stride-insurance"]'));
  await act(async () => { const read = query.refetch(); open(); await read; }); expect(document.querySelector('dialog')).toBeNull();
});
// 기능 : 과거 Close가 새 CTA 안내를 닫지 않게 한다.
it("isolates an old close from a reopened destination", async () => {
  await ready(); await click('[data-perk-cta="pollen-membership"]'); const oldClose = closeDialog;
  await click('dialog .dialog__close'); await click('[data-perk-cta="stride-insurance"]');
  await act(async () => oldClose()); expect(element('dialog').textContent).toContain('Stride');
});
// 기능 : 복구 뒤 이전 Retry는 새로운 조회·초점 이동을 시작하지 않는다.
it("rejects obsolete read Retry after recovery and preserves offline local reads", async () => {
  await act(async () => onlineManager.setOnline(false)); await choose('.preview-tools label:nth-of-type(3) select', 'read-error');
  await waitFor(() => expect(query.isError).toBe(true)); const retry = captureClick(element('.perks-state .button'));
  await click('.perks-state .button'); await ready(); element('[data-perks-dashboard]').focus();
  await act(async () => retry()); expect(query.isFetching).toBe(false); expect(document.activeElement).toBe(element('[data-perks-dashboard]'));
});
// 기능 : 헤더 조합 종료 직후 확정 키를 막고 일반 Enter 및 새 방문의 이동을 허용한다.
it("blocks header compositionend confirmation without trapping later navigation", async () => {
  await ready(); const target = element('[data-perks-dashboard]');
  await act(async () => {
    target.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })); target.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }); target.dispatchEvent(event); expect(event.defaultPrevented).toBe(true); target.click();
  }); expect(router.state.location.pathname).toBe('/app/perks'); await click('[data-perks-dashboard]'); expect(router.state.location.pathname).toBe('/app');
});
// 기능 : URL 복구와 늦은 제목 처리가 외부 헤더 초점을 빼앗지 않는다.
it("preserves an external focus through invalid URL recovery", async () => {
  await navigate('/app/perks?workspaceId=other&keep=1#cards'); const outside = element('[data-perks-dashboard]'); outside.focus();
  await click('.perks-state .button'); await ready(); expect(document.activeElement).toBe(outside); expect(router.state.location.search).toBe('?keep=1');
});

// 기능 : 메모리 reconnect는 열린 안내와 현재 조회를 초기화하지 않으며 외부 초점은 유지한다.
it("keeps a current notice across reconnect without refetching or stealing focus", async () => {
  await ready(); await click('[data-perk-cta="stride-insurance"]'); const readId = query.readId, dialog = element('dialog');
  await act(async () => { onlineManager.setOnline(false); onlineManager.setOnline(true); });
  expect(query.readId).toBe(readId); expect(element('dialog')).toBe(dialog);
  const outside = element('[data-perks-dashboard]'); outside.focus(); await click('dialog .dialog__close'); expect(document.activeElement).toBe(outside);
});
// 기능 : 모달의 종료 확정 키와 이전 조합 이벤트는 재열린 안내나 상위 이동을 조작하지 않는다.
it("isolates modal composition settling and ordinary Enter after reopening", async () => {
  await ready(); await click('[data-perk-cta="pollen-membership"]'); const back = element('dialog .dialog__footer button');
  await act(async () => {
    back.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })); back.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    const key = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }); back.dispatchEvent(key); expect(key.defaultPrevented).toBe(true); back.click();
  }); expect(document.querySelector('dialog')).not.toBeNull(); await click('dialog .dialog__close'); await click('[data-perk-cta="stride-insurance"]');
  await act(async () => { const key = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }); element('dialog .dialog__footer button').dispatchEvent(key); expect(key.defaultPrevented).toBe(false); });
  await click('dialog .dialog__footer button'); expect(document.activeElement).toBe(element('[data-perk-cta="stride-insurance"]'));
});
// 기능 : 읽기로 사라진 카드의 조합 잠금은 새 카탈로그로 넘어가지 않는다.
it("drops card composition when its query becomes a new read", async () => {
  await ready(); await act(async () => element('[data-perk-cta="pollen-membership"]').dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })));
  await act(async () => { await query.refetch(); }); await ready(); await click('[data-perk-cta="stride-insurance"]'); expect(element('dialog').textContent).toContain('Stride');
});
// 기능 : CTA 안내의 동기 Open이 배경 Dashboard 이동보다 우선하고 명시 닫기 뒤 이동을 허용한다.
it("keeps the first CTA notice ahead of immediate dashboard activation", async () => {
  await ready(); await act(async () => { element('[data-perk-cta="pollen-membership"]').click(); element('[data-perks-dashboard]').click(); });
  expect(router.state.location.pathname).toBe('/app/perks'); expect(element('dialog').textContent).toContain('Pollen');
  await click('dialog .dialog__close'); await click('[data-perks-dashboard]'); expect(router.state.location.pathname).toBe('/app');
});
// 기능 : 조회/방문 변경으로 사라진 CTA 안내의 Dashboard 잠금을 다음 화면에 남기지 않는다.
it("releases the CTA page lock on a new read and new visit", async () => {
  await ready(); await click('[data-perk-cta="pollen-membership"]'); await act(async () => { await query.refetch(); }); await ready();
  expect(document.querySelector('dialog')).toBeNull(); await click('[data-perks-dashboard]'); expect(router.state.location.pathname).toBe('/app');
  await navigate('/app/perks'); await ready(); await click('[data-perk-cta="pollen-membership"]'); await navigate('/app/perks?new=visit'); await ready();
  await click('[data-perks-dashboard]'); expect(router.state.location.pathname).toBe('/app');
});
