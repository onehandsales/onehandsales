import { decodeError, InterruptedRead, readResponse } from "./http-response";
import type { ErrorRule, Success, TransportFailure } from "./http-response";

// 역할 : 조립부가 고정한 대상과 전송 구현이다. 화면에서는 주소나 네트워크 구현을 선택하지 않는다.
export type LiveTarget = {
  origin: string;
  allowedOrigins: readonly string[];
  base: string;
  send: (url: string, options: RequestInit) => Promise<Response>;
};

// 역할 : 소유 adapter가 확정된 한 분기에 대해서만 선언하는 wire 계약이다.
export type HttpBranch<T> = {
  confirmed: boolean;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  segments?: Record<string, (value: string) => boolean>;
  query?: readonly string[];
  // 의미 : 업무별 판별자와 필수·금지 조합은 해당 adapter에서 대조한다.
  accepts?: (input: Attempt) => boolean;
  requiredHeaders: readonly string[];
  optionalHeaders?: readonly string[];
  credentials: "omit" | "include";
  effect: "read" | "change";
  request: "empty" | "json" | "multipart";
  responseBytes: number;
  timeoutMs: number;
  success: Partial<Record<200 | 201 | 202 | 204, Success<T>>>;
  errors: readonly ErrorRule[];
};

// 역할 : 한 시도의 입력과 수명만 받는다. 실제 원본·저장 결과의 소유자는 기능 hook이다.
export type Attempt = {
  path?: Record<string, string>;
  query?: Record<string, string>;
  headers?: Record<string, string>;
  body?: object;
  signals: readonly AbortSignal[];
  current: () => boolean;
  onSent?: () => void;
  onDenied?: (status: number, code?: string) => void;
};

export type TransportResult<T> =
  | { ok: true; status: number; value: T; requestId?: string }
  | { ok: false; failure: TransportFailure };

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const staticPath = /^\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/;

// 기능 : 고정된 origin·base와 성공 판독기가 모두 준비된 분기만 연다.
function configured<T>(target: LiveTarget, branch: HttpBranch<T>) {
  const origin = new URL(target.origin);
  const statuses = Object.entries(branch.success);
  // 1. 같은 오류 쌍에 서로 다른 복구 판정이 등록된 경우 첫 설정을 임의로 채택하지 않는다.
  const errors = new Set<string>();
  for (const rule of branch.errors) {
    const pair = rule.status + "/" + rule.code;
    if (errors.has(pair) || !Number.isInteger(rule.status) || rule.status < 400 || rule.status > 599 ||
        typeof rule.code !== "string" || !/^[a-zA-Z][a-zA-Z_0-9]*$/.test(rule.code) ||
        (rule.noEffect !== undefined && typeof rule.noEffect !== "boolean") ||
        (rule.retryable !== undefined && typeof rule.retryable !== "boolean") ||
        (rule.fields !== undefined && (!Array.isArray(rule.fields) ||
          rule.fields.some(field => typeof field !== "string" || !field)))) return false;
    errors.add(pair);
  }
  // 2. 경로·시간·크기·성공 응답 형식의 필수 설정을 전송 전에 확인한다.
  return branch.confirmed === true && typeof target.send === "function" &&
    (origin.protocol === "https:" || (origin.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(origin.hostname))) &&
    origin.origin === target.origin && target.allowedOrigins.includes(origin.origin) &&
    ["GET", "POST", "PUT", "PATCH", "DELETE"].includes(branch.method) &&
    ["empty", "json", "multipart"].includes(branch.request) &&
    ["omit", "include"].includes(branch.credentials) && ["read", "change"].includes(branch.effect) &&
    (branch.method !== "GET" || (branch.effect === "read" && !branch.requiredHeaders.includes("idempotency-key") &&
      !branch.optionalHeaders?.includes("idempotency-key"))) &&
    staticPath.test(target.base) && staticPath.test(branch.path.replace(/\/:[a-zA-Z][a-zA-Z0-9_]*/g, "/id")) &&
    Number.isSafeInteger(branch.responseBytes) && branch.responseBytes > 0 &&
    Number.isInteger(branch.timeoutMs) && branch.timeoutMs > 0 && branch.timeoutMs <= 2147483647 &&
    statuses.length > 0 && statuses.every(([status, rule]) =>
      ["200", "201", "202", "204"].includes(status) && typeof rule?.decode === "function" &&
      (status === "204" ? rule.format === "empty" : rule.format === "json" || rule.format === "binary"));
}

// 기능 : 단일 segment와 허용 query만 조립하고 완성한 대상의 정규 경로를 재검사한다.
function buildUrl<T>(target: LiveTarget, branch: HttpBranch<T>, input: Attempt) {
  const parts = branch.path.split("/");
  const names = new Set<string>();
  // 기능 : 동적 값 하나가 다른 경로나 origin으로 해석되지 않게 한다.
  const path = parts.map(function encodeSegment(part) {
    if (!part.startsWith(":")) return part;
    const name = part.slice(1);
    const value = input.path?.[name];
    if (!value || typeof value !== "string" || value === "." || value === ".." ||
        /[/\\%?#]|\p{Cc}/u.test(value) || branch.segments?.[name]?.(value) !== true) throw new Error();
    names.add(name);
    return encodeURIComponent(value);
  }).join("/");
  if (Object.keys(input.path ?? {}).some(key => !names.has(key))) throw new Error();
  const url = new URL(target.base + path, target.origin);
  if (url.origin !== target.origin || url.pathname !== target.base + path) throw new Error();
  for (const [name, value] of Object.entries(input.query ?? {})) {
    if (!branch.query?.includes(name) || typeof value !== "string") throw new Error();
    url.searchParams.set(name, value);
    // URLSearchParams가 단독 서로게이트를 대체 문자로 바꾼 요청은 원 입력과 다르다.
    if (url.searchParams.get(name) !== value) throw new Error();
  }
  return url.href;
}

// 기능 : 브라우저 관리 필드는 덮지 않고 해당 분기의 자격과 제출값을 한 번만 직렬화한다.
function buildRequest<T>(branch: HttpBranch<T>, input: Attempt, signal: AbortSignal): RequestInit {
  const headers = new Headers();
  const allowed = new Set([...branch.requiredHeaders, ...branch.optionalHeaders ?? []]);
  for (const [name, value] of Object.entries(input.headers ?? {})) {
    const key = name.toLowerCase();
    if (!allowed.has(key) || headers.has(key) || !/^(authorization|idempotency-key|x-[a-z0-9-]+)$/.test(key) ||
        typeof value !== "string" || !value || /,|\p{Cc}/u.test(value) || value !== value.trim()) throw new Error();
    headers.set(key, value);
  }
  if (branch.requiredHeaders.some(name => !headers.has(name))) throw new Error();
  const auth = headers.get("authorization");
  const membership = headers.get("x-workspace-membership");
  const revision = headers.get("x-membership-revision");
  const key = headers.get("idempotency-key");
  if ((auth && !/^Bearer [A-Za-z0-9._~+/-]+=*$/.test(auth)) ||
      (membership !== null || revision !== null) && (!uuid.test(membership ?? "") ||
        !/^(0|[1-9]\d{0,9})$/.test(revision ?? "") || Number(revision) > 2147483647) ||
      (key && (!uuid.test(key) || key[14] !== "4" || !/[89ab]/i.test(key.charAt(19))))) throw new Error();
  let body: BodyInit | undefined;
  if (branch.request === "empty") {
    if (input.body !== undefined) throw new Error();
  } else {
    if (!input.body || branch.method === "GET" || branch.method === "DELETE") throw new Error();
    if (branch.request === "multipart") {
      if (!(input.body instanceof FormData)) throw new Error();
      body = input.body;
    } else {
      if (Array.isArray(input.body) || input.body instanceof FormData) throw new Error();
      // 기능 : JSON.stringify가 정밀도 손실이나 누락을 숨길 수 있는 입력을 거절한다.
      body = JSON.stringify(input.body, function preserveValue(this: object, name, value: unknown) {
        // 원본의 accessor·toJSON과 Map·File 등은 wire DTO로 명시적으로 변환한 뒤에만 받는다.
        const property = Object.getOwnPropertyDescriptor(this, name);
        if (!property || !("value" in property) || !Object.is(property.value, value)) throw new Error();
        if (value && typeof value === "object" && !Array.isArray(value)) {
          const prototype = Object.getPrototypeOf(value);
          if (prototype !== null && prototype !== Object.prototype) throw new Error();
        }
        if (name === "__proto__" || name === "constructor" || name === "prototype") throw new Error();
        if (typeof value === "number" && (!Number.isSafeInteger(value) || Object.is(value, -0)) ||
            value === undefined || typeof value === "function" || typeof value === "symbol") throw new Error();
        return value;
      });
      // toJSON 적용 이후에도 서버가 받는 루트는 단일 객체여야 한다.
      if (!body.startsWith("{")) throw new Error();
      headers.set("Content-Type", "application/json");
    }
  }
  return { method: branch.method, headers, body, signal, credentials: branch.credentials,
    mode: "cors", cache: "no-store", redirect: "error", referrerPolicy: "no-referrer" };
}

// 기능 : 취소 뒤에 늦게 받은 미소비 본문을 버린다. 정리 실패는 원 효과를 바꾸지 않는다.
function discard(response: Response) {
  if (response.body && !response.bodyUsed) void response.body.cancel().catch(() => undefined);
}

// 기능 : 주입한 전송이 중단 신호를 무시해도 시한에 호출자를 해제하고 뒤늦은 본문을 닫는다.
function waitForHeaders(pending: Promise<Response>, signal: AbortSignal): Promise<Response> {
  return new Promise((resolve, reject) => {
    // 기능 : 전송 시도에 기록한 최초 종료 사유만 사용한다.
    function stopWaiting() { reject(new Error()); }
    if (signal.aborted) stopWaiting();
    else signal.addEventListener("abort", stopWaiting, { once: true });
    // 기능 : 수신 전에 종료된 요청에서 늦은 응답으로 화면을 다시 열지 않는다.
    function received(response: Response) {
      signal.removeEventListener("abort", stopWaiting);
      if (signal.aborted) discard(response);
      else resolve(response);
    }
    // 기능 : 네트워크 오류 원문은 외부 판정에 전달하지 않는다.
    function failed() {
      signal.removeEventListener("abort", stopWaiting);
      reject(new Error());
    }
    pending.then(received, failed);
  });
}

// 기능 : 전송 한 번과 응답 한 번을 소유한다. 실패를 자동 갱신·명령 재실행으로 바꾸지 않는다.
export async function sendUserRequest<T>(target: LiveTarget, branch: HttpBranch<T>, input: Attempt): Promise<TransportResult<T>> {
  const start = performance.now();
  const controller = new AbortController();
  let stop: "aborted" | "timeout" | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const signals = [...input.signals];
  let sent = false;
  let stage: TransportFailure["kind"] = "configuration";
  let response: Response | undefined;
  let trace: { requestId?: string } = {};
  let denial: number | undefined;
  let deniedCode: string | undefined;

  // 기능 : 소유자의 문맥 확인에 실패한 경우에도 이전 응답과 거절 처리를 적용하지 않는다.
  function current() {
    try { return input.current() === true; } catch { return false; }
  }
  // 기능 : 동기 처리 중 시한 경과까지 포함해 먼저 발생한 종료 이유를 유지한다.
  function check() {
    if (!stop && performance.now() - start >= branch.timeoutMs) stop = "timeout";
    if (!stop && !current()) stop = "aborted";
    if (stop) throw new Error();
  }
  // 기능 : AbortSignal의 원문 이유를 전송 결과나 로그로 전달하지 않는다.
  function abort() {
    stop ??= performance.now() - start >= branch.timeoutMs ? "timeout" : "aborted";
    controller.abort();
  }
  try {
    // 1. 구성 오류와 사용자 입력 거절을 송신 전에 구별한다.
    if (!configured(target, branch)) throw new Error();
    stage = "input";
    for (const signal of signals) {
      if (signal.aborted) abort();
      else signal.addEventListener("abort", abort, { once: true });
    }
    check();
    if (branch.accepts && branch.accepts(input) !== true) throw new Error();
    const url = buildUrl(target, branch, input);
    const request = buildRequest(branch, input, controller.signal);
    const sentHeaders = new Headers(request.headers);
    check();
    stage = "network";
    if (typeof navigator !== "undefined" && navigator.onLine === false) throw new Error();
    // 기능 : 브라우저 타이머 정밀도와 무관하게 만료 콜백을 사용자 취소로 바꾸지 않는다.
    timer = setTimeout(function expire() {
      stop ??= "timeout";
      controller.abort();
    }, Math.max(1, Math.ceil(branch.timeoutMs - (performance.now() - start))));
    check();
    sent = true;
    const pending = target.send(url, request);
    // 요청을 시작한 경우에만 송신 무효화를 알린다. 관찰자 실패로 전송 결과를 잃지 않는다.
    try { void Promise.resolve(input.onSent?.()).catch(() => controller.abort()); } catch { controller.abort(); }
    response = await waitForHeaders(pending, controller.signal);
    // 2. 상태를 먼저 관찰해 판독이 실패하더라도 현재 접근 제한을 잃지 않는다.
    stage = "protocol";
    const { status, headers } = response;
    if ([401, 403, 404].includes(status)) denial = status;
    check();
    const requestId = headers.get("x-request-id");
    if (requestId && uuid.test(requestId)) {
      let sensitive = false;
      sentHeaders.forEach(value => { if (value.toLowerCase().includes(requestId.toLowerCase())) sensitive = true; });
      if (!sensitive) trace = { requestId };
    }
    if (response.redirected || response.type === "opaque") throw new Error();
    const rule = Object.entries(branch.success).find(([code]) => Number(code) === status)?.[1];
    if (!rule && (response.ok || !branch.errors.some(error => error.status === status))) throw new Error();
    const body = await readResponse(response, rule?.format ?? "json", branch.responseBytes, controller.signal);
    check();
    // 3. DTO 판독 뒤에도 시한과 문맥을 대조한다. 202의 최종 효과는 소유자가 구분한다.
    if (rule) {
      const value = rule.decode(body, headers);
      // 비동기 판독을 성공으로 전달하면 나중에 생긴 예외와 시한 초과를 놓친다.
      if (value && typeof value === "object" && "then" in value && typeof value.then === "function") {
        void Promise.resolve(value).catch(() => undefined);
        throw new Error();
      }
      check();
      return { ok: true, status, value, ...trace };
    }
    const { noEffect, ...detail } = decodeError(status, body, branch.errors);
    check();
    deniedCode = detail.safeCode;
    return { ok: false, failure: { kind: "http", ...detail, ...trace,
      commitState: branch.effect === "change" && noEffect !== true ? "불명" : "미확정" } };
  } catch (error) {
    if (stage !== "configuration" && !stop && performance.now() - start >= branch.timeoutMs) stop = "timeout";
    const kind = stop ?? (error instanceof InterruptedRead ? "network" : stage);
    return { ok: false, failure: { kind, safeCode: kind, retryable: false, ...trace,
      commitState: sent && branch.effect === "change" ? "불명" : "미확정" } };
  } finally {
    clearTimeout(timer);
    for (const signal of signals) signal.removeEventListener("abort", abort);
    if (response) discard(response);
    if (denial && current()) {
      try {
        void Promise.resolve(input.onDenied?.(denial, deniedCode)).catch(() => undefined);
      } catch { /* 표시 처리 실패가 원 효과를 바꾸지 않는다. */ }
    }
  }
}
