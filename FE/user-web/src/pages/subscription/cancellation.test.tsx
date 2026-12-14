import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "@/app/router/router";
const {element,click,choose,navigate,waitFor}=setupPreviewApp('/app/settings/subscription?keep=1#billing');
const close='.subscription-cancellation>.dialog__surface>.dialog__header>.dialog__close';
// 기능 : 미리 만든 표본을 주입하지 않고 G79 화면에서 구독·영수증을 실제 저장·재조회한다.
async function subscribe(cycle="monthly") {
 await waitFor(()=>expect(element('[data-open-subscription]')).toBeTruthy());await click('[data-open-subscription]');await click('[data-plan="starter"]');await click('[data-choose-plan]');await click(`[data-cycle="${cycle}"]`);await choose('[data-virtual-card]','virtual-valid');await click('[data-subscribe]');await click('[data-human]');await click('[data-verify]');await waitFor(()=>expect(element('[data-confirm-subscription]')).toBeTruthy());await click('[data-confirm-subscription]');await waitFor(()=>expect(element('[data-open-cancellation]')).toBeTruthy());
 return {id:element('[data-subscription-id]').getAttribute('data-subscription-id'),receipt:element('[data-receipt-id]').getAttribute('data-receipt-id')};
}
// 기능 : 관찰된 안내·유지 제안을 지나 필수 사유 선택에 도달한다.
async function reason() {await act(async()=>element('[data-open-cancellation]').focus());await click('[data-open-cancellation]');await click('[data-continue-cancel]');await click('[data-continue-reason]');await click('[value="inactive-business"]');}
// 기능 : React textarea의 실제 제어 입력 경로를 메모리에서 실행한다.
async function answer(value:string) {await act(async()=>{const node=element<HTMLTextAreaElement>('[data-feedback-answer]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')!.set!.call(node,value);node.dispatchEvent(new Event('input',{bubbles:true}));});}
// 기능 : 예약 저장 완료가 아닌 재조회된 예약과 설문 단계가 함께 보일 때까지 기다린다.
async function schedule() {await click('[data-confirm-cancellation]');await waitFor(()=>expect(element('[data-cancellation-step]').getAttribute('data-cancellation-step')).toBe('feedback'));}
// 기능 : 입력·request·저장 상태를 원본의 서로 다른 단계로 검증하고 설문 닫기 이후에도 예약을 유지한다.
it.each(['monthly','yearly'])('schedules %s and keeps the current plan and receipt after closing unanswered feedback',async cycle=>{
 const saved=await subscribe(cycle);await reason();expect(document.querySelector('[data-cancellation-id]')).toBeNull();await schedule();const id=element('[data-cancellation-id]').getAttribute('data-cancellation-id');expect(element('[data-subscription-id]').getAttribute('data-subscription-id')).toBe(saved.id);expect(element('[data-cancellation-id] time').getAttribute('datetime')).toBe(cycle==='yearly'?'2025-02-08':'2024-03-08');
 expect(element('[data-feedback-answer]').textContent).toBe('');await click(close);expect(element('[data-cancellation-id]').getAttribute('data-cancellation-id')).toBe(id);expect(element('[data-cancellation-notice]').textContent).toContain('end of the billing cycle');expect(document.querySelector('[data-feedback-id]')).toBeNull();expect(document.activeElement===element('.product-subscription>h2')).toBe(true);
 expect(element('[data-receipt-id]').getAttribute('data-receipt-id')).toBe(saved.receipt);expect(document.querySelectorAll('[data-receipt-id]')).toHaveLength(1);expect(element('.subscription-facts').textContent).toContain(cycle==='yearly'?'$252.00 USD':'$25.00 USD');expect(element('.subscription-facts').textContent).toContain(cycle==='yearly'?'Yearly':'Monthly');
 expect(window.location.search).toBe('?keep=1');expect(window.location.hash).toBe('#billing');await click('[aria-label="Dismiss cancellation notice"]');expect(element('[data-cancellation-id]')).toBeTruthy();
 await navigate('/app/settings/profile');await navigate('/app/settings/subscription');await waitFor(()=>expect(element('[data-cancellation-id]').getAttribute('data-cancellation-id')).toBe(id));expect(document.querySelector('[data-open-cancellation]')).toBeNull();
});
// 기능 : 단계별 취소·경계 안내는 구독을 변경하지 않고 사유와 실제 진입 초점을 유지한다.
it('cancels every pre-save stage and preserves reason through Back and retention boundaries',async()=>{
 await subscribe();await reason();await act(async()=>element('[data-retention="pause-reason"]').focus());await click('[data-retention="pause-reason"]');expect(document.querySelectorAll('dialog')).toHaveLength(1);expect(element('dialog').textContent).toContain('currently unavailable');await click('[data-return-cancellation]');expect(element<HTMLInputElement>('[value="inactive-business"]').checked).toBe(true);expect(document.activeElement===element('[data-retention="pause-reason"]')).toBe(true);
 await click('.cancellation-back');await click('[data-continue-reason]');expect(element<HTMLInputElement>('[value="inactive-business"]').checked).toBe(true);await click(close);expect(document.activeElement===element('[data-open-cancellation]')).toBe(true);expect(document.querySelector('[data-cancellation-id]')).toBeNull();
 await click('[data-open-cancellation]');await click('[data-keep-subscription]');await click('[data-open-cancellation]');await click('[data-continue-cancel]');await click(close);await reason();expect(element<HTMLInputElement>('[value="inactive-business"]').checked).toBe(true);await click(close);await click('[data-open-cancellation]');await click('[data-continue-cancel]');await click('[data-continue-reason]');expect(element<HTMLButtonElement>('[data-confirm-cancellation]').disabled).toBe(true);
});
// 기능 : 최초 실패 뒤 Back·같은 선택·재확인에서도 최초 request ID를 사용하며 중복 클릭을 막는다.
it('keeps the first failed cancellation intent through Back and same reason selection',async()=>{
 await subscribe();await choose('[data-subscription-scenario]','cancel-error');await waitFor(()=>expect(element('[data-open-cancellation]')).toBeTruthy());await reason();await click('[data-confirm-cancellation]');await click('[data-confirm-cancellation]');await waitFor(()=>expect(element('dialog [role="alert"]').textContent).toContain('Unable to schedule'));
 const request=element('[data-cancel-request]').getAttribute('data-cancel-request');await click('.cancellation-back');await click('[data-continue-reason]');await click('[value="inactive-business"]');expect(element('[data-cancel-request]').getAttribute('data-cancel-request')).toBe(request);await schedule();expect(element('[data-cancellation-id]')).toBeTruthy();expect(document.querySelectorAll('[data-receipt-id]')).toHaveLength(1);
});
// 기능 : 사유 변경은 이전 실패 의도를 버리고 새 요청으로 저장한다.
it('makes a new intent only when the reason changes',async()=>{
 await subscribe();await choose('[data-subscription-scenario]','cancel-error');await waitFor(()=>expect(element('[data-open-cancellation]')).toBeTruthy());await reason();await click('[data-confirm-cancellation]');await waitFor(()=>expect(element('dialog [role="alert"]')).toBeTruthy());const first=element('[data-cancel-request]').getAttribute('data-cancel-request');await click('[value="no-work"]');expect(document.querySelector('dialog [role="alert"]')).toBeNull();await click('[data-confirm-cancellation]');await waitFor(()=>expect(element('dialog [role="alert"]')).toBeTruthy());expect(element('[data-cancel-request]').getAttribute('data-cancel-request')).not.toBe(first);await schedule();
});
// 기능 : 저장 확정 후 조회 실패에서 성공 안내를 숨기고 취소 시 확정 예약을 보존한다.
it('preserves committed cancellation when closing a failed post-save lookup',async()=>{
 await subscribe();await choose('[data-subscription-scenario]','cancel-read-error');await waitFor(()=>expect(element('[data-open-cancellation]')).toBeTruthy());await reason();await click('[data-confirm-cancellation]');await waitFor(()=>expect(element('[data-confirm-cancellation]').textContent).toBe('Retry saved cancellation'));expect(document.querySelector('[data-cancellation-notice]')).toBeNull();await click('[data-confirm-cancellation]');await click(close);await waitFor(()=>expect(element('[data-cancellation-id]')).toBeTruthy());expect(document.querySelector('[data-cancellation-notice]')).toBeNull();expect(document.activeElement===element('.product-subscription>h2')).toBe(true);
});
// 기능 : 후속 설문 오류·재시도·중복 제출을 해지 예약과 독립적으로 저장·재조회한다.
it.each(['feedback-error','feedback-read-error'])('retries %s without another cancellation or receipt',async scenario=>{
 await subscribe();await choose('[data-subscription-scenario]',scenario);await waitFor(()=>expect(element('[data-open-cancellation]')).toBeTruthy());await reason();await schedule();const id=element('[data-cancellation-id]').getAttribute('data-cancellation-id');await answer('No\n한글');await click('[data-submit-feedback]');await click('[data-submit-feedback]');await waitFor(()=>expect(element('dialog [role="alert"]')).toBeTruthy());const request=element('[data-feedback-request]').getAttribute('data-feedback-request');expect(element('[data-cancellation-id]').getAttribute('data-cancellation-id')).toBe(id);expect(element<HTMLTextAreaElement>('[data-feedback-answer]').value).toBe('No\n한글');
 await click('[data-submit-feedback]');await waitFor(()=>expect(element('.cancellation-thanks').textContent).toContain('Thanks'));expect(document.querySelector('[data-feedback-request]')).toBeNull();const feedbackId=element('[data-feedback-id]').getAttribute('data-feedback-id');expect(request).toContain('feedback-attempt');await click(close);await click('[data-open-cancellation-feedback]');expect(element('.cancellation-thanks')).toBeTruthy();expect(element('[data-feedback-id]').getAttribute('data-feedback-id')).toBe(feedbackId);expect(document.querySelectorAll('[data-receipt-id]')).toHaveLength(1);
});
// 기능 : 공백/긴 응답·합성 IME·Cmd+Enter·조합 중 닫기와 재진입의 입력 폐기를 검증한다.
it('validates feedback and blocks synthetic IME while allowing multiline keyboard submission',async()=>{
 await subscribe();await reason();await schedule();await answer(' \n ');await click('[data-submit-feedback]');expect(document.activeElement===element('[data-feedback-answer]')).toBe(true);expect(element('dialog [role="alert"]').textContent).toContain('Enter an answer');await answer('가'.repeat(2001));await click('[data-submit-feedback]');expect(element('dialog [role="alert"]').textContent).toContain('2,000');await answer('No');
 await act(async()=>element('[data-feedback-answer]').dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})));await click('[data-submit-feedback]');expect(document.querySelector('[data-feedback-id]')).toBeNull();await click(close);await click('[data-open-cancellation-feedback]');expect(element<HTMLTextAreaElement>('[data-feedback-answer]').value).toBe('');await answer('새 응답\nNo');await act(async()=>element('[data-feedback-answer]').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',metaKey:true,bubbles:true})));await waitFor(()=>expect(element('.cancellation-thanks')).toBeTruthy());
});
// 기능 : 저장 중 이탈·문맥 변경은 늦은 예약을 차단하고 이력 재진입에 옛 모달을 복원하지 않는다.
it('discards pending cancellation on workspace switch and old dialogs on history navigation',async()=>{
 await subscribe();await choose('[data-subscription-scenario]','slow');await waitFor(()=>expect(element('[data-open-cancellation]')).toBeTruthy());await reason();await click('[data-confirm-cancellation]');await choose('.preview-tools label:nth-of-type(2) select','studio-a-two');await waitFor(()=>expect(element('[data-open-subscription]')).toBeTruthy());await choose('.preview-tools label:nth-of-type(2) select','studio-a');await waitFor(()=>expect(element('[data-open-cancellation]')).toBeTruthy());expect(document.querySelector('[data-cancellation-id]')).toBeNull();await reason();await navigate('/app/settings/subscription?keep=2');await act(async()=>router.navigate(-1));await waitFor(()=>expect(element('[data-open-cancellation]')).toBeTruthy());expect(document.querySelector('dialog')).toBeNull();expect(window.location.search).toBe('?keep=1');
});
// 기능 : 재조회 완료가 사용자가 옮긴 닫기 초점을 빼앗지 않고 Escape가 저장 예약을 유지한다.
it('preserves a live Close focus across completion and supports Escape after scheduling',async()=>{
 await subscribe();await reason();await act(async()=>element(close).focus());await schedule();expect(document.activeElement===element(close)).toBe(true);await act(async()=>element('dialog').dispatchEvent(new Event('cancel',{bubbles:true,cancelable:true})));expect(document.querySelector('dialog')).toBeNull();expect(element('[data-cancellation-id]')).toBeTruthy();expect(document.activeElement===element('.product-subscription>h2')).toBe(true);
});
// 기능 : 조합 중 예약 확정을 차단하고 미저장 취소 뒤 조합 상태를 새 모달에 남기지 않는다.
it('blocks synthetic composition during cancellation and releases it on close',async()=>{
 await subscribe();await reason();await act(async()=>element('[data-confirm-cancellation]').dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})));await click('[data-confirm-cancellation]');expect(document.querySelector('[data-cancel-request]')).toBeNull();await click(close);await reason();await schedule();
});
// 기능 : 사유 단계에서 조합 중 Back으로 돌아간 뒤 이전 조합 잠금이 다음 확정을 막지 않게 한다.
it('discards composition on Back without clearing the selected reason',async()=>{
 await subscribe();await reason();await act(async()=>element('[value="inactive-business"]').dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})));await click('.cancellation-back');await click('[data-continue-reason]');expect(element('[data-cancellation-step]').getAttribute('data-cancellation-step')).toBe('reason');expect(element<HTMLInputElement>('[value="inactive-business"]').checked).toBe(true);await schedule();
});
// 기능 : 응답 저장 후 재조회 취소는 저장된 응답을 지우거나 예약을 철회하지 않는다.
it('keeps committed feedback on close during its reload retry',async()=>{
 await subscribe();await choose('[data-subscription-scenario]','feedback-read-error');await waitFor(()=>expect(element('[data-open-cancellation]')).toBeTruthy());await reason();await schedule();const cancellationId=element('[data-cancellation-id]').getAttribute('data-cancellation-id');await answer('No');await click('[data-submit-feedback]');await waitFor(()=>expect(element('[data-submit-feedback]').textContent).toBe('Retry saved feedback'));await click('[data-submit-feedback]');await click(close);await waitFor(()=>expect(element('[data-feedback-id]')).toBeTruthy());const feedbackId=element('[data-feedback-id]').getAttribute('data-feedback-id');expect(element('[data-cancellation-id]').getAttribute('data-cancellation-id')).toBe(cancellationId);await click('[data-open-cancellation-feedback]');expect(element('.cancellation-thanks')).toBeTruthy();expect(element('[data-feedback-id]').getAttribute('data-feedback-id')).toBe(feedbackId);
});
// 기능 : 클릭이 버튼에 초점을 주지 않는 환경에서도 실제 해지 진입점으로 취소 초점을 돌린다.
it('restores the cancellation trigger even when a pointer click did not focus it',async()=>{
 await subscribe();await act(async()=>element('.product-subscription>h2').focus());await click('[data-open-cancellation]');await click(close);expect(document.activeElement===element('[data-open-cancellation]')).toBe(true);expect(document.querySelector('[data-cancellation-id]')).toBeNull();
});
// 기능 : 설문 재진입을 클릭한 실제 버튼과 기존 예약을 닫기 후 유지한다.
it('restores the feedback trigger even when a pointer click did not focus it',async()=>{
 await subscribe();await reason();await schedule();const id=element('[data-cancellation-id]').getAttribute('data-cancellation-id');await click(close);await act(async()=>element('.product-subscription>h2').focus());await click('[data-open-cancellation-feedback]');await click(close);expect(document.activeElement===element('[data-open-cancellation-feedback]')).toBe(true);expect(element('[data-cancellation-id]').getAttribute('data-cancellation-id')).toBe(id);
});
// 기능 : 유지 제안의 이전 활성 요소가 아닌 실제 클릭 진입점을 복귀 대상으로 고정한다.
it.each(['pause-impact','redeem','pause-reason'])('restores %s after an unfocused pointer entry into the retention boundary',async target=>{
 await subscribe();await click('[data-open-cancellation]');if(target!=='pause-impact')await click('[data-continue-cancel]');if(target==='pause-reason'){await click('[data-continue-reason]');await click('[value="inactive-business"]');}
 await act(async()=>element('.subscription-cancellation [data-dialog-heading]').focus());await click(`[data-retention="${target}"]`);await click('[data-return-cancellation]');expect(document.activeElement===element(`[data-retention="${target}"]`)).toBe(true);expect(document.querySelectorAll('dialog')).toHaveLength(1);expect(document.querySelector('[data-cancellation-id]')).toBeNull();if(target==='pause-reason')expect(element<HTMLInputElement>('[value="inactive-business"]').checked).toBe(true);
});
// 기능 : 유효한 설문의 저장/재조회 오류를 응답 값 검증 오류로 표시하지 않는다.
it.each(['feedback-error','feedback-read-error'])('does not mark a valid answer invalid after %s',async scenario=>{
 await subscribe();await choose('[data-subscription-scenario]',scenario);await waitFor(()=>expect(element('[data-open-cancellation]')).toBeTruthy());await reason();await schedule();await answer('No');await click('[data-submit-feedback]');await waitFor(()=>expect(element('dialog [role="alert"]')).toBeTruthy());expect(element('[data-feedback-answer]').getAttribute('aria-invalid')).toBe('false');expect(element<HTMLTextAreaElement>('[data-feedback-answer]').value).toBe('No');expect(element('[data-cancellation-id]')).toBeTruthy();
});
