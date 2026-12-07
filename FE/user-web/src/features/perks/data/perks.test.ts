import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createPerksSource } from "./perks-source";
import { perkReferenceUrl } from "../model/perks";
import { consumePerksReturn, perksDashboardOrigin, requestPerksReturn } from "../model/perks-navigation";
// 기능 : 조회 지연만 가상 시계로 완료하고 오류를 즉시 수신한다.
async function finish<T>(promise: Promise<T>) { const outcome = promise.then(value => ({ value }), error => ({ error })); await vi.runAllTimersAsync(); const result = await outcome; if ('error' in result) throw result.error; return result.value; }
// 기능 : 실제 runtime의 본인 문맥으로 읽기 전용 제휴 조회를 준비한다.
function setup() { const runtime = createPreviewRuntime(); runtime.setSession('preview-a'); const source = createPerksSource(runtime);
  // 기능 : 현재 사용자/작업공간/차수를 조회 시작 시 고정한다.
  function scope() { const state = runtime.getSnapshot(); return { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }; }
  // 기능 : 독립 신호로 현재 문맥의 카탈로그를 조회한다.
  function read() { return source.read(scope(), new AbortController().signal); }
  return { runtime, source, scope, read };
}
beforeEach(()=>vi.useFakeTimers());afterEach(()=>vi.useRealTimers());
// 기능 : 공통 콘텐츠 ID/순서와 문맥 ID를 구별하며 조회·Reset은 이용/보상 기록을 생성하지 않는다.
it('preserves five stable independent cards, copied data and current actor/workspace',async()=>{
 const s=setup(),before=s.runtime.getSnapshot(),a=await finish(s.read());
 expect(a.cards.map(card=>card.brand)).toEqual(['Mindvalley','firstbase','Pollen','Consulting Success','Stride']);expect(new Set(a.cards.map(card=>card.id)).size).toBe(5);expect(new Set(a.cards.flatMap(card=>[card.cta.id,...(card.inlineCta?[card.inlineCta.id]:[])])).size).toBe(6);
 expect(await finish(s.read())).toEqual(a);expect(s.runtime.getSnapshot()).toBe(before);a.cards[0]!.perk='tampered';expect((await finish(s.read())).cards[0]!.perk).toContain('50%');
 s.runtime.setWorkspace('studio-a-two');const b=await finish(s.read());expect(b.workspaceId).toBe('studio-a-two');expect(b.cards.map(x=>x.id)).toEqual(a.cards.map(x=>x.id));s.runtime.setSession('preview-b');expect((await finish(s.read())).actorId).toBe('preview-b');s.runtime.reset();s.runtime.setSession('preview-a');expect((await finish(s.read())).cards).toEqual(b.cards);
});
// 기능 : 빈 데이터·조회 실패·읽기 제한을 구분하고 같은 요청 문맥의 명시 재시도를 확인한다.
it('separates empty, failed, denied and invitation-restricted reads',async()=>{
 const s=setup();s.runtime.setScenario('read-error');await expect(finish(s.read())).rejects.toThrow('Retry the same workspace');expect((await finish(s.read())).cards).toHaveLength(5);s.runtime.setScenario('empty');expect((await finish(s.read())).cards).toEqual([]);s.runtime.setScenario('denied');await expect(s.read()).rejects.toMatchObject({kind:'denied'});
 s.runtime.setScenario('normal');const session=s.runtime.getSnapshot().session!;s.runtime.openSession({...session,role:'member',memberships:{'studio-a':{role:'member',invitation:{teamRowId:'invited',role:'Collaborator',projectIds:[],allProjects:false}}}});await expect(s.read()).rejects.toMatchObject({kind:'denied'});
});
// 기능 : 지연 중 사용자·작업공간·시나리오 변경과 취소 뒤 이전 조회 결과를 반환하지 않는다.
it.each(['actor','workspace','scenario','abort'])('discards late %s results',async change=>{
 const s=setup();s.runtime.setScenario('slow');const controller=new AbortController(),result=s.source.read(s.scope(),controller.signal).catch(error=>error);if(change==='actor')s.runtime.setSession('preview-b');if(change==='workspace')s.runtime.setWorkspace('studio-a-two');if(change==='scenario')s.runtime.setScenario('normal');if(change==='abort')controller.abort();await vi.runAllTimersAsync();expect(await result).toMatchObject({name:'AbortError'});
});
// 기능 : 확인된 일반 주소와 미확인 목적지를 구별하며 외부 코드·개인정보 인수를 만들지 않는다.
it('keeps reference URLs separate from unknown application destinations',async()=>{
 const s=setup(),catalog=await finish(s.read());expect(catalog.cards[2]!.cta.referenceUrl).toBeNull();expect(catalog.cards[4]!.cta.referenceUrl).toBe('https://bonsai.stridehealth.com/');for(const card of catalog.cards)expect(perkReferenceUrl(card.cta.referenceUrl)).toBe(card.cta.referenceUrl);
 for(const value of ['javascript:alert(1)','https://evil.test','https://www.firstbase.io/?token=secret','https://user:pass@www.firstbase.io','/relative','not a url'])expect(perkReferenceUrl(value)).toBeNull();
});
// 기능 : 대시보드 링크는 다른 출발 경로와 외부/타인/자기 참조를 복귀 대상으로 사용하지 않는다.
it('preserves only same-scope dashboard context and consumes focus once',()=>{
 const s=setup(),state=s.runtime.getSnapshot(),origin={actorId:'preview-a',workspaceId:'studio-a',pathname:'/app',search:'?currency=USD',hash:'#summary',state:{keep:true}};
 expect(perksDashboardOrigin(origin,state)).toEqual(origin);expect(perksDashboardOrigin({...origin,pathname:'/APP/'},state)).toEqual(origin);for(const patch of [{actorId:'preview-b'},{workspaceId:'studio-b'},{pathname:'/app/settings/profile'},{pathname:'/app/perks'},{pathname:'https://evil.test'},{pathname:'//evil.test'},{pathname:'//app'},{pathname:'/app/../app'},{pathname:undefined},{search:'bad'},{hash:'bad'}])expect(perksDashboardOrigin({...origin,...patch},state)).toBeNull();
 requestPerksReturn(state,origin);expect(consumePerksReturn(state,'/app?currency=USD#summary')).toBe(true);expect(consumePerksReturn(state,'/app?currency=USD#summary')).toBe(false);requestPerksReturn(state,origin);s.runtime.setSession('preview-b');expect(consumePerksReturn(s.runtime.getSnapshot(),'/app?currency=USD#summary')).toBe(false);
});

// 기능 : 취소된 읽기가 일회 실패를 소비하지 않으며 중첩 CTA 반환값도 원본과 분리한다.
it('preserves failure after abort and clones nested CTA evidence', async () => {
  const s = setup(); s.runtime.setScenario('read-error'); const controller = new AbortController();
  const abandoned = s.source.read(s.scope(), controller.signal).catch(error => error); controller.abort();
  expect(await finish(abandoned)).toMatchObject({ name: 'AbortError' });
  await expect(finish(s.read())).rejects.toMatchObject({ kind: 'read' });
  const catalog = await finish(s.read()); catalog.cards[0]!.cta.referenceUrl = 'https://evil.test'; catalog.cards[0]!.inlineCta!.label = 'changed';
  const current = await finish(s.read()); expect(current.cards[0]!.cta.referenceUrl).toBe('https://www.mindvalley.com/'); expect(current.cards[0]!.inlineCta!.label).toBe('free Masterclass here');
  expect(current.cards[4]!.cta.evidence).toContain('December 1, 2026 archive review');
});
