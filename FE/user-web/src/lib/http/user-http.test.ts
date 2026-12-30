import { afterEach, describe, expect, it, vi } from "vitest";
import { selectUserRuntime } from "@/app/providers/user-runtime";
import { sendUserRequest } from "./user-http";
import type { Attempt, HttpBranch, LiveTarget } from "./user-http";
import { createAccessLifetime, createSubmissionLock, createSourceLifetime } from "./request-lifetime";

const origin = "https://api.example.test";
const id = "90000000-0000-4000-8000-000000000009";
const trace = "81000000-0000-4000-8000-000000000001";
const media = { "content-type": "application/json", "x-request-id": trace };
const input: Attempt = { current: () => true, signals: [], body: { v: false } };
const branch: HttpBranch<boolean> = {
  confirmed: true, method: "POST", path: "/write", request: "json", credentials: "omit",
  requiredHeaders: [], effect: "change", responseBytes: 128, timeoutMs: 1000,
  success: { 201: { format: "json", decode(value) {
    if (!value || typeof value !== "object" || !("ok" in value) || value.ok !== true || Object.keys(value).length !== 1) throw new Error();
    return true;
  } } },
  errors: [{ status: 401, code: "SESSION_EXPIRED" }, { status: 409, code: "CONFLICT", retryable: true },
    { status: 400, code: "INVALID", fields: ["v"], noEffect: true }],
};

// 기능 : 네트워크를 열지 않고 한 요청의 실제 전송 옵션과 호출 수를 확인한다.
function target(send: LiveTarget["send"]): LiveTarget {
  return { origin, base: "/api", allowedOrigins: [origin], send };
}
// 기능 : 매번 새 스트림으로 합성 응답을 생성한다.
function json(text = '{"ok":true}', status = 201) {
  return new Response(text, { status, headers: media });
}
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

describe("송신 전 검사", () => {
  it.each([null, undefined, "", " ", "LIVE", "fallback"])("모드 %s 차단", mode => {
    const run = vi.fn();
    expect(() => selectUserRuntime(mode, { mock: run, live: run })).toThrow("configuration");
    expect(run).not.toHaveBeenCalled();
  });
  it("live 구성 실패를 mock으로 넘기지 않는다", () => {
    const mock = vi.fn();
    expect(() => selectUserRuntime("live", { mock })).toThrow();
    expect(mock).not.toHaveBeenCalled();
  });
  it("전환 미확정·판독기·목적지·한도 누락은 구성 거절이다", async () => {
    const send = vi.fn();
    for (const options of [{ confirmed: false }, { success: {} }, { path: "//bad.test" }, { timeoutMs: 0 }, { responseBytes: NaN }]) {
      expect(await sendUserRequest(target(send), { ...branch, ...options }, input)).toMatchObject({ failure: { kind: "configuration" } });
    }
    for (const options of [{ origin: "https://other.test" }, { base: "/api/.." }, { base: "//other.test" }]) {
      expect(await sendUserRequest({ ...target(send), ...options }, branch, input)).toMatchObject({ failure: { kind: "configuration" } });
    }
    expect(send).not.toHaveBeenCalled();
  });
  it.each(["..", ".", "a/b", "a\\b", "%2e", "%252f", "x#k", "?v"])("경계 변경 %s", async value => {
    const send = vi.fn();
    const result = await sendUserRequest(target(send), { ...branch, path: "/:id", segments: { id: () => true } },
      { ...input, path: { id: value } });
    expect(result).toMatchObject({ failure: { kind: "input", commitState: "미확정" } });
    expect(send).not.toHaveBeenCalled();
  });
  it.each([
    { body: { toJSON: () => null } },
    { body: { nested: [{ constructor: 1 }] } },
    { query: { view: String.fromCharCode(0xd800) } },
  ])("직렬화로 외피가 바뀌거나 위험한 키가 있는 값은 송신하지 않는다 %#", async fields => {
    const send = vi.fn(async () => json());
    const result = await sendUserRequest(target(send), { ...branch, query: ["view"] }, { ...input, ...fields });
    expect(result).toMatchObject({ failure: { kind: "input", commitState: "미확정" } });
    expect(send).not.toHaveBeenCalled();
  });
  it("단일 segment와 query를 한 번 인코딩하고 자격을 목적별로만 전달한다", async () => {
    const send = vi.fn(async () => json());
    const route = { ...branch, path: "/:id", segments: { id: (v: string) => v === "한" }, query: ["view"],
      requiredHeaders: ["authorization", "x-workspace-membership", "x-membership-revision", "idempotency-key"] };
    const values = { ...input, query: { view: "a+ b" }, path: { id: "한" },
      headers: { authorization: "Bearer test", "x-workspace-membership": id, "x-membership-revision": "0", "idempotency-key": id } };
    for (const headers of [{}, { ...values.headers, "x-membership-revision": "01" }, { ...values.headers, cookie: "test" },
      { ...values.headers, Authorization: "Bearer other" }, { ...values.headers, "idempotency-key": "wrong" }]) {
      expect(await sendUserRequest(target(send), route, { ...values, headers })).toMatchObject({ failure: { kind: "input" } });
    }
    expect(await sendUserRequest(target(send), route, values)).toEqual({ ok: true, status: 201, value: true, requestId: trace });
    expect(send).toHaveBeenCalledExactlyOnceWith(origin + "/api/%ED%95%9C?view=a%2B+b", expect.objectContaining({
      credentials: "omit", redirect: "error", cache: "no-store", mode: "cors", referrerPolicy: "no-referrer", body: '{"v":false}',
    }));
  });
});

describe("단일 응답 판독과 효과", () => {
  it.each(["", "<html>PRIVATE</html>", '{"ok":', 'null', '{"ok":1}', '{"ok":true,"\\u006fk":true}',
    '{"ok":true,"x":9007199254740993}', '{"ok":true,"constructor":1}', '{"ok":true}'.padEnd(129)])("불완전 성공 %#", async body => {
    const result = await sendUserRequest(target(async () => json(body)), branch, input);
    expect(result).toMatchObject({ failure: { kind: "protocol", commitState: "불명" } });
    expect(JSON.stringify(result)).not.toContain("PRIVATE");
  });
  it("요청 자격이나 명령 키와 겹치는 추적값은 보존하지 않는다", async () => {
    const result = await sendUserRequest(target(async () => json()), { ...branch, requiredHeaders: ["idempotency-key"] },
      { ...input, headers: { "idempotency-key": trace } });
    expect(result).toEqual({ ok: true, status: 201, value: true });
  });
  it("추적값이 읽히지 않아도 유효한 성공을 채택한다", async () => {
    expect(await sendUserRequest(target(async () => Response.json({ ok: true }, { status: 201 })), branch, input))
      .toEqual({ ok: true, status: 201, value: true });
  });
  it("오류 DTO의 쌍과 필드·retryable을 확인하고 원문을 버린다", async () => {
    const failed = await sendUserRequest(target(async () => json('{"statusCode":409,"error":"CONFLICT","message":"PRIVATE","retryable":false}', 409)), branch, input);
    expect(failed).toEqual({ ok: false, failure: { kind: "http", safeCode: "CONFLICT", retryable: false, commitState: "불명", requestId: trace } });
    const invalid = await sendUserRequest(target(async () => json('{"statusCode":400,"error":"INVALID","field":"v"}', 400)), branch, input);
    expect(invalid).toMatchObject({ failure: { field: "v", commitState: "미확정" } });
    for (const body of ['{"statusCode":409,"error":"UNKNOWN"}', '{"statusCode":401,"error":"CONFLICT"}',
      '{"statusCode":409,"error":"CONFLICT","retryable":null}', '{"statusCode":409,"error":"CONFLICT","field":"x"}', "x".repeat(129)]) {
      expect(await sendUserRequest(target(async () => json(body, 409)), branch, input)).toMatchObject({ failure: { kind: "protocol" } });
    }
  });
  it.each([401, 403, 404])("손상된 %i는 표시 차단만 요청한다", async status => {
    const onDenied = vi.fn();
    const result = await sendUserRequest(target(async () => json("PRIVATE", status)), branch, { ...input, onDenied });
    expect(result).toMatchObject({ failure: { kind: "protocol" } });
    expect(onDenied).toHaveBeenCalledExactlyOnceWith(status, undefined);
  });
  it("실제 수신 초과 시 reader를 해제하고 연결 오류를 구별한다", async () => {
    const cancel = vi.fn();
    const stream = new ReadableStream({ start(ctrl) { ctrl.enqueue(new Uint8Array(129)); }, cancel });
    const response = new Response(stream, { headers: { ...media, "content-length": "1" }, status: 201 });
    expect(await sendUserRequest(target(async () => response), branch, input)).toMatchObject({ failure: { kind: "protocol" } });
    expect(cancel).toHaveBeenCalledOnce();
    expect(stream.locked).toBe(false);
    const broken = new ReadableStream({ start(ctrl) { ctrl.error(new Error("PRIVATE")); } });
    expect(await sendUserRequest(target(async () => new Response(broken, { headers: media, status: 201 })), branch, input))
      .toMatchObject({ failure: { kind: "network" } });
  });
  it("ASSET 길이·노출 헤더 불일치와 204 본문 헤더를 버린다", async () => {
    const decode = vi.fn(() => true);
    for (const size of ["1", "2", ""]) {
      const response = new Response(new Uint8Array([1]), { headers: { "content-type": "image/png", "content-length": size, "content-disposition": "inline" } });
      const result = await sendUserRequest(target(async () => response), { ...branch, success: { 200: { format: "binary", decode } } }, input);
      expect(result.ok).toBe(size === "1");
    }
    const wrong = new Response(null, { status: 204, headers: { "content-type": "application/json" } });
    expect(await sendUserRequest(target(async () => wrong), { ...branch, success: { 204: { format: "empty", decode } } }, input))
      .toMatchObject({ failure: { kind: "protocol" } });
    expect(decode).toHaveBeenCalledOnce();
  });
  it.each([0, 1])("브라우저 204 스트림이 %i바이트인 경우", async length => {
    const response = new Response(null, { status: 204 });
    Object.defineProperty(response, "body", { value: new ReadableStream({
      start(ctrl) { if (length) ctrl.enqueue(new Uint8Array(length)); ctrl.close(); },
    }) });
    const decode = vi.fn(() => true);
    const result = await sendUserRequest(target(async () => response), { ...branch,
      success: { 204: { format: "empty", decode } } }, input);
    expect(result.ok).toBe(length === 0);
    expect(decode).toHaveBeenCalledTimes(length === 0 ? 1 : 0);
  });
  it("폼 시작에 필요한 헤더가 없거나 advance에 읽기 자격까지 오면 거절한다", async () => {
    for (const start of [true, false]) {
      const result = await sendUserRequest(target(async () => new Response("{}", { status: 201, headers: {
        ...media, "x-submission-write": "test", ...start ? {} : { "x-submission-read": "test" },
      } })), { ...branch, success: { 201: { format: "json", decode(_, headers) {
        if (headers.has("x-submission-read") !== start) throw new Error();
        return true;
      } } } }, input);
      expect(result).toMatchObject({ failure: { kind: "protocol" } });
    }
  });
});

describe("시한·세대·결과 확인", () => {
  it("전송 전 취소는 송신 0회다", async () => {
    const send = vi.fn();
    const result = await sendUserRequest(target(send), branch, { ...input, signals: [AbortSignal.abort()] });
    expect(result).toMatchObject({ failure: { kind: "aborted", commitState: "미확정" } });
    expect(send).not.toHaveBeenCalled();
  });
  it.each(["aborted", "timeout"])("읽기 중 먼저 발생한 %s 유지", async kind => {
    vi.useFakeTimers();
    const controller = new AbortController();
    const cancel = vi.fn();
    const stream = new ReadableStream({ cancel });
    const pending = sendUserRequest(target(async () => new Response(stream, { status: 201, headers: media })), branch,
      { ...input, signals: [controller.signal] });
    await vi.advanceTimersByTimeAsync(kind === "timeout" ? 1100 : 10);
    controller.abort();
    await vi.advanceTimersByTimeAsync(1500);
    expect(await pending).toMatchObject({ failure: { kind, commitState: "불명" } });
    expect(cancel).toHaveBeenCalledOnce();
    expect(stream.locked).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("동기 decoder 도중 소진돼도 성공으로 채택하지 않는다", async () => {
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const result = await sendUserRequest(target(async () => json()), { ...branch,
      success: { 201: { format: "json", decode() { now = 1001; return true; } } } }, input);
    expect(result).toMatchObject({ failure: { kind: "timeout", commitState: "불명" } });
  });
  it.each([true, false])("동시 401을 한 번만 위임하고 자동 재전송하지 않는다 %s", async rotated => {
    const access = createAccessLifetime();
    const issue = access.capture();
    const rotate = vi.fn(async () => rotated);
    const send = vi.fn(async () => json('{"statusCode":401,"error":"SESSION_EXPIRED"}', 401));
    const attempt = { ...input, current: () => access.accepts(issue), onDenied: (status: number, code?: string) => {
      if (status === 401 && code === "SESSION_EXPIRED") void access.rotate(issue, rotate);
    } };
    await Promise.all([sendUserRequest(target(send), branch, attempt), sendUserRequest(target(send), branch, attempt)]);
    await access.rotate(issue, rotate);
    expect(rotate).toHaveBeenCalledOnce();
    expect(send).toHaveBeenCalledTimes(2);
    expect(access.accepts(issue)).toBe(!rotated);
    access.close();
    expect(access.accepts(issue)).toBe(false);
  });
  it("회전 직후 두 번째 401은 후속 자격 확인 전까지 반복하지 않는다", async () => {
    const access = createAccessLifetime();
    const permission = vi.fn(async () => true);
    const old = access.capture();
    expect(await access.rotate(old)).toBe(false);
    expect(await access.rotate(old, permission)).toBe(true);
    const current = access.capture();
    access.confirm(old);
    expect(await access.rotate(current, permission)).toBe(false);
    expect(permission).toHaveBeenCalledOnce();
    access.confirm(current);
    expect(await access.rotate(current, permission)).toBe(true);
  });
  it("중간 logout과 새 로그인 뒤에는 늦은 회전을 반영하지 않는다", async () => {
    const old = createAccessLifetime();
    const issue = old.capture();
    const result = old.rotate(issue, async () => { old.close(); return true; });
    expect(await result).toBe(false);
    expect(createAccessLifetime().accepts(issue)).toBe(false);
  });
  it("첫 제출의 키를 유지하고 응답 소실 뒤 미관찰과 확정을 따로 처리한다", async () => {
    const lock = createSubmissionLock<{ key: string; value: number }>(draft => ({ ...draft }));
    const draft = { key: id, value: 90 };
    const ticket = lock.claim(draft);
    draft.value = 999;
    if (!ticket) throw new Error();
    const send = vi.fn(async () => { throw new Error("lost"); });
    const original = { ...input, headers: { "idempotency-key": ticket.value.key }, body: { v: ticket.value.value } };
    const intent = { ...branch, requiredHeaders: ["idempotency-key"] };
    const write = await sendUserRequest(target(send), intent, original);
    expect(send).toHaveBeenCalledWith(origin + "/api/write", expect.objectContaining({ body: '{"v":90}' }));
    expect(write).toMatchObject({ failure: { commitState: "불명" } });
    expect(lock.claim({ key: id, value: 999 })).toBeUndefined();
    expect(lock.pending()).toEqual({ key: id, value: 90 });
    const read = vi.fn(async () => json('{"statusCode":409,"error":"OPERATION_PENDING"}', 409));
    const result = { ...intent, request: "empty" as const, effect: "read" as const, errors: [{ status: 409, code: "OPERATION_PENDING" }],
      success: { 204: { format: "empty" as const, decode: () => true } } };
    const check = { ...original, body: undefined };
    expect(await sendUserRequest(target(read), result, check)).toMatchObject({ failure: { commitState: "미확정" } });
    expect(lock.pending()?.key).toBe(id);
    read.mockResolvedValueOnce(new Response(null, { status: 204 }));
    const checked = await sendUserRequest(target(read), result, check);
    if (checked.ok) lock.release(ticket);
    expect(lock.pending()).toBeUndefined();
    expect(send).toHaveBeenCalledOnce();
    expect(read).toHaveBeenCalledTimes(2);
  });
});

describe("업무 adapter가 제한한 전송 표본", () => {
  const read: HttpBranch<boolean> = { ...branch, method: "GET", request: "empty", effect: "read",
    success: { 200: { format: "json", decode(value) {
      // 합성 표본의 허용된 세 모양만 받는다. 단순 truthy 검사는 잘못된 판독을 숨긴다.
      if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
      const count = Object.keys(value).length;
      if (count === 0 || (count === 1 && (("state" in value && value.state === "unobserved") ||
          ("rows" in value && Array.isArray(value.rows) && !value.rows.length)))) return true;
      throw new Error();
    } } } };
  const scope = { current: () => true, signals: [] };
  it.each(["CSV_EXPORT", "CSV_IMPORT", "기존"])("장부 원 결과 %s는 해당 분기의 operation만 보낸다", async operation => {
    const csv = operation !== "기존";
    const route = { ...read, query: csv ? ["view", "operation"] : ["view"], requiredHeaders: ["x-ledger-result"],
      accepts: (attempt: Attempt) => attempt.query?.view === "result" &&
        attempt.query?.operation === (csv ? operation : undefined) };
    const send = vi.fn(async () => json('{"state":"unobserved"}', 200));
    const values = { ...scope, headers: { "x-ledger-result": id } };
    const query = { view: "result", ...csv ? { operation } : {} };
    const wrong = { view: "result", ...csv ? {} : { operation: "CSV_IMPORT" } };
    expect(await sendUserRequest(target(send), route, { ...values, query: wrong })).toMatchObject({ failure: { kind: "input" } });
    expect(await sendUserRequest(target(send), route, { ...values, query })).toMatchObject({ ok: true });
    expect(send).toHaveBeenCalledOnce();
  });

  it("설정 view와 전용 헤더 한쪽만 온 요청은 구형으로 강등하지 않는다", async () => {
    const send = vi.fn(async () => json("{}", 200));
    const modern = { ...read, query: ["view"], requiredHeaders: ["x-profile-view"],
      accepts: (attempt: Attempt) => attempt.query?.view === "personal" && attempt.headers?.["x-profile-view"] === "personal" };
    const legacy = { ...read, path: "/profile" };
    const query = { view: "personal" };
    const headers = { "x-profile-view": "personal" };
    for (const route of [legacy, modern]) {
      for (const half of [{ query }, { headers }, { headers: { "x-personal-result": id } }]) {
        expect(await sendUserRequest(target(send), route, { ...scope, ...half })).toMatchObject({ failure: { kind: "input" } });
      }
    }
    expect(await sendUserRequest(target(send), modern, { ...scope, headers, query })).toMatchObject({ ok: true });
    expect(await sendUserRequest(target(send), legacy, scope)).toMatchObject({ ok: true });
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("NAV 검색 원문을 URL에 붙이지 않고 최근 목록과 연속 표지를 분리한다", async () => {
    const calls: string[] = [];
    const send = target(async url => { calls.push(url); return json("{}", 200); });
    const route = { ...read, requiredHeaders: ["x-nav-search"], query: ["page"] };
    const search = { "x-nav-search": "synthetic-search" };
    const next = { ...search, "x-nav-set": "synthetic-set" };
    for (const headers of [next, { "x-nav-recent": "synthetic" }]) {
      expect(await sendUserRequest(send, route, { ...scope, headers })).toMatchObject({ failure: { kind: "input" } });
    }
    await sendUserRequest(send, route, { ...scope, headers: search });
    await sendUserRequest(send, { ...route, requiredHeaders: ["x-nav-search", "x-nav-set"] },
      { ...scope, headers: next, query: { page: "2" } });
    expect(calls).toEqual([origin + "/api/write", origin + "/api/write?page=2"]);
  });

  it("서비스 종료 204 뒤 조회만 재시도하고 이전 변경은 다시 실행하지 않는다", async () => {
    const send = vi.fn().mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(json('{"statusCode":503,"error":"READ_FAILED","retryable":true}', 503))
      .mockResolvedValueOnce(json('{"rows":[]}', 200));
    const write = { ...branch, method: "DELETE" as const, request: "empty" as const,
      success: { 204: { format: "empty" as const, decode: () => true } } };
    const list = { ...read, errors: [{ status: 503, code: "READ_FAILED", retryable: true }] };
    const saved = await sendUserRequest(target(send), write, scope);
    const current = await sendUserRequest(target(send), list, scope);
    expect(saved).toMatchObject({ ok: true, status: 204 });
    expect(current).toMatchObject({ failure: { commitState: "미확정", retryable: true } });
    expect(await sendUserRequest(target(send), list, scope)).toMatchObject({ ok: true });
    expect(send.mock.calls.map(call => call[1].method)).toEqual(["DELETE", "GET", "GET"]);
  });

  it("이미 송신한 뒤 취소하면 원 효과는 불명이고 재시도는 없다", async () => {
    const controller = new AbortController();
    const send = vi.fn(async () => json());
    const result = await sendUserRequest(target(send), branch,
      { ...input, signals: [controller.signal], onSent: () => controller.abort() });
    expect(result).toMatchObject({ failure: { kind: "aborted", commitState: "불명" } });
    expect(send).toHaveBeenCalledOnce();
  });
  it("회전 완료 뒤 도착한 이전 자격의 401은 현재 표시와 자격을 닫지 않는다", async () => {
    const access = createAccessLifetime();
    const old = access.capture();
    const denied = vi.fn();
    const late = await sendUserRequest(target(async () => {
      await access.rotate(old, async () => true);
      return json('{"statusCode":401,"error":"SESSION_EXPIRED"}', 401);
    }), branch, { ...input, current: () => access.accepts(old), onDenied: denied });
    expect(late).toMatchObject({ failure: { kind: "aborted", commitState: "불명" } });
    expect(denied).not.toHaveBeenCalled();
    expect(access.accepts(access.capture())).toBe(true);
  });
});

it("실제 client에서 변경 송신과 확인 사이에 만든 조회도 확정 후에는 채택하지 않는다", async () => {
  const source = createSourceLifetime();
  const releases = new Map<string, (response: Response) => void>();
  const calls: string[] = [];
  const accepted: string[] = [];
  // 기능 : 취소를 무시하고 응답이 늦게 도착하는 하위 전송을 재현한다.
  function delayed(name: string) {
    return target(() => new Promise<Response>(resolve => {
      calls.push(name);
      releases.set(name, resolve);
    }));
  }
  // 기능 : 호출 시점의 표지를 사용해 이전 조회가 역순으로 완료되는 경우를 검사한다.
  async function read(name: string) {
    const { signal } = source.capture();
    const result = await sendUserRequest(delayed(name), {
      ...branch, method: "GET", request: "empty", effect: "read",
      success: { 200: { format: "json", decode: value => value === name } },
    }, { signals: [signal], current: () => !signal.aborted });
    if (result.ok && result.value) accepted.push(name);
    return result;
  }
  const a = read("A");
  const write = sendUserRequest(delayed("write"), branch, { ...input, onSent: source.invalidate });
  const b = read("B");
  releases.get("write")?.(json());
  if ((await write).ok) source.invalidate();
  const c = read("C");
  for (const name of ["C", "B", "A"]) releases.get(name)?.(json(JSON.stringify(name), 200));
  const results = await Promise.all([c, b, a]);
  expect(calls).toEqual(["A", "write", "B", "C"]);
  expect(results.map(value => value.ok)).toEqual([true, false, false]);
  expect(accepted).toEqual(["C"]);
});

describe("전송 경계의 소유자 오류", () => {
  it.each([new Map(), new Date(0), new Set(), new Blob(["sample"]), { toJSON: () => "other" }])(
    "중첩된 원 입력의 암묵 변환은 송신 전 거절한다 %#", async value => {
      const send = vi.fn(async () => json());
      const result = await sendUserRequest(target(send), branch, { ...input, body: { v: value } });
      expect(result).toMatchObject({ failure: { kind: "input", commitState: "미확정" } });
      expect(send).not.toHaveBeenCalled();
    });

  it("취소를 무시하는 응답도 시한에 종료하고 늦은 스트림을 닫는다", async () => {
    vi.useFakeTimers();
    let release: (response: Response) => void = () => undefined;
    const response = new Promise<Response>(resolve => { release = resolve; });
    const settled = vi.fn();
    const pending = sendUserRequest(target(() => response), branch, input).then(settled);
    await vi.advanceTimersByTimeAsync(1001);
    const early = settled.mock.calls.length;
    const cancel = vi.fn();
    release(new Response(new ReadableStream({ cancel }), { status: 201, headers: media }));
    await pending;
    expect(early).toBe(1);
    expect(settled).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      failure: expect.objectContaining({ kind: "timeout", commitState: "불명" }),
    }));
    expect(cancel).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("손상된 확인 callback이 거절 응답을 예외 원문으로 바꾸지 않는다", async () => {
    let valid = true;
    const result = sendUserRequest(target(async () => {
      valid = false;
      return json("{}", 403);
    }), branch, { ...input, current() {
      if (!valid) throw new Error("PRIVATE");
      return true;
    } });
    await expect(result).resolves.toMatchObject({ failure: { kind: "aborted", commitState: "불명" } });
  });
  it("동일 오류 쌍의 상충하는 효과 보장은 설정 단계에서 닫는다", async () => {
    const send = vi.fn(async () => json());
    const result = await sendUserRequest(target(send), { ...branch,
      errors: [...branch.errors, { status: 409, code: "CONFLICT", noEffect: true }] }, input);
    expect(result).toMatchObject({ failure: { kind: "configuration" } });
    expect(send).not.toHaveBeenCalled();
  });
});

it("소유자의 비동기 판독 결과를 확인된 DTO로 취급하지 않는다", async () => {
  const response = { 201: { format: "json" as const, decode: async () => true } };
  const result = await sendUserRequest(target(async () => json()), { ...branch, success: response }, input);
  expect(result).toMatchObject({ failure: { kind: "protocol", commitState: "불명" } });
});

it("송신 뒤 호출자가 바꾼 입력으로 추적값 판정과 해제할 구독을 바꾸지 않는다", async () => {
  const controller = new AbortController();
  const remove = vi.spyOn(controller.signal, "removeEventListener");
  const signals = [controller.signal];
  const headers = { "idempotency-key": trace };
  const pending = sendUserRequest(target(async () => json()), { ...branch, requiredHeaders: ["idempotency-key"] },
    { ...input, signals, headers });
  signals.length = 0;
  headers["idempotency-key"] = id;
  expect(await pending).toEqual({ ok: true, status: 201, value: true });
  expect(remove).toHaveBeenCalledWith("abort", expect.any(Function));
});

it("내부 문자열의 따옴표와 괄호를 건너뛰고 객체별 같은 키를 받아들인다", async () => {
  const rows = [{ v: '":1e2}' }, { v: "가".repeat(10000) }, { v: false }];
  const response = { 201: { format: "json" as const, decode: (value: unknown) => value } };
  const result = await sendUserRequest(target(async () => json(JSON.stringify({ rows }))),
    { ...branch, responseBytes: 32768, success: response }, input);
  expect(result).toMatchObject({ ok: true, value: { rows } });
});

it("서비스 종료 응답 소실 후 같은 키로 미관찰과 확정만 읽고 다른 대상은 거절한다", async () => {
  const service = "30000000-0000-4000-8000-000000000003";
  const written = { view: "result", state: "applied", operation: "delete", canResume: false, result: { id: service } };
  const unseen = { view: "result", state: "unobserved", operation: null, canResume: false, result: null };
  const send = vi.fn().mockRejectedValueOnce(new Error("lost"))
    .mockResolvedValueOnce(json(JSON.stringify(unseen), 200))
    .mockResolvedValueOnce(json(JSON.stringify({ ...written, result: { id } }), 200))
    .mockResolvedValueOnce(json(JSON.stringify(written), 200));
  const remove = { ...branch, path: "/services/" + service, method: "DELETE" as const, request: "empty" as const,
    requiredHeaders: ["idempotency-key"], success: { 204: { format: "empty" as const, decode: () => true } } };
  const scope = { signals: [], current: () => true };
  const failure = await sendUserRequest(target(send), remove, { ...scope, headers: { "idempotency-key": id } });
  expect(failure).toMatchObject({ failure: { commitState: "불명" } });
  const result: HttpBranch<string> = {
    ...branch, method: "GET", path: "/services", request: "empty", query: ["view"], effect: "read",
    requiredHeaders: ["x-service-result"], responseBytes: 512, success: { 200: { format: "json",
      // 기능 : 조회가 성공해도 대상과 단계까지 일치할 때만 원 변경을 확정한다.
      decode(value) {
        if (!value || typeof value !== "object" || !("state" in value) || !("result" in value) ||
            !("operation" in value) || !("canResume" in value) || value.canResume !== false ||
            !("view" in value) || value.view !== "result" || Object.keys(value).length !== 5) throw new Error();
        if (value.state === "unobserved" && value.result === null && value.operation === null) return "불명";
        if (value.state === "applied" && value.operation === "delete" && value.result && typeof value.result === "object" &&
            "id" in value.result && value.result.id === service && Object.keys(value.result).length === 1) return "확정";
        throw new Error();
      },
    } },
  };
  const check = { ...scope, headers: { "x-service-result": id }, query: { view: "result" } };
  expect(await sendUserRequest(target(send), result, check)).toMatchObject({ ok: true, value: "불명" });
  expect(await sendUserRequest(target(send), result, check)).toMatchObject({ failure: { kind: "protocol" } });
  expect(await sendUserRequest(target(send), result, check)).toMatchObject({ ok: true, value: "확정" });
  expect(send.mock.calls.map(([, init]) => [init.method, init.headers.get("idempotency-key"), init.headers.get("x-service-result")]))
    .toEqual([["DELETE", id, null], ["GET", null, id], ["GET", null, id], ["GET", null, id]]);
});

it("응답 JSON 판독이 시한을 넘으면 늦은 성공과 자동 재시도를 막는다", async () => {
  const send = vi.fn(async () => json());
  const now = vi.spyOn(performance, "now").mockReturnValue(0);
  const parse = JSON.parse;
  vi.spyOn(JSON, "parse").mockImplementation(text => {
    const value = parse(text);
    if (text === '{"ok":true}') now.mockReturnValue(1100);
    return value;
  });
  expect(await sendUserRequest(target(send), branch, input)).toMatchObject({ failure: { kind: "timeout", commitState: "불명" } });
  expect(send).toHaveBeenCalledOnce();
});

it("송신 전 입력 실패와 송신 뒤 불명은 원본 무효화 시점이 다르다", async () => {
  const source = createSourceLifetime();
  const initial = source.capture();
  const send = vi.fn(async () => { throw new Error("network"); });
  const fields = { ...input, onSent: source.invalidate };
  const blocked = await sendUserRequest(target(send), branch, { ...fields, body: { n: -0 } });
  expect(blocked).toMatchObject({ failure: { kind: "input", commitState: "미확정" } });
  expect(initial.signal.aborted).toBe(false);
  expect(send).not.toHaveBeenCalled();
  const lost = await sendUserRequest(target(send), branch, fields);
  expect(lost).toMatchObject({ failure: { kind: "network", commitState: "불명" } });
  expect(initial.signal.aborted).toBe(true);
  expect(source.capture().sequence).toBe(1);
  expect(send).toHaveBeenCalledOnce();
});

it("문자열 false를 미적용 보증이나 분기 승인으로 해석하지 않는다", async () => {
  const send = vi.fn(async () => json('{"statusCode":409,"error":"CONFLICT"}', 409));
  const invalid = JSON.parse('"false"');
  const errors = [{ status: 409, code: "CONFLICT", noEffect: invalid }];
  expect(await sendUserRequest(target(send), { ...branch, errors }, input)).toMatchObject({ failure: { kind: "configuration" } });
  expect(await sendUserRequest(target(send), { ...branch, accepts: () => invalid }, input)).toMatchObject({ failure: { kind: "input" } });
  expect(send).not.toHaveBeenCalled();
});

it("FormData의 경계는 브라우저가 작성하고 JSON 분기와 혼용하지 않는다", async () => {
  const body = new FormData();
  body.append("meta", '{"purpose":"sample"}');
  body.append("file", new Blob(["sample"]), "sample.txt");
  const send = vi.fn(async (_url: string, options: RequestInit) => {
    expect(options.body).toBe(body);
    expect(new Headers(options.headers).has("content-type")).toBe(false);
    return json();
  });
  const upload = { ...branch, request: "multipart" as const };
  expect(await sendUserRequest(target(send), upload, input)).toMatchObject({ failure: { kind: "input" } });
  expect(await sendUserRequest(target(send), branch, { ...input, body })).toMatchObject({ failure: { kind: "input" } });
  expect(await sendUserRequest(target(send), upload, { ...input, body })).toMatchObject({ ok: true });
  expect(send).toHaveBeenCalledOnce();
});
