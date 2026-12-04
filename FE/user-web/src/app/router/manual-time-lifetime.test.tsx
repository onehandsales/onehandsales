import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const path='/app/tasks?timeEntry=new&timeProject=studio-a%3Ateam-project-2&timeTask=studio-a%3Atask-initial-chat-2&keep=yes#clock';
const app=setupPreviewApp(path,true);
// 기능 : React 정리 전의 폼·취소 이벤트를 보관해 재현한다.
function props(node: HTMLElement): Record<string, (event?: unknown) => void> { return (node as unknown as Record<string, Record<string,(event?:unknown)=>void>>)[Object.keys(node).find(key=>key.startsWith('__reactProps$'))!]!; }
// 기능 : 취소/이력/범위 변경 직후 이전 제출을 차단하고 새 방문의 정상 저장은 허용한다.
it.each(['history','scenario','close'])('rejects old manual submission after immediate %s',async boundary=>{
  await app.input('[aria-label="SEC"]','7'); const submit=props(app.element('.manual-time-dialog form')).onSubmit!;
  const cancel=props(app.element('.manual-cancel')).onClick!;
  await act(async()=>{
    if(boundary==='history') { const move=router.navigate(path+'&visit=new'); submit({preventDefault(){}}); await move; }
    if(boundary==='scenario') { const field=app.element<HTMLSelectElement>('.app-local-tools>.preview-tools:last-child select');field.value='slow';field.dispatchEvent(new Event('change',{bubbles:true}));submit({preventDefault(){}}); }
    if(boundary==='close') { cancel();submit({preventDefault(){}}); }
  });
  await app.settle(1650); await app.navigate('/app/time-tracking'); await app.settle();
  expect(document.querySelector('[data-time-entry-id*="time-manual"]')).toBeNull();
});
// 기능 : 이전 취소가 재열린 폼의 주소와 입력을 지우지 못한다.
it('rejects a previous close after reopening the same manual form',async()=>{
  const cancel=props(app.element('.manual-cancel')).onClick!; await app.click('.manual-cancel'); await app.navigate(path); await app.settle();
  await app.input('[aria-label="SEC"]','8'); await act(async()=>cancel());
  expect(app.element<HTMLInputElement>('[aria-label="SEC"]').value).toBe('8');
});
// 기능 : 조합 종료와 같은 구간의 제출을 막고 다음 명시 제출은 한 번 저장한다.
it('blocks submit in the composition-end turn and allows the next submission',async()=>{
  await app.input('[aria-label="SEC"]','7');
  await act(async()=>{const input=app.element('[aria-label="SEC"]');input.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}));app.element('.manual-time-dialog form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));});
  await app.settle(); expect(document.querySelector('.manual-time-dialog')).not.toBeNull();
  await app.click('.manual-time-dialog [type=submit]'); await app.settle(); expect(document.querySelector('.manual-time-dialog')).toBeNull();
  expect(router.state.location.search).toContain('keep=yes'); expect(router.state.location.hash).toBe('#clock');
});
// 기능 : 같은 구간의 입력은 병합하고 제출 뒤 이전 입력 이벤트는 저장 snapshot을 바꾸지 못한다.
it('merges immediate edits and locks fields before the pending render',async()=>{
  const hours=props(app.element('[aria-label="HR"]')).onChange!; const rate=props(app.element('[aria-label="Hourly Rate"]')).onChange!;
  await act(async()=>{hours({target:{value:'1'}});rate({target:{value:'50'}});app.element('.manual-time-dialog form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));hours({target:{value:'9'}});});
  await app.settle(); await app.navigate('/app/time-tracking'); await app.settle();
  const row=app.element('[data-time-entry-id*="time-manual"]'); expect(row.textContent).toContain('01:00:00'); expect(row.textContent).toContain('$50.00');
});
// 기능 : 검증 오류는 활성 입력과 연결하고 명시적으로 옮긴 외부 초점은 보존한다.
it('links the first invalid field and preserves focus moved away during failure',async()=>{
  await app.input('[aria-label="MIN"]','60'); await act(async()=>app.element('[aria-label="MIN"]').focus()); await app.click('.manual-time-dialog [type=submit]'); await app.settle();
  const field=app.element('[aria-label="MIN"]');expect(document.activeElement).toBe(field);expect(field.getAttribute('aria-invalid')).toBe('true');expect(document.getElementById(field.getAttribute('aria-describedby')!)?.textContent).toContain('MIN');
  await app.input('[aria-label="MIN"]','01'); await app.choose('.app-local-tools>.preview-tools:last-child select','write-error');
  await app.click('.manual-time-dialog [type=submit]'); const outside=app.element('.app-track'); await act(async()=>outside.focus()); await app.settle();
  expect(document.activeElement).toBe(outside);expect(app.element('.manual-time-error').textContent).toContain('preserved');
});
// 기능 : 성공 안내의 state가 다음 이력에 보존되어도 새 방문에서는 반복하지 않는다.
it('does not replay the success notice on a new history entry with retained state',async()=>{
  await app.input('[aria-label="SEC"]','7'); await app.click('.manual-time-dialog [type=submit]'); await app.settle();
  expect(document.querySelector('.time-feedback')).not.toBeNull();
  const current=router.state.location; await act(async()=>router.navigate({pathname:current.pathname,search:current.search,hash:current.hash},{state:current.state}));
  expect(document.querySelector('.time-feedback')).toBeNull();
});
