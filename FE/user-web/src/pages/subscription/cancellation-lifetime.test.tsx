import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";
import * as cancellationHook from "@/features/product-subscription/hooks/use-cancellation";
import * as subscriptionHook from "@/features/product-subscription/hooks/use-subscription";
import * as subscriptionContext from "@/features/product-subscription/data/subscription-context";
import { onlineManager } from "@tanstack/react-query";

let flow: ReturnType<typeof cancellationHook.useCancellation>;
const original = cancellationHook.useCancellation;
let subscription: ReturnType<typeof subscriptionHook.useSubscription>;
const originalSubscription = subscriptionHook.useSubscription;
let store: ReturnType<typeof subscriptionContext.useSubscriptionStore>["store"];
const originalContext = subscriptionContext.useSubscriptionStore;
beforeEach(() => {
  vi.spyOn(cancellationHook, "useCancellation").mockImplementation((...args) => { flow = original(...args); return flow; });
  vi.spyOn(subscriptionHook, "useSubscription").mockImplementation((...args) => { subscription = originalSubscription(...args); return subscription; });
  vi.spyOn(subscriptionContext, "useSubscriptionStore").mockImplementation(() => { const value = originalContext(); store = value.store; return value; });
});
const { click, choose, element, waitFor } = setupPreviewApp("/app/settings/subscription?keep=1#billing", true);

// 기능 : 승인된 G79 목 가입으로 같은 구독의 G80 사유 단계까지 준비한다.
async function prepare() {
  await click("[data-open-subscription]"); await click('[data-plan="starter"]'); await click("[data-choose-plan]");
  await choose("[data-virtual-card]", "virtual-valid"); await click("[data-subscribe]"); await click("[data-human]"); await click("[data-verify]");
  await waitFor(() => expect(document.querySelector("[data-confirm-subscription]")).toBeTruthy()); await click("[data-confirm-subscription]");
  await waitFor(() => expect(document.querySelector("[data-open-cancellation]")).toBeTruthy());
  await click("[data-open-cancellation]"); await click("[data-continue-cancel]"); await click("[data-continue-reason]");
}

// 기능 : 렌더 전에 바뀐 사유와 답변을 첫 저장에 고정하고 중복 호출을 한 결과로 제한한다.
it("captures the latest reason and feedback before rendering", async () => {
  await prepare();
  await act(async () => { flow.selectReason("no-work"); const saving = flow.schedule(); void flow.schedule(); await saving; });
  expect(flow.step).toBe("feedback"); expect(flow.cancellation?.reason).toBe("no-work");
  await act(async () => { flow.editAnswer(" 새 답변\n🙂 "); const saving = flow.submitFeedback(); void flow.submitFeedback(); await saving; });
  expect(flow.step).toBe("thanks");
  await act(async () => flow.close()); await click("[data-open-cancellation-feedback]");
  expect(flow.answer).toBe("새 답변\n🙂"); expect(document.querySelectorAll("[data-receipt-id]")).toHaveLength(1);
});

// 기능 : 닫힌 모달과 실제 새 이력의 이전 제어가 새 예약이나 입력을 만들지 않는다.
it("rejects old modal and router callbacks before cleanup", async () => {
  await prepare(); const old = flow;
  await act(async () => flow.close()); await click("[data-open-cancellation]");
  await act(async () => { old.close(); old.selectReason("no-work"); void old.schedule(); });
  expect(flow.step).toBe("impact"); expect(flow.reason).toBe("");
  await click("[data-continue-cancel]"); await click("[data-continue-reason]"); await click('[value="no-work"]'); const previous = flow;
  await act(async () => { const moving = router.navigate("/app/settings/subscription?keep=1#billing"); await previous.schedule(); await moving; });
  await waitFor(() => expect(document.querySelector("[data-open-cancellation]")).toBeTruthy());
  expect(document.querySelector("[data-cancellation-id]")).toBeNull(); expect(document.querySelector("dialog")).toBeNull();
});

// 기능 : 조합 종료 직후 확정 키와 229를 차단하되 일반 Enter는 버튼의 기본 동작으로 남긴다.
it("guards compositionend and 229 without swallowing ordinary Enter", async () => {
  await prepare(); const button = element("[data-confirm-cancellation]");
  await act(async () => {
    button.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); button.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
    const key = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }); button.dispatchEvent(key); expect(key.defaultPrevented).toBe(true);
  });
  await act(async () => {
    const key = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }); button.dispatchEvent(key); expect(key.defaultPrevented).toBe(true);
    const ordinary = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }); button.dispatchEvent(ordinary); expect(ordinary.defaultPrevented).toBe(false);
  });
});

// 기능 : 실패한 예약/응답의 첫 값과 요청을 잠그며 Back·동일 값에서는 유지한다.
it("keeps first failed inputs and separates committed lookup retries", async () => {
  await prepare(); await act(async () => flow.close()); await choose("[data-subscription-scenario]", "cancel-error");
  await waitFor(() => expect(element<HTMLButtonElement>("[data-open-cancellation]").disabled).toBe(false));
  await click("[data-open-cancellation]"); await click("[data-continue-cancel]"); await click("[data-continue-reason]");
  const before = flow;
  await act(async () => { flow.selectReason("no-work"); const pending = flow.schedule(); before.selectReason("too-expensive"); before.move("offer"); await pending; });
  const request = flow.request!.id; expect(flow.reason).toBe("no-work"); expect(flow.error).toContain("Unable");
  await act(async () => flow.move("offer")); await click("[data-continue-reason]");
  await act(async () => { flow.selectReason("no-work"); expect(flow.request!.id).toBe(request); await flow.schedule(); });
  const cancellation = flow.cancellation!; expect(cancellation.requestId).toBe(request);
  await act(async () => flow.close()); await choose("[data-subscription-scenario]", "feedback-read-error");
  await waitFor(() => expect(element<HTMLButtonElement>("[data-open-cancellation-feedback]").disabled).toBe(false)); await click("[data-open-cancellation-feedback]");
  await act(async () => { flow.editAnswer("No\n🙂"); await flow.submitFeedback(); });
  expect(flow.step).toBe("feedback-reload-error"); const feedbackRequest = flow.request!.id, failed = flow;
  await act(async () => { const pending = flow.submitFeedback(); failed.editAnswer("wrong"); void failed.submitFeedback(); await pending; });
  expect(flow.step).toBe("thanks"); expect(flow.answer).toBe("No\n🙂"); expect(flow.cancellation).toEqual(cancellation);
  expect(feedbackRequest).toContain("feedback-attempt");
});

// 기능 : 실제 이탈과 같은 이력 복귀가 이전 요청·제어를 즉시 무효화한다.
it("aborts requests and old controls on an immediate history round trip", async () => {
  await prepare(); await click('[value="no-work"]'); const previous = flow;
  await act(async () => { const pending = flow.schedule(); await router.navigate("/app/settings/profile"); await router.navigate(-1); await pending; });
  await waitFor(() => expect(document.querySelector("[data-open-cancellation]")).toBeTruthy());
  await act(async () => { previous.close(); await previous.schedule(); });
  expect(flow.step).toBe("closed"); expect(document.querySelector("[data-cancellation-id]")).toBeNull();
});

// 기능 : 유지 안내 종료는 외부 초점을 보존하고 답변의 일반 줄바꿈과 조합 확정 제출을 구분한다.
it("preserves external focus and guards feedback composition submission", async () => {
  await prepare(); await click('[data-retention="pause-reason"]');
  const external = element<HTMLSelectElement>("[data-subscription-scenario]");
  await act(async () => external.focus()); await click("[data-return-cancellation]"); expect(document.activeElement).toBe(external);
  await act(async () => { flow.selectReason("inactive-business"); await flow.schedule(); });
  await act(async () => flow.editAnswer("No\n한글")); const textarea = element<HTMLTextAreaElement>("[data-feedback-answer]");
  await act(async () => {
    const newline = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }); textarea.dispatchEvent(newline); expect(newline.defaultPrevented).toBe(false);
    textarea.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); textarea.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
    const submit = new KeyboardEvent("keydown", { key: "Enter", metaKey: true, bubbles: true, cancelable: true }); textarea.dispatchEvent(submit); expect(submit.defaultPrevented).toBe(true);
  });
  expect(flow.step).toBe("feedback"); expect(document.querySelector("[data-feedback-id]")).toBeNull();
});

// 기능 : 메모리 offline에서도 명시 조회를 진행하며 현재 조회 전 이전 예약/응답 제어는 차단한다.
it("preserves drafts through explicit reads and reconnect without allowing stale writes", async () => {
  await prepare(); await click('[value="no-work"]'); const old = flow;
  onlineManager.setOnline(false);
  try {
    await act(async () => { const reading = subscription.query.refetch(); old.selectReason("too-expensive"); await old.schedule(); await reading; });
    await waitFor(() => expect(subscription.query.isFetching).toBe(false));
    expect(flow.reason).toBe("no-work"); expect(flow.step).toBe("reason");
    const before = subscription.query.dataUpdatedAt;
    await act(async () => onlineManager.setOnline(true)); expect(subscription.query.dataUpdatedAt).toBe(before); expect(flow.step).toBe("reason");
    await act(async () => flow.schedule()); await act(async () => flow.editAnswer("preserved")); const feedback = flow;
    await act(async () => { const reading = subscription.query.refetch(); feedback.editAnswer("wrong"); await feedback.submitFeedback(); await reading; });
    expect(flow.answer).toBe("preserved"); expect(flow.step).toBe("feedback");
  } finally { onlineManager.setOnline(true); }
});

// 기능 : 사유의 일반 구독 조회는 아직 저장되지 않은 예약의 확정 조회로 표시하지 않는다.
it("labels a reason query as subscription loading before any cancellation exists", async () => {
  await prepare(); await click('[value="no-work"]');
  let reading: ReturnType<typeof subscription.query.refetch>;
  await act(async () => { reading = subscription.query.refetch(); });
  await waitFor(() => expect(subscription.query.isFetching).toBe(true));
  expect(element(".subscription-cancellation").textContent).toContain("Refreshing subscription");
  expect(element(".subscription-cancellation").textContent).not.toContain("Reloading saved cancellation");
  await act(async () => { await reading; }); expect(flow.cancellation).toBeNull(); expect(flow.reason).toBe("no-work");
});

// 기능 : 조회 시작 직후 이전 설문 제출이 저장이나 입력 오류 초점 이동을 일으키지 않는다.
it("blocks feedback focus side effects immediately when a read starts", async () => {
  await prepare(); await act(async () => { flow.selectReason("no-work"); await flow.schedule(); });
  const outside = element(".preview-tools label:first-of-type select");
  await act(async () => { outside.focus(); const reading = subscription.query.refetch(); element(".cancellation-survey-body form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); expect(document.activeElement).toBe(outside); await reading; });
  expect(flow.step).toBe("feedback"); expect(flow.error).toBeNull(); expect(subscription.query.data?.feedback).toBeNull();
});

// 기능 : 설문이 열린 조회 오류를 답변 오류와 분리하고 같은 창에서 초안/예약을 유지한 채 복구한다.
it("recovers current lookup inside feedback without losing the answer or external focus", async () => {
  await prepare(); await act(async () => { flow.selectReason("no-work"); await flow.schedule(); }); await act(async () => flow.editAnswer("kept"));
  const cancellation = flow.cancellation;
  vi.spyOn(store, "read").mockRejectedValueOnce(new Error("Current lookup failed"));
  await act(async () => { await subscription.query.refetch(); }); await waitFor(() => expect(subscription.query.error).toBeTruthy());
  expect(element(".subscription-cancellation").querySelector("[data-retry-current-subscription]")).toBeTruthy();
  expect(element("[data-feedback-answer]").getAttribute("aria-invalid")).toBe("false");
  await click(".subscription-cancellation [data-retry-current-subscription]");
  const outside = element(".preview-tools label:first-of-type select"); await act(async () => outside.focus());
  await waitFor(() => expect(subscription.isReady()).toBe(true)); expect(document.activeElement).toBe(outside);
  expect(flow.answer).toBe("kept"); expect(flow.cancellation).toEqual(cancellation); expect(subscription.query.data?.feedback).toBeNull();
});
