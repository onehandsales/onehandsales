import {act} from "react";
import {describe,expect,it} from "vitest";
import {setupPreviewApp} from "@/test/preview-app";
const task="studio-a:task-initial-chat-1";
const {element,click,input,choose,navigate,settle,waitFor}=setupPreviewApp(`/app/tasks?task=${task}`,true);
const name='[aria-label="Status name To Do"]';
const closer='.task-status-dialog > .dialog__surface > .dialog__header > .dialog__close';
// 기능 : 이전 상태 제어의 실제 클릭 이벤트를 보존한다.
function oldClick(node:HTMLElement){return (node as unknown as Record<string,{onClick:()=>void}>)[Object.keys(node).find(k=>k.startsWith('__reactProps$'))!]!.onClick;}
// 기능 : 실제 상태 메뉴를 거쳐 정의 모달을 연다.
async function settings(){await click('[aria-label="Task status"]');await click('.task-status-settings-link');}
// 기능 : 상태 선택과 정의 편집의 열림·조합·초점 수명을 검증한다.
describe('G28 lifetime',()=>{
 // 기능 : 새 이름 편집 이후의 이전 Retry와 Reload는 현재 초안을 유지한다.
 it('rejects old failure actions after editing',async()=>{await choose('[aria-label="Task scenario"]','write-error');await settle();await settings();await act(async()=>element(name).focus());await input(name,'Failed');await click('[aria-label="Color 4"]');await settle();const retry=oldClick(element('.task-status-definitions [role="alert"] button'));const reload=oldClick(element('.task-status-definitions [role="alert"] button:last-child'));await input(name,'Latest');await act(async()=>{retry();reload();});await settle();expect(element<HTMLInputElement>(name).value).toBe('Latest');await click(closer);await settings();expect(element<HTMLInputElement>(name).value).toBe('To Do');});
 // 기능 : 완료 재시도 성공 이후 이전 Retry는 오류나 추가 변경을 만들지 않는다.
 it('rejects dashboard retry after success',async()=>{
  await choose('[aria-label="Task scenario"]','write-error');await navigate('/app');const row=`[data-dashboard-task-id="${task}"]`;
  // 이유 : StrictMode 재조회 중의 비활성 체크박스를 누르거나 저장 전 Retry를 재사용하지 않는다.
  await waitFor(()=>expect(element<HTMLInputElement>(row+' input').disabled).toBe(false));await click(row+' input');
  await waitFor(()=>expect(element(row+' [role="alert"] button')).toBeTruthy());const retry=oldClick(element(row+' [role="alert"] button'));await click(row+' [role="alert"] button');
  await waitFor(()=>{expect(element<HTMLInputElement>(row+' input').checked).toBe(true);expect(element<HTMLInputElement>(row+' input').disabled).toBe(false);});
  await act(async()=>retry());await settle();expect(document.querySelector(row+' [role="alert"]')).toBeNull();expect(element<HTMLInputElement>(row+' input').checked).toBe(true);
 });
 // 기능 : 연속 토글 두 번은 닫힘을 유지하고 이전 옵션은 재열림을 변경하지 않는다.
 it('uses the latest toggle and rejects old options',async()=>{await settle();await act(async()=>{const n=element('[aria-label="Task status"]');n.click();n.click();});expect(document.querySelector('.task-status-menu')).toBeNull();await click('[aria-label="Task status"]');const old=oldClick(element('.task-status-menu [role="option"]'));await click('[aria-label="Task status"]');await click('[aria-label="Task status"]');await act(async()=>old());expect(document.querySelector('.task-status-menu')).not.toBeNull();});
 // 기능 : 닫기 직후 보관한 색 선택은 정의를 저장하지 않는다.
 it('rejects a closed definition palette before cleanup',async()=>{await settle();await settings();await act(async()=>element(name).focus());await input(name,'Stale definition');const old=oldClick(element('[aria-label="Color 4"]'));await act(async()=>{element(closer).click();old();});await settle();await settings();expect(element<HTMLInputElement>(name).value).toBe('To Do');});
 // 기능 : 조합 종료와 같은 구간의 Enter는 상태 이름을 저장하지 않는다.
 it('blocks composition-finalizing definition save',async()=>{await settle();await settings();await input(name,'Composed definition');await act(async()=>{const n=element(name);n.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));n.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}));n.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));});await settle();await click(closer);await settings();expect(element<HTMLInputElement>(name).value).toBe('To Do');});
 // 기능 : 저장 완료의 예약 초점이 다른 현재 제어로 이동한 초점을 빼앗지 않는다.
 it('preserves focus moved away from a saving definition',async()=>{await settle();await settings();await act(async()=>element(name).focus());await input(name,'Ready');await click('[aria-label="Color 4"]');await act(async()=>element(closer).focus());await settle();expect(document.activeElement).toBe(element(closer));});
});
