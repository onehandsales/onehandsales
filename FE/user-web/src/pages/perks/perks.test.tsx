import { act } from "react";
import { expect, it } from "vitest";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";
const {element,click,choose,navigate,waitFor,settle}=setupPreviewApp('/app/perks?keep=1#perks',true);
// 기능 : 로딩 시간 추측 대신 실제 조회한 다섯 카드 ID를 기다린다.
async function ready(){await waitFor(()=>expect(element('[data-perks-catalog]').querySelectorAll('[data-perk-id]')).toHaveLength(5));}
// 기능 : 실제 OS 검증과 구분한 합성 키보드 이벤트로 조합·Escape 경계를 확인한다.
async function key(selector:string,key:string,isComposing=false){await act(async()=>element(selector).dispatchEvent(new KeyboardEvent('keydown',{key,isComposing,bubbles:true,cancelable:true})));}
// 기능 : 독립 페이지의 모든 카드·본문 링크와 카드별 안내가 외부 신청 없이 같은 CTA로 돌아가는지 확인한다.
it('shows five historical cards without shell and opens all six distinct CTA notices',async()=>{
 await ready();expect(document.title).toBe('Bonsai Perks | Bonsai');expect(document.querySelector('.app-sidebar-desktop')).toBeNull();expect(element('.perks-page').textContent).toContain('Current availability and eligibility are unverified');
 for(const id of ['mindvalley-masterclass','mindvalley-certification','firstbase-incorporate','pollen-membership','consulting-success-course','stride-insurance']){
  const selector=`[data-perk-cta="${id}"]`;await click(selector);await click(selector);expect(document.querySelectorAll('dialog')).toHaveLength(1);expect(element('dialog').textContent).toContain('does not open an application');expect(element('dialog').querySelector('a[href]')).toBeNull();await click('dialog .dialog__footer button');expect(document.activeElement===element(selector)).toBe(true);
 }
});
// 기능 : 취소와 이력 이동은 이전 안내를 폐기하고 재진입에서도 사업 기록 없이 같은 콘텐츠를 조회한다.
it('closes with Escape and discards dialogs across history entries',async()=>{
 await ready();await click('[data-perk-cta="stride-insurance"]');await act(async()=>element('dialog').dispatchEvent(new Event('cancel',{bubbles:true,cancelable:true})));expect(document.querySelector('dialog')).toBeNull();expect(document.activeElement===element('[data-perk-cta="stride-insurance"]')).toBe(true);
 await click('[data-perk-cta="pollen-membership"]');await navigate('/app/settings/profile');await act(async()=>router.navigate(-1));await ready();expect(document.querySelector('dialog')).toBeNull();await act(async()=>router.navigate(1));expect(router.state.location.pathname).toBe('/app/settings/profile');
});
// 기능 : 계정 메뉴에서 대시보드 문맥을 전달하고 명시 복귀 시 실제 Perks 메뉴 링크를 복원한다.
it('returns dashboard query/hash/state and actual account-menu entry focus',async()=>{
 await act(async()=>router.navigate('/app?currency=USD&keep=dashboard#summary',{state:{keep:'dashboard-state'}}));await click('.auth-account>button');await click('[data-perks-entry]');await ready();await click('[data-perks-dashboard]');await waitFor(()=>expect(document.activeElement===element('[data-perks-entry]')).toBe(true));expect(router.state.location).toMatchObject({pathname:'/app',search:'?currency=USD&keep=dashboard',hash:'#summary',state:{keep:'dashboard-state'}});
 await act(async()=>router.navigate(-1));await ready();await act(async()=>router.navigate(1));expect(document.querySelector('#account-popover')).toBeNull();
});
// 기능 : 다른 화면 출발의 명시 링크는 대시보드로 가고 브라우저 뒤로가기는 실제 출발 화면을 유지한다.
it('distinguishes Go to Dashboard from history back to settings',async()=>{
 await act(async()=>router.navigate('/app/settings/profile?keep=settings#profile',{state:{keep:'settings-state'}}));await click('.auth-account>button');await click('[data-perks-entry]');await ready();expect(element<HTMLAnchorElement>('[data-perks-dashboard]').getAttribute('href')).toBe('/app');await act(async()=>router.navigate(-1));expect(router.state.location).toMatchObject({pathname:'/app/settings/profile',search:'?keep=settings',hash:'#profile',state:{keep:'settings-state'}});await act(async()=>router.navigate(1));await ready();await click('[data-perks-dashboard]');expect(router.state.location).toMatchObject({pathname:'/app',search:'',hash:'',state:null});
});
// 기능 : 구 placeholder·대소문자·끝 슬래시를 실제 URL에서 정규화한다.
it.each(['/app/pending/perks','/APP/PERKS/'])('normalizes %s while retaining query/hash/state',async path=>{
 await act(async()=>router.navigate(path+'?keep=alias#bottom',{state:{keep:true}}));await ready();expect(router.state.location).toMatchObject({pathname:'/app/perks',search:'?keep=alias',hash:'#bottom',state:{keep:true}});
});
// 기능 : 다른 대상/외부 복귀 query를 오류로 표시하고 복구 버튼이 주소를 실제로 수정한다.
it('recovers invalid target URL without losing unrelated context',async()=>{
 await navigate('/app/perks?workspaceId=other&returnTo=https%3A%2F%2Fevil.test&keep=1#bottom');expect(element('[role="alert"]').textContent).toContain('Invalid perks URL');await click('[role="alert"] .button');await ready();expect(router.state.location.search).toBe('?keep=1');expect(router.state.location.hash).toBe('#bottom');expect(document.activeElement===element('.perks-intro h1')).toBe(true);
});
// 기능 : 조회 실패와 빈 결과/권한 제한을 구별하고 재시도 완료가 다른 살아 있는 초점을 빼앗지 않는다.
it('retries the same catalog and preserves moved focus; empty and denied are distinct',async()=>{
 await ready();await choose('.preview-tools label:nth-of-type(3) select','read-error');await waitFor(()=>expect(element('[role="alert"]').textContent).toContain('Unable to load perks'));await click('.perks-state .button');element('[data-perks-dashboard]').focus();await ready();expect(document.activeElement===element('[data-perks-dashboard]')).toBe(true);
 await choose('.preview-tools label:nth-of-type(3) select','empty');await waitFor(()=>expect(element('.perks-state').textContent).toContain('No perks'));expect(document.querySelector('[data-perks-catalog]')).toBeNull();await choose('.preview-tools label:nth-of-type(3) select','denied');await waitFor(()=>expect(element('[role="alert"]').textContent).toContain('access is unavailable'));expect(document.querySelector('[data-perk-cta]')).toBeNull();
});
// 기능 : 사용자/작업공간 전환 뒤 이전 안내와 늦은 소유자 조회를 새 멤버 화면에 남기지 않는다.
it('discards old dialogs and late reads on actor/workspace changes',async()=>{
 await ready();await click('[data-perk-cta="firstbase-incorporate"]');await choose('.preview-tools label:nth-of-type(2) select','studio-a-two');await ready();expect(document.querySelector('dialog')).toBeNull();expect(element('[data-perks-catalog]').getAttribute('data-perks-workspace')).toBe('studio-a-two');await choose('.preview-tools label:nth-of-type(3) select','slow');await choose('.preview-tools label:first-of-type select','preview-b');await ready();expect(element('[data-perks-catalog]').getAttribute('data-perks-actor')).toBe('preview-b');expect(element('[data-perks-catalog]').getAttribute('data-perks-workspace')).toBe('studio-b');
});
// 기능 : 비로그인 직접 진입은 보호 경계의 실제 로그인 복귀 주소로 연결한다.
it('requires a session for direct Perks access',async()=>{
 await ready();await choose('.preview-tools label:first-of-type select','');await waitFor(()=>expect(router.state.location.pathname).toBe('/login'));expect(new URLSearchParams(router.state.location.search).get('returnTo')).toBe('/app/perks?keep=1#perks');expect(document.querySelector('[data-perk-id]')).toBeNull();
});
// 기능 : 조합 중 CTA 제출을 막고 종료 후 버튼 활성화와 공통 모달 취소를 복구한다.
it('blocks composing activation and preserves keyboard-readable long content',async()=>{
 await ready();const selector='[data-perk-cta="consulting-success-course"]';await act(async()=>element(selector).dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})));await key(selector,'Enter',true);await click(selector);expect(document.querySelector('dialog')).toBeNull();await act(async()=>element(selector).dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));await click(selector);expect(element('dialog').textContent).toContain('Consulting Success');await click('[aria-label="Close dialog"]');expect(document.activeElement===element(selector)).toBe(true);expect(element('[data-perk-id="perk-consulting-success-course"]').textContent).toContain('step-by-step');expect(element('[data-perk-id="perk-stride-insurance"]').textContent).toContain('4 out of 5');
});
// 기능 : 조회 중 이탈한 결과는 재진입한 화면의 오류/선택 상태를 복원하지 않는다.
it('aborts a slow read on navigation and restores only a fresh catalog',async()=>{
 await choose('.preview-tools label:nth-of-type(3) select','slow');await navigate('/app/referral');await settle(1600);expect(document.querySelector('[data-perks-catalog]')).toBeNull();await navigate('/app/perks');await ready();expect(document.querySelector('dialog')).toBeNull();
});

// 기능 : 조합 중 명시 대시보드 이동을 실행하지 않고 조합 종료 뒤 정상 링크를 유지한다.
it('keeps the Perks page during composing dashboard activation',async()=>{
 await ready();await act(async()=>element('[data-perks-dashboard]').dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})));await key('[data-perks-dashboard]','Enter',true);await click('[data-perks-dashboard]');expect(router.state.location.pathname).toBe('/app/perks');await act(async()=>element('[data-perks-dashboard]').dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));await click('[data-perks-dashboard]');expect(router.state.location.pathname).toBe('/app');
});
// 기능 : 안내에서 조합을 끝내지 않고 닫아도 상위 페이지에 조합 잠금이 남지 않는다.
it('discards dialog composition on cancel without locking dashboard navigation',async()=>{
 await ready();await click('[data-perk-cta="pollen-membership"]');await act(async()=>element('dialog').dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})));await click('[aria-label="Close dialog"]');await click('[data-perks-dashboard]');expect(router.state.location.pathname).toBe('/app');
});

// 기능 : 같은 선택값을 재선택하면 안내와 조회 문맥을 그대로 보존한다.
it('preserves an open notice when reselecting the same scope',async()=>{
 await ready();await click('[data-perk-cta="stride-insurance"]');await choose('.preview-tools label:nth-of-type(2) select','studio-a');await choose('.preview-tools label:first-of-type select','preview-a');expect(element('dialog').textContent).toContain('Stride');expect(element('[data-perks-catalog]').getAttribute('data-perks-workspace')).toBe('studio-a');
});
// 기능 : 읽기 재시도 버튼이 사라지면 제목으로 복구하고 모달이 없는 화면 Escape는 임의 이동을 만들지 않는다.
it('restores removed retry focus without inventing page Escape navigation',async()=>{
 await choose('.preview-tools label:nth-of-type(3) select','read-error');await waitFor(()=>expect(element('[role="alert"]').textContent).toContain('Unable to load'));element('.perks-state .button').focus();await click('.perks-state .button');await ready();expect(document.activeElement===element('.perks-intro h1')).toBe(true);await key('.perks-intro h1','Escape');expect(router.state.location.pathname).toBe('/app/perks');
});

// 기능 : 같은 경로의 새 이력 항목에서 이전 헤더 조합이 대시보드 복귀를 막지 않게 한다.
it('drops header composition after a new Perks history entry',async()=>{
 await ready();await act(async()=>element('[data-perks-dashboard]').dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})));
 await navigate('/app/perks?keep=new-entry#bottom');await ready();await click('[data-perks-dashboard]');expect(router.state.location.pathname).toBe('/app');
});
// 기능 : 조합 중 잘못된 주소로 이동해도 새 오류 화면의 URL 복구를 실행할 수 있어야 한다.
it('drops old composition before invalid URL recovery',async()=>{
 await ready();await act(async()=>element('[data-perks-dashboard]').dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})));
 await navigate('/app/perks?workspaceId=other&keep=recover#bottom');await click('[role="alert"] .button');await ready();expect(router.state.location.search).toBe('?keep=recover');
});
// 기능 : 라우터가 허용한 대시보드 별칭에서도 기간/통화와 출발 state를 표준 대시보드 복귀에 보존한다.
it('preserves dashboard context from a mixed-case trailing-slash origin',async()=>{
 await act(async()=>router.navigate('/APP/?currency=USD&keep=alias#summary',{state:{keep:'alias-origin'}}));await click('.auth-account>button');await click('[data-perks-entry]');await ready();
 expect(element<HTMLAnchorElement>('[data-perks-dashboard]').getAttribute('href')).toBe('/app?currency=USD&keep=alias#summary');await click('[data-perks-dashboard]');expect(router.state.location).toMatchObject({pathname:'/app',search:'?currency=USD&keep=alias',hash:'#summary',state:{keep:'alias-origin'}});
 await waitFor(()=>expect(document.activeElement===element('[data-perks-entry]')).toBe(true));
});
