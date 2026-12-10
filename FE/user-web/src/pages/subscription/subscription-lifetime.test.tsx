import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";
import * as subscriptionHook from "@/features/product-subscription/hooks/use-subscription";
import * as subscriptionContext from "@/features/product-subscription/data/subscription-context";

let flow: ReturnType<typeof subscriptionHook.useSubscription>;
const original = subscriptionHook.useSubscription;
let store: ReturnType<typeof subscriptionContext.useSubscriptionStore>["store"];
const originalContext = subscriptionContext.useSubscriptionStore;
beforeEach(() => {
  vi.spyOn(subscriptionHook, "useSubscription").mockImplementation((...args) => { flow = original(...args); return flow; });
  vi.spyOn(subscriptionContext, "useSubscriptionStore").mockImplementation(() => { const value = originalContext(); store = value.store; return value; });
});
const { click, choose, element, waitFor } = setupPreviewApp("/app/settings/subscription?keep=1#billing", true);

// 기능 : 렌더 전 선택과 추가 확인이 마지막 입력을 소비하며 저장은 명시적 마지막 단계에서만 수행한다.
it("uses the latest cycle, fixture and checkbox before rendering", async () => {
  await click("[data-open-subscription]"); await click('[data-plan="starter"]'); await click("[data-choose-plan]");
  await act(async () => { flow.selectCycle("monthly"); flow.selectFixture("virtual-valid"); expect(flow.begin()).toBe(true); });
  expect(flow.intent?.cycle).toBe("monthly");
  await act(async () => { flow.setChecked(true); await flow.verify(); });
  expect(flow.step).toBe("summary"); expect(document.querySelector("[data-subscription-id]")).toBeNull();
});

// 기능 : 닫힌 방문과 이전 모달의 콜백이 재열린 가입 입력을 바꾸지 않는다.
it("rejects old modal callbacks and actual history changes before React cleanup", async () => {
  await click("[data-open-subscription]"); const old = flow;
  await act(async () => flow.close()); await click("[data-open-subscription]");
  await act(async () => { old.close(); old.selectPlan("starter"); old.choose(); });
  expect(flow.step).toBe("plans"); expect(flow.plan).toBe("professional");
  await click('[data-plan="starter"]'); await click("[data-choose-plan]"); await choose("[data-virtual-card]", "virtual-valid");
  const previous = flow;
  await act(async () => { const moving = router.navigate("/app/settings/subscription?keep=1#billing"); expect(previous.begin()).toBe(false); await moving; });
  await waitFor(() => expect(element("[data-open-subscription]")).toBeTruthy()); expect(document.querySelector("dialog")).toBeNull();
});

// 기능 : 조합 종료 직후 확인 키만 차단하고 일반 버튼 Enter는 허용한다.
it("blocks compositionend Enter and keyCode229 without blocking ordinary Enter", async () => {
  await click("[data-open-subscription]"); const button = element("[data-choose-plan]");
  await act(async () => {
    button.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    button.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
    const key = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }); button.dispatchEvent(key); expect(key.defaultPrevented).toBe(true);
  });
  await act(async () => {
    const ordinary = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }); button.dispatchEvent(ordinary); expect(ordinary.defaultPrevented).toBe(false);
    const ime = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }); button.dispatchEvent(ime); expect(ime.defaultPrevented).toBe(true);
  });
});

// 기능 : 처리 중 이전 입력·중복 확정이 최초 가격/요청을 바꾸지 않으며 확정 후 조회만 복구한다.
it("locks the first intent synchronously and recovers only its saved IDs", async () => {
  await choose("[data-subscription-scenario]", "after-save-read-error"); await waitFor(() => expect(flow.isReady()).toBe(true));
  await click("[data-open-subscription]"); await click('[data-plan="starter"]'); await click("[data-choose-plan]");
  await choose("[data-virtual-card]", "virtual-valid"); await click("[data-subscribe]"); await click("[data-human]"); await click("[data-verify]");
  await waitFor(() => expect(flow.step).toBe("summary")); const request = flow.intent!.id, old = flow;
  await act(async () => { const pending = flow.commit(); old.selectCycle("monthly"); old.editPayment(); void old.commit(); await pending; });
  expect(flow.step).toBe("reload-error"); expect(flow.intent!.id).toBe(request); expect(flow.cycle).toBe("yearly");
  await act(async () => flow.commit()); expect(flow.step).toBe("closed");
  expect(flow.query.data?.subscription).toMatchObject({ requestId: request, totalMinor: 25200 }); expect(flow.query.data?.receipts).toHaveLength(1);
});

// 기능 : 재조회 중 이전 진입을 막고 실패를 복구한 뒤 옛 Retry를 실행하지 않는다.
it("requires current idle data and rejects a recovered Retry", async () => {
  const previous = flow;
  await act(async () => { const loading = flow.query.refetch(); previous.open(); await loading; }); expect(flow.step).toBe("closed");
  await choose("[data-subscription-scenario]", "read-error"); await waitFor(() => expect(flow.query.error).toBeTruthy()); const failed = flow;
  await act(async () => { expect(flow.retry()).toBe(true); }); await waitFor(() => expect(flow.isReady()).toBe(true));
  await act(async () => { expect(failed.retry()).toBe(false); }); expect(flow.query.isFetching).toBe(false);
});

// 기능 : 실제 새 이력 직후 늦은 확인 완료가 새 방문에 요약이나 저장을 만들지 않는다.
it("aborts verification at the actual router boundary", async () => {
  await click("[data-open-subscription]"); await click('[data-plan="starter"]'); await click("[data-choose-plan]"); await choose("[data-virtual-card]", "virtual-valid"); await click("[data-subscribe]"); await click("[data-human]");
  await act(async () => { const pending = flow.verify(); await router.navigate("/app/settings/subscription?keep=2#billing"); await pending; });
  await waitFor(() => expect(flow.isReady()).toBe(true)); expect(flow.step).toBe("closed"); expect(flow.query.data?.receipts).toHaveLength(0);
});

// 기능 : 렌더 전 이탈·같은 이력 복귀도 기존 초안이 아닌 새 방문으로 처리한다.
it("discards checkout through an immediate leave and POP to the same history entry", async () => {
  await click("[data-open-subscription]"); await click('[data-plan="starter"]'); const old = flow;
  await act(async () => { await router.navigate("/app/settings/profile"); await router.navigate(-1); });
  await waitFor(() => expect(flow.isReady()).toBe(true));
  expect(flow.step).toBe("closed"); await act(async () => old.choose()); expect(flow.step).toBe("closed");
});

// 기능 : 같은 history 복귀의 보조 안내는 남지 않고 다른 방문의 초점을 예약하지 않는다.
it("discards auxiliary dialogs through the same history round trip", async () => {
  await click(".subscription-trial .subscription-text-link"); expect(element("dialog").textContent).toContain("Contact Support");
  await act(async () => { await router.navigate("/app/settings/profile"); await router.navigate(-1); });
  await waitFor(() => expect(flow.isReady()).toBe(true)); expect(document.querySelector("dialog")).toBeNull();
});

// 기능 : 재조회 재실패는 현재 Retry로, 복구는 제목으로 소유 초점만 돌리고 외부 초점은 보존한다.
it("restores owned lookup focus on failure and recovery without stealing external focus", async () => {
  await choose("[data-subscription-scenario]", "read-error"); await waitFor(() => expect(flow.query.error).toBeTruthy());
  const read = store.read;
  vi.spyOn(store, "read").mockImplementationOnce(async (...args) => { await read(...args); throw new Error("Repeated lookup failure"); });
  await act(async () => element("[data-retry-subscription]").focus()); await click("[data-retry-subscription]");
  await waitFor(() => expect(flow.query.error?.message).toBe("Repeated lookup failure"));
  expect(document.activeElement).toBe(element("[data-retry-subscription]"));
  await click("[data-retry-subscription]"); await waitFor(() => expect(flow.isReady()).toBe(true));
  expect(document.activeElement).toBe(element(".product-subscription > h2"));
  await choose("[data-subscription-scenario]", "normal"); await choose("[data-subscription-scenario]", "read-error");
  await waitFor(() => expect(flow.query.error).toBeTruthy());
  await act(async () => element("[data-retry-subscription]").focus()); await click("[data-retry-subscription]");
  const outside = element("[data-subscription-scenario]"); await act(async () => outside.focus());
  await waitFor(() => expect(flow.isReady()).toBe(true)); expect(document.activeElement).toBe(outside);
});

// 기능 : 이탈한 모달 정리가 앱 공통 진입점으로 이전 방문의 초점을 복귀시키지 않는다.
it("does not restore an expired dialog trigger across history changes", async () => {
  const outside = element(".preview-tools label:first-of-type select"); await act(async () => outside.focus());
  await click(".subscription-trial .subscription-text-link"); const focus = vi.spyOn(outside, "focus");
  await act(async () => { await router.navigate("/app/settings/subscription?keep=2#billing"); });
  await waitFor(() => expect(flow.isReady()).toBe(true)); expect(focus).not.toHaveBeenCalled();
});

// 기능 : 클릭이 초점을 옮기지 않아도 가입/안내의 실제 진입점으로 복귀하고 외부 이동은 보존한다.
it.each(["[data-open-subscription]", ".subscription-trial .subscription-text-link"])("returns to the actual unfocused dialog trigger %s", async trigger => {
  const button = element(trigger), outside = element(".preview-tools label:first-of-type select");
  await act(async () => outside.focus()); await click(trigger); await click("dialog .dialog__close");
  expect(document.activeElement).toBe(button);
  await click(trigger); await act(async () => outside.focus()); await click("dialog .dialog__close");
  expect(document.activeElement).toBe(outside);
});

// 기능 : 영수증 읽기 창도 실제 행에서 진입하고 닫기는 같은 행으로만 복귀한다.
it("returns to the actual receipt trigger without creating another subscription", async () => {
  await click("[data-open-subscription]"); await click('[data-plan="starter"]'); await click("[data-choose-plan]"); await choose("[data-virtual-card]", "virtual-valid");
  await click("[data-subscribe]"); await click("[data-human]"); await click("[data-verify]");
  await waitFor(() => expect(flow.step).toBe("summary")); await act(async () => flow.commit());
  const receipt = element("[data-receipt-id]"); await act(async () => element(".preview-tools label:first-of-type select").focus());
  await click("[data-receipt-id]"); await click("dialog .dialog__close");
  expect(document.activeElement).toBe(receipt); expect(flow.query.data?.receipts).toHaveLength(1);
  const id = receipt.dataset.receiptId;
  await click("[data-receipt-id]");
  let reading: ReturnType<typeof flow.query.refetch>;
  await act(async () => { reading = flow.query.refetch(); }); await waitFor(() => expect(flow.query.isFetching).toBe(true));
  await click("dialog .dialog__close"); await act(async () => { await reading; }); await waitFor(() => expect(flow.isReady()).toBe(true));
  expect(element("[data-receipt-id]").dataset.receiptId).toBe(id); expect(document.activeElement === element("[data-receipt-id]")).toBe(true);
  await click("[data-receipt-id]");
  const read = store.read; vi.spyOn(store, "read").mockImplementationOnce(async (...args) => { await read(...args); throw new Error("Receipt list failed"); });
  await act(async () => { reading = flow.query.refetch(); }); await waitFor(() => expect(flow.query.isFetching).toBe(true));
  await click("dialog .dialog__close"); await act(async () => { await reading; }); await waitFor(() => expect(flow.query.error).toBeTruthy());
  expect(document.activeElement === element("[data-retry-subscription]")).toBe(true);
  await click("[data-retry-subscription]"); const outside = element(".preview-tools label:first-of-type select"); await act(async () => outside.focus());
  await waitFor(() => expect(flow.isReady()).toBe(true)); expect(document.activeElement === outside).toBe(true); expect(flow.query.data?.receipts).toHaveLength(1);
});

// 기능 : 현재 조회가 시작된 직후 이전 가입 제어는 저장뿐 아니라 외부 초점 변경도 하지 않는다.
it("blocks checkout focus side effects immediately when a read starts", async () => {
  await click("[data-open-subscription]"); await click('[data-plan="starter"]'); await click("[data-choose-plan]");
  await choose("[data-virtual-card]", "virtual-valid"); const outside = element(".preview-tools label:first-of-type select");
  await act(async () => { outside.focus(); const reading = flow.query.refetch(); element("[data-subscribe]").click(); expect(document.activeElement).toBe(outside); await reading; });
  expect(flow.step).toBe("checkout"); expect(flow.intent).toBeNull();
});

// 기능 : 활성 가입/중첩 확인창에서 현재 조회 오류만 재시도하고 가상 입력과 단계를 보존한다.
it.each(["checkout", "verification"])("recovers a current lookup inside the active %s dialog", async step => {
  await click("[data-open-subscription]"); await click('[data-plan="starter"]'); await click("[data-choose-plan]"); await choose("[data-virtual-card]", "virtual-valid");
  if (step === "verification") await click("[data-subscribe]");
  vi.spyOn(store, "read").mockRejectedValueOnce(new Error("Current lookup failed"));
  await act(async () => { await flow.query.refetch(); }); await waitFor(() => expect(flow.query.error).toBeTruthy());
  const dialog = step === "verification" ? ".subscription-verification" : ".subscription-checkout";
  expect(element(dialog).querySelector("[data-retry-current-subscription]")).toBeTruthy();
  await click(`${dialog} [data-retry-current-subscription]`); await waitFor(() => expect(flow.isReady()).toBe(true));
  if (step === "verification") expect(flow.fixture).toBe("virtual-valid"); else expect(element<HTMLInputElement>("[data-card-number]").value.replace(/\s/g, "")).toBe("4242424242424242"); expect(flow.step).toBe(step); expect(flow.query.data?.receipts).toHaveLength(0);
  expect(document.activeElement).toBe(element(`${dialog} [data-dialog-heading]`));
});
