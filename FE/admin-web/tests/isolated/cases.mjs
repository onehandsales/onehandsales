/* global window, document, localStorage, sessionStorage, history, location, innerWidth, requestAnimationFrame, MutationObserver, CompositionEvent, KeyboardEvent, Event, PageTransitionEvent, PopStateEvent, AbortController, Response, ReadableStream, TextEncoder, setTimeout, URL */
import { expect } from "@playwright/test";

// 기능 : 입력을 직접 제출하고 사용자가 확인할 수 있는 결과를 기다린다.
async function submit(page, value) {
  await page.getByLabel("App access token").fill(value);
  await page.getByRole("button", { name: "Verify admin" }).click();
}

// 기능 : 새 방문에서 이전 권한·입력·표시가 남지 않았는지 확인한다.
async function loggedOut(page) {
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel("App access token")).toHaveValue("");
  await expect(page.locator("html")).toHaveAttribute("data-verified","false");
  await expect(page.getByText("Admin verified")).toHaveCount(0);
  await expect(page.getByText("fixture@example.invalid")).toHaveCount(0);
}

// 기능 : 실제 CORS와 08의 성공·실패를 브라우저 자체 전송으로 확인한다.
export async function browserCases(browser,origin,other,fixture,phase) {
  const context = await browser.newContext({ viewport: { width:320,height:640 }, hasTouch:true });
  const page = await context.newPage();
  const input = page.getByLabel("App access token");
  const verify = page.getByRole("button",{name:"Verify admin"});
  const alert = page.getByRole("alert");
  const clear = page.getByRole("button",{name:"Clear token"});
  const requests = [];
  const statuses = [];
  const unexpected = [];
  const privacy = [];
  page.on("request", request => {
    const url = new URL(request.url());
    if ([origin,other].includes(url.origin)) return;
    if (request.url() !== fixture.api+"/admin/api/me" || request.method() !== "GET") unexpected.push(true);
    else {
      requests.push(request.method());
      privacy.push(request.allHeaders().then(headers => !headers.cookie && !headers.referer &&
        !headers["content-type"] && /^Bearer /.test(headers.authorization)));
    }
  });
  page.on("response", response => {
    if (response.url() === fixture.api+"/admin/api/me") statuses.push(response.status());
  });

  // 1. 보호 경로와 복귀 자료는 외부 URL이나 같은 주소의 이전 방문에 위임하지 않는다.
  phase("direct");
  for (const path of ["/","/login","/missing?from=//untrusted.invalid","/%252F%252Fexample.invalid","#/login",
      "/login/","/%6cogin","/login?from=%5C%5Cbad#other"]) {
    await page.goto(origin+path);
    await loggedOut(page);
  }
  await page.evaluate(() => {
    localStorage.setItem("user-marker","unchanged");
    sessionStorage.setItem("other","untouched");
    document.cookie = "fixture=unrelated; Path=/; SameSite=Lax";
    history.replaceState({usr:{from:"//untrusted.invalid"}},"","/login");
  });
  await page.reload();
  await loggedOut(page);
  await expect(input).toHaveAttribute("type","password");
  phase("composition");
  await input.fill("synthetic");
  await input.evaluate(async field => {
    field.dispatchEvent(new CompositionEvent("compositionstart",{bubbles:true}));
    const enter = code => field.dispatchEvent(new KeyboardEvent("keydown",
      {bubbles:true,cancelable:true,key:"Enter",keyCode:code}));
    if (enter(13)) throw Error("composition");
    field.dispatchEvent(new CompositionEvent("compositionend",{bubbles:true}));
    if (enter(13)) throw Error("composition end");
    await Promise.resolve();
    if (enter(229) || !enter(13)) throw Error("229");
  });
  await input.fill("bad value");
  await verify.tap();
  await expect(alert).toHaveText("토큰을 확인해 주세요.");
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("");
  expect(requests.length).toBe(0);

  // 2. 허용 출처에서는 잘못된 자격과 Owner의 역할 거절을 구분한다.
  phase("real-401");
  await input.fill("synthetic");
  await input.press("Enter");
  await expect(alert).toHaveText("토큰을 확인해 주세요.");
  await expect(input).toBeFocused();
  await loggedOut(page);
  expect(statuses).toEqual([401]);
  phase("real-403");
  await submit(page,fixture.owner);
  await expect(alert).toHaveText("관리자 권한이 필요해요.");
  await expect(input).toBeFocused();
  await loggedOut(page);
  phase("real-503");
  // 서버의 5초 한도가 먼저 끝나는 응답을 FE의 7초 판독 한도와 구분한다.
  const response = page.waitForResponse(result => result.status() === 503);
  await submit(page,fixture.delayed);
  await response;
  await expect(alert).toHaveText("관리자 권한을 확인하지 못했습니다. 다시 입력해 주세요.");
  await loggedOut(page);
  await input.fill("  "+fixture.valid+"  ");
  await input.press("Tab");
  await expect(verify).toBeFocused();
  phase("real-200");
  await verify.press("Enter");
  await expect(page).toHaveURL(origin+"/");
  await expect(clear).toBeVisible();
  await expect(page.locator("dd")).toHaveText(["ADMIN","-"]);
  await clear.tap();
  await loggedOut(page);
  await submit(page,fixture.linked);
  await expect(page.getByText("fixture@example.invalid")).toBeVisible();
  expect(statuses).toEqual([401,403,503,200,200]);
  expect(requests.length).toBe(5);
  expect((await Promise.all(privacy)).every(Boolean)).toBe(true);
  expect(await page.evaluate(() => localStorage.length === 1 && localStorage.getItem("user-marker")==="unchanged" &&
    sessionStorage.length === 1 && sessionStorage.getItem("other")==="untouched" &&
    document.cookie === "fixture=unrelated" && !JSON.stringify(history.state).includes("eyJ") &&
    !document.body.innerText.includes("external11") && !document.body.innerText.includes("eyJ"))).toBe(true);

  // 3. 복원·새로고침·기록 이동 시 로컬 성공을 재생하지 않는다.
  phase("restore");
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:true}));
    if (document.body.innerText.includes("fixture@")) throw Error("stale");
    window.dispatchEvent(new PageTransitionEvent("pageshow",{persisted:true}));
  });
  await loggedOut(page);
  await submit(page,fixture.valid);
  await expect(clear).toBeVisible();
  await page.reload();
  await loggedOut(page);
  await page.evaluate(() => { history.pushState({},"","/login"); window.dispatchEvent(new PopStateEvent("popstate")); });
  await submit(page,fixture.linked);
  await expect(clear).toBeVisible();
  await page.goBack();
  await loggedOut(page);
  await page.goForward();
  await loggedOut(page);
  phase("narrow");
  await page.evaluate(() => { document.documentElement.style.zoom = "200%"; });
  await expect(verify).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // 4. 실서버가 허용하지 않은 두 번째 출처에서는 브라우저가 판독을 막는다.
  phase("cors");
  await page.goto(other+"/login");
  await submit(page,fixture.valid);
  await expect(alert).toHaveText("연결을 확인하고 다시 시도해 주세요.");
  await loggedOut(page);
  expect(unexpected).toEqual([]);
  expect(statuses).toEqual([401,403,503,200,200,200,200]);
  await context.close();
}

// 기능 : 실제 앱의 decoder·타이머·reader를 사용하는 응답 주입 시험이다.
export async function responseCases(browser,origin,phase) {
  phase("decode");
  const page = await browser.newPage();
  await page.goto(origin+"/login");
  await loggedOut(page);
  const result = await page.evaluate(async () => {
    const api = document.documentElement.dataset.api;
    const config = { origin:api,allowedOrigin:api,timeoutMs:7000,maxBytes:65536 };
    const sample = { id:"10000000-0000-4000-8000-000000000008",externalAuthUserId:null,email:null,
      platformRole:"ADMIN",name:'a:"한"',timeZone:"Asia/Seoul",preferredLocale:"en",countryCode:"KR",defaultCurrencyCode:"KRW" };
    const json = JSON.stringify(sample);
    let calls = 0;
    let response;
    const reasons = [];
    // 기능 : 공개 표시값과 안전한 실패 사유만 시험 바깥으로 전달한다.
    const request = async (settings=config, input="fixture", controller=new AbortController()) => {
      try {
        const user = await window.verifyAdmin(settings,input,controller.signal);
        return Object.keys(user).sort().join(",") === "email,id,platformRole" ? "ok" : "leak";
      } catch (failure) { return failure.reason || "exception"; }
    };
    // 기능 : 응답 주입 시험에서도 관리자 전용 호출 옵션을 확인한다.
    window.fetch = async function respond(_url,init) {
      calls++;
      if (init.mode !== "cors" || init.redirect !== "error" || init.cache !== "no-store" ||
          init.credentials !== "omit" || init.referrerPolicy !== "no-referrer") throw Error("transport");
      return response;
    };
    for (const invalid of [""," ","http://localhost:3000",api+"/",api+"?x",api+"#",api.replace("//","//user@")]) {
      reasons.push(await request({...config,origin:invalid,allowedOrigin:invalid}) === "configuration");
    }
    reasons.push(await request({...config,allowedOrigin:""}) === "configuration");
    for (const key of ["maxBytes","timeoutMs"]) {
      for (const value of [0,undefined,-1,Infinity]) reasons.push(await request({...config,[key]:value})==="configuration");
    }
    for (const value of [""," ","two tokens","Bearer t","\tvalid","valid\n","bad\u007f"]) {
      reasons.push(await request(config,value) === "input");
    }
    const before = new AbortController();
    before.abort();
    reasons.push(await request(config,"a",before)==="aborted" && calls===0);

    // 1. 08 9필드와 UTF-8 실제 길이를 확인한다. 추적 헤더 부재만으로 정상 결과를 버리지 않는다.
    // 기능 : 응답 하나당 단일 요청·예상 판정·판독 종료를 함께 검사한다.
    const check = async (body,status=200,expected="protocol",headers={}) => {
      const n = calls;
      response = new Response(body,{status,headers:{"content-type":"application/json",...headers}});
      const reason = await request();
      reasons.push(reason===expected && calls===n+1 && !response.body?.locked);
    };
    await check(json,200,"ok");
    // 기능 : 입력 검사에 이미 쓴 1.2초를 실제 예약 시간에서 차감하는지 확인한다.
    const schedule = window.setTimeout;
    let scheduled;
    let firstClock = true;
    try {
      // 기능 : 검증 시작과 이후 시각을 분리하고 다음 시험에 실제 시계를 돌려준다.
      window.performance.now = function clock() {
        if (!firstClock) return 2200;
        firstClock = false;
        return 1000;
      };
      // 기능 : 설정값과 실제 타이머에 전달한 잔여 시간을 분리해 관찰한다.
      window.setTimeout = function observeLimit(callback, delay) {
        scheduled = delay;
        return schedule(callback, delay);
      };
      await check(json,200,"ok");
      if (scheduled !== 5800) throw Error("request deadline");
    } finally {
      delete window.performance.now;
      window.setTimeout = schedule;
    }
    response = new Response(json,{headers:{"content-type":"application/json"}});
    Object.defineProperty(response,"redirected",{value:true});
    reasons.push(await request()==="protocol" && !response.body.locked);
    for (const key of Object.keys(sample)) {
      await check(JSON.stringify({...sample,[key]:undefined}));
      await check(JSON.stringify({...sample,[key]:false}));
    }
    for (const bad of ["","<html>",json.slice(0,-1),json.replace('"id"', '"\\u0069d":"x","id"'),
        JSON.stringify({...sample,status:"ACTIVE"}),JSON.stringify({...sample,platformRole:"USER"}),
        JSON.stringify({...sample,id:"not-an-id"}),JSON.stringify({...sample,timeZone:"  "}),
        JSON.stringify({...sample,name:"\ud800"}),new Uint8Array([0xc3,0x28])]) await check(bad);
    for (const status of [201,202,204,302]) await check(status===204 ? null : json,status);
    await check(json,200,"protocol",{"content-type":"text/html"});
    await check(json,200,"protocol",{"content-length":"42"});
    for (const size of [65535,65536,65537]) {
      await check(json.padEnd(json.length+size-new TextEncoder().encode(json).length),200,size>65536?"protocol":"ok");
    }
    for (const [status,error,reason] of [[400,"VALIDATION_FAILED","invalid"],[415,"UNSUPPORTED_MEDIA_TYPE","invalid"],
      [401,"AUTH_REQUIRED","input"],[401,"SESSION_EXPIRED","input"],[403,"InactiveUser","restricted"],
      [403,"ADMIN_FORBIDDEN","denied"],[403,"FORBIDDEN","configuration"],[404,"NOT_FOUND","configuration"],
      [500,"INTERNAL_ERROR","unavailable"],[503,"READ_FAILED","unavailable"],[403,"AUTH_REQUIRED","protocol"],
      [403,{code:"ADMIN_FORBIDDEN",message:"private"},"protocol"]]) {
      await check(JSON.stringify({statusCode:status,error}),status,reason);
    }
    await check('{"statusCode":401.00000000000001,"error":"AUTH_REQUIRED"}',401);
    await check('{"statusCode":403,"error":"ADMIN_FORBIDDEN"}',401);
    // 2. 전송 취소를 무시하는 하위 응답과 본문이 끝나지 않는 경우를 분리한다.
    let canceled = 0;
    // 기능 : 소비가 끝나지 않은 본문에서 취소가 한 번만 호출되는지 관찰한다.
    const stream = () => new Response(new ReadableStream({cancel(){ canceled++; }}),
      { headers:{"content-type":"application/json"} });
    const late = new AbortController();
    response = stream();
    const pending = request(config,"a",late);
    await new Promise(resolve => setTimeout(resolve,0));
    late.abort();
    reasons.push(await pending==="aborted" && canceled===1 && !response.body.locked);
    response = stream();
    reasons.push(await request()==="timeout" && canceled===2 && !response.body.locked);
    // 3. 이미 취소된 요청의 응답이 늦게 도착해도 판독하지 않고 반환한다.
    const previous = new AbortController();
    let deliver;
    response = new Promise(resolve => { deliver = resolve; });
    const waiting = request(config,"a",previous);
    previous.abort();
    reasons.push(await waiting==="aborted");
    const unused = stream();
    deliver(unused);
    await new Promise(resolve => setTimeout(resolve,0));
    reasons.push(canceled===3 && !unused.body.locked);
    // 4. 한 바이트씩 나뉜 UTF-8을 최초 시한 안에서 한 번만 복원한다.
    const pieces = new TextEncoder().encode(json);
    let index = 0;
    await check(new ReadableStream({
      // 기능 : 한글의 여러 바이트가 서로 다른 읽기에서 도착하도록 나눈다.
      pull(controller) {
        if (index === pieces.length) controller.close();
        else controller.enqueue(pieces.subarray(index, ++index));
      },
    }),200,"ok");
    return reasons.map((pass,i) => pass ? null : i).filter(n=>n!==null);
  });
  expect(result).toEqual([]);
  await page.close();
}

// 기능 : 응답 도착 순서와 브라우저 방문을 명시적으로 교환해 이전 시도의 효과를 검사한다.
export async function lifetimeCases(browser,origin,phase) {
  phase("lifetime");
  const page = await browser.newPage();
  await page.goto(origin+"/login");
  await loggedOut(page);
  await page.evaluate(() => {
    window.attempts = [];
    window.homeScreens = 0;
    new MutationObserver(records => {
      for (const record of records) for (const added of record.addedNodes) {
        if (added.textContent?.includes("Admin verified")) window.homeScreens++;
      }
    }).observe(document.getElementById("root"),{ childList:true,subtree:true });
    window.fetch = (_url,{signal}) => new Promise((resolve,reject) => {
      window.attempts.push({signal,resolve,reject});
    });
  });
  const input = page.getByLabel("App access token");
  const button = page.getByRole("button",{name:"Verify admin"});
  const clear = page.getByRole("button",{name:"Clear token"});
  // 기능 : 지연 응답의 성공·실패를 개별 요청에 귀속하고 렌더까지 기다린다.
  async function finish(index,mode="success") {
    await page.evaluate(async ({index,mode}) => {
      const item = window.attempts[index];
      if (mode==="error") item.reject(Error("sensitive"));
      else {
        const data = {id:"10000000-0000-4000-8000-000000000008",externalAuthUserId:null,
          email:"attempt"+index+"@example.invalid",name:"private",platformRole:"ADMIN",
          preferredLocale:"en",timeZone:"UTC",countryCode:"US",defaultCurrencyCode:"USD"};
        item.resolve(new Response(mode==="broken" ? "private" : JSON.stringify(data),
          {headers:{"content-type":"application/json"}}));
      }
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    },{index,mode});
  }
  // 1. 렌더 전 중복 시도·대기 중 logout·늦은 성공을 구분한다.
  await input.fill("A");
  await input.evaluate(field => { field.form.requestSubmit(); field.form.requestSubmit(); });
  await expect(button).toBeDisabled();
  expect(await page.evaluate(()=>window.attempts.length)).toBe(1);
  await page.evaluate(()=>window.dispatchEvent(new Event("test-logout")));
  await loggedOut(page);
  await finish(0);
  await loggedOut(page);
  // 2. 이전 finally는 새 입력과 대기·초점·현재 홈을 변경할 수 없다.
  phase("edit");
  await submit(page,"A");
  await input.fill("B");
  await expect(button).toBeEnabled();
  expect(await page.evaluate(()=>window.attempts.length)).toBe(2);
  await button.click();
  await input.focus();
  await finish(1,"error");
  await expect(button).toBeDisabled();
  await expect(input).toHaveValue("B");
  await expect(input).toBeFocused();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await input.fill("C");
  await button.click();
  await input.fill("D");
  await button.click();
  await finish(4);
  await expect(clear).toBeVisible();
  await finish(2);
  await finish(3,"error");
  await expect(page.getByText("attempt4@example.invalid")).toBeVisible();
  await clear.click();
  await loggedOut(page);
  expect(await page.evaluate(()=>window.attempts.slice(0,4).every(a=>a.signal.aborted))).toBe(true);
  // 3. 같은 주소의 새 방문, 잘못된 현재 응답과 재입력, 홈 인계 중 무효화를 검사한다.
  phase("revisit");
  await submit(page,"E");
  await page.evaluate(()=>{history.pushState({},"","/login");window.dispatchEvent(new PopStateEvent("popstate"));});
  await loggedOut(page);
  await input.fill("F");
  await finish(5);
  await expect(input).toHaveValue("F");
  await button.click();
  await finish(6,"broken");
  await expect(page.getByRole("alert")).toHaveText("관리자 권한을 확인하지 못했습니다.");
  await expect(input).toBeFocused();
  await loggedOut(page);
  phase("handoff");
  await submit(page,"G");
  await page.evaluate(()=>{
    const original = history.replaceState.bind(history);
    history.replaceState = (...args) => {
      original(...args);
      if (location.pathname === "/") {
        history.replaceState = original;
        window.dispatchEvent(new Event("test-logout"));
      }
    };
  });
  await finish(7);
  await loggedOut(page);
  expect(await page.evaluate(()=>[window.attempts.length,window.homeScreens])).toEqual([8,1]);
  // 4. 제출 직후의 pagehide로 비밀 입력을 비운다. 하위 요청이 늦게 성공해도 재개하지 않는다.
  await submit(page,"H");
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:true})));
  await loggedOut(page);
  await finish(8);
  await loggedOut(page);
  expect(await page.evaluate(()=>[window.attempts.length,window.homeScreens,window.attempts[8].signal.aborted]))
    .toEqual([9,1,true]);
  await page.close();
}
