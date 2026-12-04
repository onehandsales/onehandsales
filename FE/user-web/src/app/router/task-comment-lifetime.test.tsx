import { act } from "react";
import { describe, expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
const task="studio-a:task-initial-chat-1";
const {element,click,choose,settle,navigate}=setupPreviewApp(`/app/tasks?task=${task}`,true);
const body='[aria-label="Comment body"]';
// 기능 : 이전 렌더에서 받은 댓글 제출·취소 이벤트를 재실행한다.
function props(node:HTMLElement){return (node as unknown as Record<string,{onClick:()=>void;onSubmit:(e:{preventDefault:()=>void})=>void}>)[Object.keys(node).find(k=>k.startsWith('__reactProps$'))!]!;}
// 기능 : 실제 textarea 입력 경로로 본문을 전달한다.
async function write(value:string){await act(async()=>{const node=element<HTMLTextAreaElement>(body);Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')!.set!.call(node,value);node.dispatchEvent(new Event('input',{bubbles:true}));});}
// 기능 : 댓글의 조합·요청별 취소·실제 방문과 초점 경계를 검증한다.
describe('G27 lifetime',()=>{
 // 기능 : 조합 종료와 같은 구간의 제출은 댓글을 생성하지 않는다.
 it('blocks finalizing composition',async()=>{await settle();await write('Composed comment');await act(async()=>{const n=element(body);n.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));n.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}));element('.task-comment-form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));});await settle();expect(document.querySelector('[data-activity-kind="comment"]')).toBeNull();});
 // 기능 : 취소했던 요청의 버튼은 새 요청을 취소하지 않는다.
 it('rejects an old cancel after resubmission',async()=>{await settle();await choose('[aria-label="Task scenario"]','slow');await settle(1700);await write('Current comment');await click('.task-comment-form button[type="submit"]');const old=props(element('.task-comment-cancel')).onClick;await click('.task-comment-cancel');await click('.task-comment-form button[type="submit"]');await act(async()=>old());await settle(1700);expect(document.querySelectorAll('[data-activity-kind="comment"]')).toHaveLength(1);});
 // 기능 : 댓글 저장 완료가 다른 입력으로 이동한 초점을 빼앗지 않는다.
 it('preserves external focus on completion',async()=>{await settle();await write('Saved comment');await click('.task-comment-form button[type="submit"]');await act(async()=>element('[aria-label="Task title"]').focus());await settle();expect(document.activeElement).toBe(element('[aria-label="Task title"]'));});
 // 기능 : 실제 이동 직후 이전 제출은 원본과 새 화면을 변경하지 않는다.
 it('rejects the old submit immediately after navigation',async()=>{await settle();await write('Stale comment');const old=props(element('.task-comment-form')).onSubmit;await act(async()=>{void navigate('/app/tasks?task='+task+'&visit=2');old({preventDefault(){}});});await settle();expect(document.querySelector('[data-activity-kind="comment"]')).toBeNull();});
});
