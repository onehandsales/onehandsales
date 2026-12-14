import { act } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "@/app/router/router";
const {element,click,choose,navigate,waitFor}=setupPreviewApp('/app/referral?keep=1#ref');
const descriptor=Object.getOwnPropertyDescriptor(navigator,'clipboard');
afterEach(()=>{if(descriptor)Object.defineProperty(navigator,'clipboard',descriptor);else Reflect.deleteProperty(navigator,'clipboard');});
// 기능 : OS 읽기 없이 쓰기 함수만 대체해 인수·비동기 결과를 검증한다.
function clipboard(writeText?: (text:string)=>Promise<void>) {Object.defineProperty(navigator,'clipboard',{configurable:true,value:writeText?{writeText}:undefined});}
// 기능 : 실제 조회된 추천 ID와 URL이 존재할 때에만 후속 조작을 시작한다.
async function ready(){await waitFor(()=>expect(element('[data-referral-id]')).toBeTruthy());return element<HTMLInputElement>('[data-referral-url]').value;}
// 기능 : 버블링 키보드 취소와 합성 조합을 DOM 범위에서만 검증한다.
async function key(selector:string,name:string){await act(async()=>element(selector).dispatchEvent(new KeyboardEvent('keydown',{key:name,bubbles:true,cancelable:true})));}
it('uses an independent screen and waits for one real write completion without changing counters',async()=>{
 const url=await ready();expect(document.title).toBe('Refer a friend | OneHand CRM');expect(document.querySelector('.app-shell')).toBeNull();let resolve!:()=>void;const write=vi.fn(()=>new Promise<void>(done=>{resolve=done;}));clipboard(write);await click('[data-copy-referral]');await click('[data-copy-referral]');expect(write).toHaveBeenCalledExactlyOnceWith(url);expect(document.querySelector('.referral-toast')).toBeNull();expect(element<HTMLButtonElement>('[data-copy-referral]').disabled).toBe(true);await act(async()=>resolve());expect(element('.referral-toast').textContent).toContain('Your link has been copied.');expect(Array.from(document.querySelectorAll('.referral-stats dd'),n=>n.textContent)).toEqual(['0','0','0']);await click('[aria-label="Dismiss copy confirmation"]');expect(document.activeElement===element('[data-copy-referral]')).toBe(true);expect(element<HTMLInputElement>('[data-referral-url]').value).toBe(url);
});
it('retries the same denied URL and restores only the disappearing retry focus',async()=>{
 const url=await ready();const write=vi.fn().mockRejectedValueOnce(new DOMException('Denied','NotAllowedError')).mockResolvedValue(undefined);clipboard(write);await click('[data-copy-referral]');expect(element('.referral-copy-error').textContent).toContain('denied');await act(async()=>element('.referral-copy-error .button').focus());await click('.referral-copy-error .button');expect(write.mock.calls.map(args=>args[0])).toEqual([url,url]);expect(document.activeElement===element('[data-copy-referral]')).toBe(true);
});
it('preserves the user Close focus when retry completes late',async()=>{
 await ready();let resolve!:()=>void;const write=vi.fn().mockRejectedValueOnce(new Error('fail')).mockImplementationOnce(()=>new Promise<void>(done=>{resolve=done;}));clipboard(write);await click('[data-copy-referral]');await act(async()=>element('.referral-copy-error .button').focus());await click('.referral-copy-error .button');await act(async()=>element('.referral-close').focus());await act(async()=>resolve());expect(document.activeElement===element('.referral-close')).toBe(true);
});
it('separates unsupported and manual selection from automatic copy success',async()=>{
 const url=await ready();clipboard();await click('[data-copy-referral]');expect(element('.referral-copy-error').textContent).toContain('unavailable');await click('.referral-copy-error>button:nth-last-child(2)');const input=element<HTMLInputElement>('[data-referral-url]');expect(document.activeElement===input).toBe(true);expect(input.selectionEnd!-input.selectionStart!).toBe(url.length);expect(document.querySelector('[aria-label="Dismiss copy confirmation"]')).toBeNull();await click('[aria-label="Dismiss copy error"]');expect(document.activeElement===element('[data-copy-referral]')).toBe(true);
});
it.each(['close','actor','workspace','scenario'])('discards late copy UI after %s',async change=>{
 const old=await ready();let resolve!:()=>void;clipboard(()=>new Promise<void>(done=>{resolve=done;}));await click('[data-copy-referral]');if(change==='close'){await click('.referral-close');await navigate('/app/referral');}if(change==='actor')await choose('.preview-tools label:first-of-type select','preview-b');if(change==='workspace')await choose('.preview-tools label:nth-of-type(2) select',element<HTMLSelectElement>('.preview-tools label:nth-of-type(2) select').options[1]!.value);if(change==='scenario')await choose('.preview-tools label:nth-of-type(3) select','empty');await act(async()=>resolve());expect(document.querySelector('[aria-label="Dismiss copy confirmation"]')).toBeNull();if(change==='actor'||change==='workspace'){expect(await ready()).not.toBe(old);}if(change==='close')expect(await ready()).toBe(old);
});
it('returns shell entry query/hash/state and restores its focus once',async()=>{
 await act(async()=>router.navigate('/app?keep=42#summary',{state:{origin:'saved'}}));await click('.app-menu-trigger');await click('.workspace-menu [data-referral-entry]');await ready();await click('.referral-close');expect(router.state.location).toMatchObject({pathname:'/app',search:'?keep=42',hash:'#summary',state:{origin:'saved'}});expect(document.activeElement===element('.app-menu-trigger')).toBe(true);await act(async()=>router.navigate(-1));await ready();await key('.referral-page','Escape');expect(router.state.location.search).toBe('?keep=42');
});
it('recovers invalid target queries and redirects the previous placeholder without losing unrelated URL state',async()=>{
 await navigate('/app/pending/referral?keep=1&actorId=other#ref');await waitFor(()=>expect(element('[role="alert"]').textContent).toContain('Invalid referral URL'));await click('.referral-content .button');await ready();expect(router.state.location.search).toBe('?keep=1');expect(router.state.location.hash).toBe('#ref');expect(document.activeElement===element('.referral-content h1')).toBe(true);
});
it('round-trips Affiliate without creating referral or copying history',async()=>{
 const url=await ready();await click('[data-referral-affiliate]');expect(router.state.location.pathname).toBe('/affiliates');await click('.referral-affiliate-return');expect(await ready()).toBe(url);expect(document.activeElement===element('[data-referral-affiliate]')).toBe(true);expect(document.querySelector('.referral-toast')).toBeNull();
});
it('shows local share boundaries, preserves entry focus and blocks composition execution',async()=>{
 const url=await ready(),write=vi.fn().mockResolvedValue(undefined);clipboard(write);await click('[aria-label="Share on Twitter"]');expect(element('dialog').textContent).toContain('currently unavailable');await click('dialog .button');expect(document.activeElement===element('[aria-label="Share on Twitter"]')).toBe(true);await act(async()=>element('[data-referral-url]').dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})));await click('[data-copy-referral]');expect(write).not.toHaveBeenCalled();await act(async()=>element('[data-referral-url]').dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));await click('[data-copy-referral]');expect(write).toHaveBeenCalledExactlyOnceWith(url);expect(element<HTMLInputElement>('#referral-email').readOnly).toBe(true);
});
it('separates read failures, missing records and denied access from normal zero counters',async()=>{
 await choose('.preview-tools label:nth-of-type(3) select','read-error');await waitFor(()=>expect(element('.referral-state[role="alert"]')).toBeTruthy());await click('.referral-state .button');await ready();await choose('.preview-tools label:nth-of-type(3) select','empty');await waitFor(()=>expect(element('.referral-state').textContent).toContain('No referral information'));expect(document.querySelector('[data-copy-referral]')).toBeNull();await choose('.preview-tools label:nth-of-type(3) select','denied');await waitFor(()=>expect(element('.referral-state[role="alert"]').textContent).toContain('unavailable'));expect(document.querySelector('[data-referral-id]')).toBeNull();
});
it('exposes only an inert local destination and never an internal account from a referral code',async()=>{await navigate('/referral/0123456789abcdef0123456789abcdef');expect(document.title).toBe('Referral link | OneHand CRM');expect(element('#main-content').textContent).toContain('currently unavailable');expect(document.querySelector('.app-shell')).toBeNull();await navigate('/referral/not-valid');expect(element('h1').textContent).toBe('Referral link unavailable');});

// 기능 : 브라우저 이력으로 돌아온 추천 화면에는 과거 성공 안내·공유 모달이 남지 않는다.
it('discards transient notices and dialogs on Back/Forward without replaying return focus',async()=>{
 await ready();clipboard(vi.fn().mockResolvedValue(undefined));await click('[data-copy-referral]');await click('[aria-label="Share on Facebook"]');await navigate('/app/settings/profile');await act(async()=>router.navigate(-1));await ready();expect(document.querySelector('dialog')).toBeNull();expect(document.querySelector('.referral-toast')).toBeNull();await act(async()=>router.navigate(1));expect(router.state.location.pathname).toBe('/app/settings/profile');
});
// 기능 : 모달의 취소는 추천 화면을 닫지 않고 실제 공유 진입점에만 초점을 돌린다.
it('cancels a share dialog without leaving the referral page',async()=>{
 await ready();await click('[aria-label="Share on LinkedIn"]');await act(async()=>element('dialog').dispatchEvent(new Event('cancel',{bubbles:true,cancelable:true})));expect(router.state.location.pathname).toBe('/app/referral');expect(document.activeElement===element('[aria-label="Share on LinkedIn"]')).toBe(true);expect(document.querySelector('dialog')).toBeNull();
});
// 기능 : 멤버의 본인 조회/복사를 허용하되 이전 소유자의 URL·통계는 재사용하지 않는다.
it('allows a regular member to copy only their current referral URL',async()=>{
 const old=await ready();await choose('.preview-tools label:first-of-type select','preview-b');const own=await ready(),write=vi.fn().mockResolvedValue(undefined);expect(own).not.toBe(old);clipboard(write);await click('[data-copy-referral]');expect(write).toHaveBeenCalledExactlyOnceWith(own);expect(element('[data-referral-id]').getAttribute('data-referral-id')).toContain('preview-b');
});

// 기능 : 같은 추천 화면으로 해석되는 URL도 정규화 후 Affiliate 왕복 문맥을 유지한다.
it.each(['/app/referral/','/APP/REFERRAL'])('review: preserves Affiliate return from %s',async path=>{
 await act(async()=>router.navigate(path+'?keep=alias#link',{state:{referralEntry:{actorId:'preview-a',workspaceId:'studio-a',pathname:'/app',search:'?keep=origin',hash:'#summary',state:{origin:'retained'}}}}));await ready();expect(router.state.location.pathname).toBe('/app/referral');expect(router.state.location.search).toBe('?keep=alias');expect(router.state.location.hash).toBe('#link');await click('[data-referral-affiliate]');await click('.referral-affiliate-return');await ready();expect(document.activeElement===element('[data-referral-affiliate]')).toBe(true);await click('.referral-close');expect(router.state.location).toMatchObject({pathname:'/app',search:'?keep=origin',hash:'#summary',state:{origin:'retained'}});
});
// 기능 : Clipboard 객체 접근에서 발생한 권한 거부도 실패로 표시하고 같은 URL로 명시적 재시도한다.
it('review: retries access-level clipboard denial with the same URL',async()=>{
 const url=await ready();Object.defineProperty(navigator,'clipboard',{configurable:true,get(){throw new DOMException('Unavailable','SecurityError');}});await click('[data-copy-referral]');expect(element('.referral-copy-error').textContent).toContain('denied');expect(document.querySelector('[aria-label="Dismiss copy confirmation"]')).toBeNull();const write=vi.fn().mockResolvedValue(undefined);clipboard(write);await click('.referral-copy-error .button');expect(write).toHaveBeenCalledExactlyOnceWith(url);expect(element('.referral-toast').textContent).toContain('Your link has been copied.');
});
// 기능 : 같은 실패가 반복되어도 사라진 재시도 버튼의 초점을 잃지 않는다.
it('review: preserves usable focus on repeated immediate copy failures',async()=>{
 await ready();clipboard(vi.fn().mockRejectedValue(new DOMException('Denied','NotAllowedError')));await click('[data-copy-referral]');await act(async()=>element('.referral-copy-error .button').focus());await click('.referral-copy-error .button');expect(element('.referral-copy-error').textContent).toContain('denied');expect(document.activeElement===element('[data-copy-referral]')||document.activeElement===element('.referral-copy-error .button')).toBe(true);
});
