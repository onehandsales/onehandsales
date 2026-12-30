import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { chromium } from "@playwright/test";
import ts from "typescript";

// 기능 : 실제 사용자 앱·환경을 띄우지 않고 공통 client 두 모듈만 전용 출처에서 제공한다.
function serveClient(req, res) {
  if (req.url === "/api/redirect") {
    res.writeHead(307, { Location: "/blocked" });
    return res.end();
  }
  if (req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end('<meta name="viewport" content="width=device-width"><title>전송 시험</title>');
  }
  if (!["/user-http", "/http-response"].includes(req.url)) {
    res.writeHead(404);
    return res.end();
  }
  const source = readFileSync(new URL("../src/lib/http" + req.url + ".ts", import.meta.url), "utf8");
  const compilerOptions = { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext };
  res.writeHead(200, { "Content-Type": "text/javascript" });
  res.end(ts.transpileModule(source, { compilerOptions }).outputText);
}

// 기능 : 실제 Chromium fetch로 합성 분기의 CORS·노출 헤더·판독·실패 복귀를 검증한다.
async function exercise({ origin, reset }) {
  const { sendUserRequest } = await import("/user-http");
  let calls = 0;
  const target = { origin, base: "/api", allowedOrigins: [origin], send(url, options) {
    calls++;
    return fetch(url, options);
  } };
  const input = { signals: [], current: () => true };
  const read = {
    confirmed: true, method: "GET", path: "/probe/read", request: "empty", requiredHeaders: [],
    credentials: "omit", effect: "read", timeoutMs: 6000, responseBytes: 256,
    success: { 200: { format: "json", decode: value => value.ok === true } },
    errors: [{ status: 503, code: "READ_FAILED" }, { status: 401, code: "SESSION_EXPIRED" }],
  };
  const write = { ...read, method: "POST", request: "json", effect: "change", path: "/probe", query: ["mode"],
    success: { 201: { format: "json", decode: value => value.ok === true } } };
  const out = [];
  // 기능 : 민감한 요청·응답 값 없이 상태와 안전한 판정만 부모 시험으로 돌려준다.
  async function run(contract, fields = {}) {
    const result = await sendUserRequest(target, contract, { ...input, ...fields });
    out.push(result.ok ? [result.status, result.value, Boolean(result.requestId)] :
      [result.failure.safeCode, result.failure.commitState]);
  }
  if (reset) {
    await run(write, { body: { v: 0 }, query: { mode: "reset" } });
    return { out, calls };
  }
  // 허용하지 않은 사전 요청과 redirect는 응답 DTO를 얻지 못하고 전송 실패로 끝난다.
  await run({ ...read, requiredHeaders: ["x-unregistered"] }, { headers: { "x-unregistered": "synthetic" } });
  await run(read);
  await run({ ...read, path: "/probe/denied" });
  await run({ ...read, path: "/probe/asset/file", success: { 200: { format: "binary",
    decode: (value, headers) => value.length === 3 && headers.get("Content-Disposition") === "attachment" } } });
  await run(write, { body: { v: 0 } });
  await run({ ...write, success: { 202: { format: "json", decode: value => value.status } } },
    { body: { v: 0 }, query: { mode: "accepted" } });
  for (const mode of ["start", "advance"]) {
    const name = mode === "start" ? "x-submission-init" : "x-submission-proof";
    await run({ ...write, requiredHeaders: [name], success: { 201: { format: "json",
      decode: (value, headers) => value.ok && headers.has("x-submission-write") &&
        headers.has("x-submission-read") === (mode === "start") } } },
    { body: { v: false }, query: { mode }, headers: { [name]: "synthetic" } });
  }
  await run(write, { body: { v: 0 }, query: { mode: "lost" } });
  const remove = { ...read, method: "DELETE", path: "/probe", query: ["pending"],
    requiredHeaders: ["authorization", "x-team-mode", "idempotency-key"],
    success: { 204: { format: "empty", decode: value => value === undefined } },
    errors: [{ status: 409, code: "OPERATION_PENDING" }] };
  const headers = { authorization: "Bearer synthetic", "idempotency-key": "90000000-0000-4000-8000-000000000009", "x-team-mode": "result" };
  await run(remove, { headers, query: { pending: "1" } });
  await run(remove, { headers });
  await run({ ...remove, effect: "change" }, { headers: { ...headers, "x-team-mode": "apply" } });
  await run({ ...read, path: "/probe/failed" });
  await run(read);
  await run({ ...write, path: "/probe/session", request: "empty", credentials: "include",
    errors: [{ status: 401, code: "AUTH_REQUIRED" }] });
  return { out, calls };
}

// 기능 : 전용 자원만 생성하며 두 서버 모두 충돌 없는 loopback 임시 포트를 사용한다.
async function verify() {
  const ui = createServer(serveClient);
  let api, browser;
  // 기능 : 자식이 응답 없이 끝나도 검사를 무기한 기다리지 않는다.
  async function receive() {
    const [value] = await once(api, "message", { signal: AbortSignal.timeout(20000) });
    return value;
  }
  try {
    ui.listen(0, "127.0.0.1");
    await once(ui, "listening");
    const pageOrigin = "http://127.0.0.1:" + ui.address().port;
    api = fork("test/http/browser-probe.ts", [pageOrigin], {
      cwd: new URL("../../../BE/", import.meta.url), execArgv: ["-r", "ts-node/register/transpile-only", "-r", "tsconfig-paths/register"],
    });
    const origin = await receive();
    assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    await page.goto(pageOrigin);
    let forwarded = 0;
    let observed = 0;
    // 기능 : redirect 응답을 만났을 때 다음 목적지에 요청이 전혀 없음을 관찰한다.
    page.on("request", function countRedirect(request) {
      if (request.method() === "POST") observed++;
      if (request.url() === pageOrigin + "/blocked") forwarded++;
    });
    const redirect = await page.evaluate(async () => {
      const { sendUserRequest } = await import("/user-http");
      return sendUserRequest({ origin: location.origin, base: "/api", allowedOrigins: [location.origin],
        send: (url, options) => fetch(url, options) }, {
        confirmed: true, method: "GET", path: "/redirect", request: "empty", requiredHeaders: [],
        credentials: "omit", effect: "read", timeoutMs: 3000, responseBytes: 128,
        success: { 200: { format: "json", decode: () => true } }, errors: [],
      }, { current: () => true, signals: [] });
    });
    assert.equal(redirect.failure.kind, "network");
    assert.equal(forwarded, 0);
    const result = await page.evaluate(exercise, { origin, reset: false });
    assert.deepEqual(result, { calls: 15, out: [
      ["network", "미확정"],
      [200, true, true], ["SESSION_EXPIRED", "미확정"], [200, true, true], [201, true, true],
      [202, "pending", true], [201, true, true], [201, true, true], ["network", "불명"],
      ["OPERATION_PENDING", "미확정"], [204, true, true], [204, true, true], ["READ_FAILED", "미확정"],
      [200, true, true], ["AUTH_REQUIRED", "불명"],
    ] });
    api.send("observe");
    const before = await receive();
    assert.equal(before.writes, 5);
    assert.equal(before.removals, 1);
    assert.equal(before.checks, 2);
    assert.equal(before.interrupted, 1);
    assert.ok(before.preflights > 0);
    // 헤더 전 연결 유실은 브라우저 내부 재시도가 가능하다. 앱 호출 수와 실제 도착 수를 분리한다.
    const previous = observed;
    assert.deepEqual(await page.evaluate(exercise, { origin, reset: true }), { calls: 1, out: [["network", "불명"]] });
    api.send("observe");
    const after = await receive();
    assert.equal(after.leaked, false);
    assert.equal(after.distinct, true);
    assert.ok(observed > previous);
    assert.ok(after.writes > before.writes);
    assert.equal(after.arrivals - before.arrivals, after.writes - before.writes);
    assert.equal(after.writes - before.writes, after.interrupted - before.interrupted);
    console.log("Chromium", browser.version(), "기본 14건·CORS 거절·redirect 차단 통과, 헤더 전 단절 fetch 1회",
      "브라우저 요청 이벤트", observed - previous, "HTTP 수신", after.arrivals - before.arrivals,
      "합성 handler", after.writes - before.writes, "업무 저장 없음");
  } finally {
    if (api?.connected) api.disconnect();
    ui.closeAllConnections();
    ui.close();
    await browser?.close();
  }
}

await verify();
