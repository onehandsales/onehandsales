import { act } from "react";
import { expect, it } from "vitest";
import { onlineManager } from "@tanstack/react-query";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "@/app/router/router";
const {element,click,choose,input,navigate,waitFor}=setupPreviewApp("/app/settings/subscription?keep=1#billing");
const close='.subscription-checkout>.dialog__surface>.dialog__header>.dialog__close';
// 기능 : 실제 플랜 선택·가상 카드 검증을 거쳐 추가 확인에 진입한다.
async function start(cycle="monthly") { await waitFor(()=>expect(element<HTMLButtonElement>('[data-open-subscription]').disabled).toBe(false));await act(async()=>element('[data-open-subscription]').focus());await click('[data-open-subscription]');await click('[data-plan="starter"]');await click('[data-choose-plan]');await click(`[data-cycle="${cycle}"]`);await choose('[data-virtual-card]',"virtual-valid");await click('[data-subscribe]'); }
// 기능 : 추가 확인 완료가 구독 저장과 다른 단계임을 유지하며 요약에 도달한다.
async function confirm() {await click('[data-human]');await click('[data-verify]');await waitFor(()=>expect(element('[data-confirm-subscription]').textContent).toBe("Subscribe"));}
// 기능 : 원본의 월/연 선택과 실제 저장·영수증 재조회·재진입을 연결한다.
it("saves Starter and reloads the same subscription and receipt without changing URL context",async()=>{
 await start("yearly");await confirm();expect(document.querySelector('[data-subscription-id]')).toBeNull();expect(element('[data-total-minor]').getAttribute('data-total-minor')).toBe("25200");
 const amount = element('[data-total-minor]');
 const submit = element('[data-confirm-subscription]');
 expect(Boolean(amount.compareDocumentPosition(submit) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
 await click('[data-confirm-subscription]');await click('[data-confirm-subscription]');await waitFor(()=>expect(element('[data-subscription-id]').textContent).toContain("$252.00"));const id=element('[data-subscription-id]').getAttribute('data-subscription-id'),receipt=element('[data-receipt-id]').getAttribute('data-receipt-id');
 expect(window.location.search).toBe("?keep=1");expect(window.location.hash).toBe("#billing");expect(document.querySelectorAll('[data-receipt-id]')).toHaveLength(1);expect(document.activeElement===element('.product-subscription>h2')).toBe(true);
 await click('[data-receipt-id]');expect(element('.subscription-receipt-detail').textContent).toContain('$252.00');expect(element('dialog').textContent).not.toContain(id);await click('dialog .dialog__close');
 await navigate('/app/settings/profile');await navigate('/app/settings/subscription');await waitFor(()=>expect(element('[data-subscription-id]').getAttribute('data-subscription-id')).toBe(id));expect(element('[data-receipt-id]').getAttribute('data-receipt-id')).toBe(receipt);
});
// 기능 : 저장 실패 재시도는 동일 요청을 사용하고 저장 후 조회 실패는 재결제하지 않는다.
it.each(["save-error","after-save-read-error"])("keeps intent and one receipt through %s",async scenario=>{
 await choose('[data-subscription-scenario]',scenario);await start();await confirm();const request=element('[data-subscription-request]').getAttribute('data-subscription-request');
 await click('[data-confirm-subscription]');await waitFor(()=>expect(element('[role="alert"]').textContent).toContain(scenario==="save-error"?"Unable to save":"was saved"));expect(document.querySelector('.subscription-success')).toBeNull();expect(element('[data-subscription-request]').getAttribute('data-subscription-request')).toBe(request);
 await click('[data-confirm-subscription]');await waitFor(()=>expect(element('[data-receipt-id]')).toBeTruthy());expect(document.querySelectorAll('[data-receipt-id]')).toHaveLength(1);await click('[data-receipt-id]');expect(element('.subscription-receipt-detail').getAttribute('data-request-id')).toBe(request);
});
// 기능 : 확인 실패와 취소는 입력 보존/의도 폐기를 나누며 같은 선택은 입력을 초기화하지 않는다.
it("preserves virtual input on same cycle and retries local verification",async()=>{
 await choose('[data-subscription-scenario]',"verification-error");await start();await click('[data-human]');await click('[data-verify]');await waitFor(()=>expect(element('.subscription-verification [role="alert"]').textContent).toContain("Verification failed"));
 await click('[data-verify]');await waitFor(()=>expect(element('[data-confirm-subscription]')).toBeTruthy());await click('.subscription-card-entry .subscription-text-link');expect(element<HTMLInputElement>('[data-card-number]').value).toBe("4242424242424242");await click('[data-cycle="monthly"]');expect(element<HTMLInputElement>('[data-card-number]').value).toBe("4242424242424242");
 await click(close);expect(document.activeElement===element('[data-open-subscription]')).toBe(true);expect(document.querySelector('[data-subscription-id]')).toBeNull();
});
// 기능 : 결제 폼에서 플랜 선택으로 복귀할 때 사라진 조작의 초점을 제목에 돌리고 입력은 보존한다.
it("restores plan heading focus when returning from checkout without clearing virtual input",async()=>{
 await click('[data-open-subscription]');await click('[data-plan="starter"]');await click('[data-choose-plan]');await choose('[data-virtual-card]',"virtual-valid");
 await act(async()=>element('.subscription-total h3 button').focus());await click('.subscription-total h3 button');
 expect(element('.subscription-checkout [data-dialog-heading]').textContent).toBe('Choose your subscription plan');expect(document.activeElement===element('.subscription-checkout [data-dialog-heading]')).toBe(true);
 await click('[data-plan="starter"]');await click('[data-choose-plan]');expect(element<HTMLInputElement>('[data-card-number]').value).toBe('4242424242424242');
 await act(async()=>element(close).focus());await click('.subscription-total h3 button');expect(document.activeElement===element(close)).toBe(true);
});
// 기능 : 가상 오류·IME 조합 중 실행·취소 뒤 조합 폐기를 검증한다.
it("rejects virtual errors and blocks synthetic IME without keeping composition after cancel",async()=>{
 await click('[data-open-subscription]');await click('[data-plan="starter"]');await click('[data-choose-plan]');await click('[data-subscribe]');expect(element('[role="alert"]').textContent).toContain("Check your card number");expect(document.activeElement===element('[data-card-number]')).toBe(true);
 await choose('[data-virtual-card]',"virtual-expired");await click('[data-subscribe]');expect(element('[role="alert"]').textContent).toContain("expired");expect(document.activeElement).toBe(element("#subscription-expiry"));await choose('[data-virtual-card]',"virtual-valid");
 expect(document.querySelector('#subscription-checkout-error')).toBeNull();
 await input('#cardholder-name', '');
 await click('[data-subscribe]');
 const cardholder = element<HTMLInputElement>('#cardholder-name');
 expect(document.activeElement).toBe(cardholder);
 expect(cardholder.getAttribute('aria-describedby')).toBe('subscription-checkout-error');
 expect(element('#subscription-checkout-error').textContent).toBe('Enter the cardholder name.');
 await input('#cardholder-name', '한손 Review');
 expect(cardholder.getAttribute('aria-invalid')).toBe('false');
 expect(document.querySelector('#subscription-checkout-error')).toBeNull();
 await act(async()=>element('[data-subscribe]').dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})));await click('[data-subscribe]');expect(document.querySelector('[data-human]')).toBeNull();await click(close);
 await start();await act(async()=>element('[data-human]').dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})));await click('.subscription-verification .dialog__close');await click('[data-subscribe]');expect(element('[data-human]')).toBeTruthy();
});
// 기능 : 저장 확정 뒤 재조회 취소가 저장 ID를 지우지 않으며 이전 성공 안내를 재사용하지 않는다.
it("preserves committed records when the post-save lookup is cancelled",async()=>{
 await choose('[data-subscription-scenario]',"after-save-read-error");await start();await confirm();await click('[data-confirm-subscription]');await waitFor(()=>expect(element('[data-confirm-subscription]').textContent).toBe("Retry saved result"));
 await click('[data-confirm-subscription]');await click(close);await waitFor(()=>expect(element('[data-subscription-id]')).toBeTruthy());expect(document.querySelector('.subscription-success')).toBeNull();expect(document.querySelectorAll('[data-receipt-id]')).toHaveLength(1);expect(document.activeElement===element('.product-subscription>h2')).toBe(true);
});
// 기능 : 접근·workspace·이력 변경은 진행 초안을 폐기하며 새 작업공간에 이전 저장을 만들지 않는다.
it("drops pending saves on workspace switch and old dialogs on history navigation",async()=>{
 await choose('[data-subscription-scenario]',"slow");await start();await confirm();await click('[data-confirm-subscription]');await choose('.preview-tools label:nth-of-type(2) select','studio-a-two');await waitFor(()=>expect(element('[data-subscription-workspace]').getAttribute('data-subscription-workspace')).toBe('studio-a-two'));expect(document.querySelector('dialog')).toBeNull();
 await choose('.preview-tools label:nth-of-type(2) select','studio-a');await waitFor(()=>expect(element('[data-open-subscription]')).toBeTruthy());expect(document.querySelector('[data-subscription-id]')).toBeNull();await start();await navigate('/app/settings/subscription?keep=2');await act(async()=>router.navigate(-1));await waitFor(()=>expect(element('[data-open-subscription]')).toBeTruthy());expect(document.querySelector('dialog')).toBeNull();
});
// 기능 : 잘못된 URL을 실제 복구하고 소유자 아닌 세션의 확정 버튼을 제한한다.
it("repairs invalid URL and permits only read access for members",async()=>{
 await act(async()=>router.navigate('/app/pending/subscription?keep=9&plan=wrong&workspaceId=other#saved',{state:{extra:7}}));expect(window.location.pathname).toBe('/app/settings/subscription');await click('[role="alert"] button');expect(window.location.search).toBe('?keep=9');expect(window.location.hash).toBe('#saved');expect(router.state.location.state).toEqual({extra:7});
 expect(document.activeElement).toBe(element('.product-subscription>h2'));
 expect(document.title).toBe('Product subscription | OneHand CRM');
 await choose('.preview-tools label:first-of-type select','preview-b');await waitFor(()=>expect(element<HTMLButtonElement>('[data-open-subscription]').disabled).toBe(true));expect(element('.product-subscription').textContent).toContain('Only the workspace owner');
});
// 기능 : 오프라인 로컬 조회 재시도와 사용자가 옮긴 초점을 보존한다.
it("retries offline and leaves a live focus target alone",async()=>{
 try{await act(async()=>onlineManager.setOnline(false));await choose('[data-subscription-scenario]','read-error');await waitFor(()=>expect(element('[data-retry-subscription]')).toBeTruthy());await act(async()=>element('[data-retry-subscription]').focus());await click('[data-retry-subscription]');await act(async()=>element('.company-tools summary').focus());await waitFor(()=>expect(element('[data-open-subscription]')).toBeTruthy());expect(document.activeElement===element('.company-tools summary')).toBe(true);}finally{await act(async()=>onlineManager.setOnline(true));}
});
// 기능 : G04 인계는 선택을 재확인하고 취소 복귀하며 G77 Business를 자동 가입하지 않는다.
it("links public pricing handoff to a separate plan selection and returns its context",async()=>{
  const origin = "/pricing?source=pricing#plans";
  await act(async () => router.navigate(origin, { state: { extra: 8 } }));
  await click('[aria-labelledby="plan-business"] .pricing-bottom-cta');
  const handoff = router.state.location.state;
  await act(async () => router.navigate("/preview/subscription?source=pricing#plans", { state: handoff, replace: true }));
  await click(".public-pending a.public-button");
  await waitFor(() => expect(element("[data-open-subscription]")).toBeTruthy());
  await click("[data-open-subscription]");
  await click('[data-plan="business"]');
  await click("[data-choose-plan]");
  expect(element('[role="alert"]').textContent).toContain("Choose Starter");
  await click(close);
  await click("[data-return-pricing]");
  expect(window.location.search).toBe("?source=pricing");
  expect(window.location.hash).toBe("#plans");
  expect(router.state.location.state).toEqual(handoff);
  await click(".public-pending button");
  expect(location.pathname + location.search + location.hash).toBe(origin);
  expect(router.state.location.state).toEqual({ extra: 8 });
});
