import {act} from 'react';
import {expect,it} from 'vitest';
import {router} from '@/app/router/router';
import {setupPreviewApp} from '@/test/preview-app';
const app=setupPreviewApp('/app/bookkeeping?tab=expenses&keep=1#ledger');
// 기능 : 실제 메뉴 경로로 내보내기를 열고 모달의 버튼을 사용한다.
async function press(text:string, root:ParentNode=document){await act(async()=>{const button=Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find(b=>b.textContent===text)!;expect(button).toBeDefined();button.focus();button.click();});}
// 기능 : 준비 결과·메모리 열람·이력 폐기를 검증하고 다운로드 링크 생성은 금지한다.
it('G68 opens generation and reads the same prepared ID without a download or stale history modal',async()=>{
 await app.settle(700);await app.click('[aria-label="Expense options"]');await press('Download CSV');expect(document.body.textContent).toContain('Generating file');await app.settle(1000);const id=app.element('[data-export-id]').getAttribute('data-export-id');expect(document.body.textContent).toContain('3 expenses');await press('Download');await app.settle(300);expect(app.element('.ledger-export-preview pre').textContent).toContain('Travel');expect(app.element('[data-export-id]').getAttribute('data-export-id')).toBe(id);expect(document.querySelector('a[download]')).toBeNull();
 await app.click('[aria-label="Close dialog"]');expect(document.activeElement?.getAttribute('aria-label')).toBe('Expense options');await app.click('[aria-label="Expense options"]');await press('Download CSV');await app.settle(1000);expect(app.element('[data-export-id]').getAttribute('data-export-id')).not.toBe(id);await act(async()=>router.navigate('/app/bookkeeping?tab=expenses&eq=Lunch&keep=1#ledger'));await app.settle(700);expect(document.querySelector('dialog')).toBeNull();await act(async()=>router.navigate(-1));await app.settle(700);expect(document.querySelector('dialog')).toBeNull();expect(router.state.location.hash).toBe('#ledger');
});
// 기능 : 실패 후 중복 재시도는 한 준비 결과를 표시하고 IME 중 실행과 닫힌 모달의 늦은 완료를 차단한다.
it('G68 retries once, blocks composing actions and abandons generation on close',async()=>{
 await app.settle(700);await app.choose('[aria-label="Bookkeeping scenario"]','write-error');await app.settle(700);await app.click('[aria-label="Expense options"]');await press('Download CSV');await app.settle(1000);expect(document.body.textContent).toContain('Unable to generate');await act(async()=>{const button=Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(b=>b.textContent==='Retry generation')!;button.click();button.click();});await app.settle(500);expect(document.body.textContent).toContain('3 expenses');
 const button=Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(b=>b.textContent==='Download')!;await act(async()=>button.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})));await press('Download');await app.settle(300);expect(document.querySelector('.ledger-export-preview')).toBeNull();await app.click('[aria-label="Close dialog"]');await app.choose('[aria-label="Bookkeeping scenario"]','slow');await app.settle(3500);await app.click('[aria-label="Expense options"]');await press('Download CSV');await app.click('[aria-label="Close dialog"]');await app.settle(3500);expect(document.querySelector('dialog')).toBeNull();
});
