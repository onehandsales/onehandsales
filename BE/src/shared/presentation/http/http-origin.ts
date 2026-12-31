import type { Request, Response } from "express";
import { parsePath } from "./http-input";
import { HttpFailure, type HttpRoute } from "./http-contract";

// 역할 : 환경 조립부가 검증한 대상과 화면별 출처 목록입니다.
export type HttpOrigins = { user: readonly string[]; admin: readonly string[]; target: string };
const token = /^[!#$%&'*+.^_`|~0-9a-z-]+$/i;

// 기능 : Node가 병합하거나 버린 값도 확인하도록 원래 수신 횟수를 보존합니다.
export function collectFields(raw: string[]): Map<string, string[]> {
  const fields = new Map<string, string[]>();
  for (let i = 0; i < raw.length; i += 2) {
    const name = raw[i]?.toLowerCase();
    if (!name) continue;
    const values = fields.get(name) ?? [];
    values.push(raw[i + 1] ?? "");
    fields.set(name, values);
  }
  return fields;
}

// 기능 : 단일값 헤더에 반복·쉼표 병합이 있으면 값을 선택하지 않습니다.
function single(fields: Map<string, string[]>, name: string): string | undefined {
  const values = fields.get(name);
  return values?.length === 1 && !values[0]?.includes(",") ? values[0] : undefined;
}

// 기능 : 관심 쿠키만 이름별로 복원하고 중복된 자격은 폐기합니다.
function selectCookies(fields: Map<string, string[]>, names: readonly string[]) {
  const cookies = new Map<string, string>();
  let repeated = false;
  for (const line of fields.get("cookie") ?? []) {
    for (const pair of line.split(";")) {
      const [name, ...value] = pair.trim().split("=");
      if (!name || !names.includes(name)) continue;
      if (cookies.has(name)) repeated = true;
      cookies.set(name, value.join("="));
    }
  }
  return { cookies, repeated };
}

// 기능 : 허용된 브라우저 출처와 사전 요청을 판정하고 본 요청에는 분기 후보만 넘깁니다.
export function checkOrigin(req: Request, res: Response, fields: Map<string, string[]>,
  route: HttpRoute, origins: HttpOrigins) {
  // 1. 브라우저가 관리하는 나머지 필드는 업무 입력으로 전달하지 않는다.
  const options = req.method === "OPTIONS";
  const origin = single(fields, "origin");
  const allowed = origin !== undefined && origins[route.audience].includes(origin);
  const possible = new Set(["x-request-id", ...route.headers]);
  // 매체 판단은 실제 첫 바이트까지 미룬다. 빈 필수 본문이 매체 누락보다 우선한다.
  if (route.jsonBytes !== undefined || route.legacyAdminMedia) possible.add("content-type");
  if (route.bearer) possible.add("authorization");
  res.vary("Origin");
  if (options) {
    const names = fields.get("access-control-request-headers")?.flatMap(line =>
      line.split(",").map(item => item.trim().toLowerCase())) ?? [];
    if (!origin || names.some(name => !token.test(name)) ||
        fields.has("authorization") || fields.has("cookie") || fields.has("transfer-encoding") ||
        (fields.has("content-length") && single(fields, "content-length") !== "0")) throw new HttpFailure();
    if (!allowed || names.some(name => !possible.has(name))) throw new HttpFailure("FORBIDDEN");
    // 허용 헤더를 쓰기 전에 동적 경로의 구문 검사까지 끝낸다.
    parsePath(req.originalUrl);
    res.setHeader("Access-Control-Allow-Methods", route.method);
    if (names.length) res.setHeader("Access-Control-Allow-Headers", [...new Set(names)].join(", "));
  }
  // 2. 허용한 본 요청의 조기 거절에도 응답 헤더를 먼저 준비한다.
  if (allowed) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    if (route.credentials === "include") res.setHeader("Access-Control-Allow-Credentials", "true");
    if (!options) res.setHeader("Access-Control-Expose-Headers", ["X-Request-Id", ...route.expose ?? []].join(", "));
  }
  if (options) return;
  const headers = new Map<string, string>();
  for (const name of possible) {
    const value = single(fields, name);
    if (value !== undefined) headers.set(name, value);
  }
  const { cookies, repeated } = selectCookies(fields, route.cookies ?? []);
  if (route.beforeOrigin && (repeated || !route.beforeOrigin(headers, cookies))) throw new HttpFailure("AUTH_REQUIRED");
  // 전달 헤더를 신뢰하도록 설정된 Express에서도 원래 연결의 출처만 허용한다.
  const protocol = "encrypted" in req.socket && req.socket.encrypted === true ? "https" : "http";
  const same = route.method === "GET" && !fields.has("origin") &&
    single(fields, "sec-fetch-site") === "same-origin" && origins[route.audience].includes(origins.target) &&
    protocol + "://" + single(fields, "host") === origins.target;
  if (!allowed && !same) throw new HttpFailure(route.originError ?? "FORBIDDEN");
  // 3. 사전 허용은 실제 요청의 단일값·자격 검사를 대신하지 않는다.
  if (repeated) throw new HttpFailure();
  // 4. 구 관리자 요청의 혼합 오류는 헤더 도착 순서에 의존하지 않는다.
  if (route.legacyAdminMedia && fields.has("authorization") && !headers.has("authorization")) {
    throw new HttpFailure("AUTH_REQUIRED");
  }
  for (const name of fields.keys()) {
    if (name.startsWith("x-") || name === "authorization" || name === "idempotency-key" || name === "content-type") {
      if (!possible.has(name)) throw new HttpFailure();
      if (!headers.has(name)) throw new HttpFailure(name === "authorization" && route.bearer === "required"
        ? "AUTH_REQUIRED" : "VALIDATION_FAILED");
    }
    if (name === "content-encoding" && (!route.jsonBytes || !single(fields, name))) throw new HttpFailure();
  }
  return { headers, cookies };
}

// 기능 : 사전 요청에는 이름이 정확한 한 개의 method만 허용합니다.
export function resolveMethod(method: string, fields: Map<string, string[]>): string {
  if (method !== "OPTIONS") return method;
  const requested = single(fields, "access-control-request-method");
  if (!requested || !token.test(requested) || !single(fields, "origin")) throw new HttpFailure();
  return requested;
}
