// 역할 : 화면에 전달할 수 있는 실패만 나타낸다. 원문과 예외 객체는 포함하지 않는다.
export type TransportFailure = {
  kind: "configuration" | "input" | "aborted" | "timeout" | "network" | "protocol" | "http";
  safeCode: string;
  field?: string;
  requestId?: string;
  retryable: boolean;
  commitState: "미확정" | "확정" | "불명";
};

// 역할 : 업무 adapter가 지정하는 단일 성공 분기의 판독 규칙이다.
export type Success<T> = {
  format: "json" | "empty" | "binary";
  decode: (body: unknown, headers: Headers) => T;
};

// 역할 : HTTP 번호와 소유자가 허용한 코드의 조합만 표시한다.
export type ErrorRule = {
  status: number;
  code: string;
  fields?: readonly string[];
  retryable?: boolean;
  noEffect?: boolean;
};

// 기능 : 각 객체의 키와 정수 표기를 검증한 뒤 한 번만 DTO로 변환한다.
export function decodeJson(bytes: Uint8Array): unknown {
  const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  // 1. 문자열을 한 방향으로 건너뛰고 객체 키와 숫자만 원문에서 검사한다.
  const keys: Set<string>[] = [];
  for (let i = 0; i < text.length; i++) {
    const char = text.charAt(i);
    if (char === "{") keys.push(new Set());
    if (char === "}") keys.pop();
    if (char === '"') {
      const start = i;
      while (++i < text.length && text[i] !== '"') {
        if (text[i] === "\\") i++;
      }
      let after = i + 1;
      while (/\s/.test(text.charAt(after))) after++;
      if (text[after] !== ":") continue;
      const name: string = JSON.parse(text.slice(start, i + 1));
      const current = keys.at(-1);
      if (!current || current.has(name) || ["prototype", "__proto__", "constructor"].includes(name)) throw new Error();
      current.add(name);
    } else if (/[-0-9]/.test(char)) {
      const start = i;
      while (/[0-9eE+.-]/.test(text.charAt(i + 1))) i++;
      const number = text.slice(start, i + 1);
      if (!/^(0|-?[1-9]\d*)$/.test(number) || !Number.isSafeInteger(Number(number))) throw new Error();
    }
  }
  // 2. 필드 의미·nullable·원 대상 대조는 해당 분기 decoder의 책임이다.
  return JSON.parse(text);
}

// 기능 : 응답을 한 번만 읽고 압축 해제 뒤의 실제 바이트와 종료 신호를 검사한다.
export async function readResponse(response: Response, format: Success<unknown>["format"], limit: number, signal: AbortSignal) {
  const type = response.headers.get("content-type");
  const size = response.headers.get("content-length");
  if (response.status === 204) {
    if (format !== "empty" || type !== null || size !== null) throw new Error();
    // Chromium은 정상 204도 빈 스트림으로 제공한다. 실제 바이트가 있으면 거절한다.
    if (!response.body) return undefined;
    limit = 0;
  } else if (format === "empty") throw new Error();
  if (!response.body ||
      (format === "json" && !/^application\/json(?:\s*;\s*charset\s*=\s*(?:utf-8|"utf-8"))?$/i.test(type ?? "")) ||
      (format === "binary" && (!size || !/^(0|[1-9]\d*)$/.test(size) || Number(size) > limit ||
        !type || !response.headers.has("content-disposition") || response.headers.has("content-encoding")))) throw new Error();
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  // 기능 : 완료되지 않은 스트림은 소비를 포기하며 취소 실패가 원래 판정을 바꾸지 않게 한다.
  function cancel() { void reader.cancel().catch(() => undefined); }
  signal.addEventListener("abort", cancel, { once: true });
  try {
    while (!signal.aborted) {
      const part = await reader.read().catch(() => { throw new InterruptedRead(); });
      if (part.done) break;
      total += part.value.byteLength;
      if (total > limit) {
        cancel();
        throw new Error();
      }
      chunks.push(part.value);
    }
  } finally {
    signal.removeEventListener("abort", cancel);
    reader.releaseLock();
  }
  if (signal.aborted || (format === "binary" && total !== Number(size))) throw new Error();
  if (format === "empty") return undefined;
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return format === "binary" ? bytes : decodeJson(bytes);
}

// 역할 : 완결된 형식 오류와 수신 도중 연결 유실을 구별한다.
export class InterruptedRead extends Error {}

// 기능 : 미등록 오류나 손상된 필드를 화면 문구·재개 근거로 사용하지 않는다.
export function decodeError(status: number, value: unknown, rules: readonly ErrorRule[]) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      !("statusCode" in value) || value.statusCode !== status || !("error" in value) ||
      Object.keys(value).some(key => !["statusCode", "error", "message", "retryable", "field"].includes(key))) throw new Error();
  const rule = rules.find(item => item.status === status && item.code === value.error);
  if (!rule || ("message" in value && typeof value.message !== "string") ||
      ("field" in value && (typeof value.field !== "string" || !rule.fields?.includes(value.field))) ||
      ("retryable" in value && (!rule.retryable || typeof value.retryable !== "boolean"))) throw new Error();
  return {
    safeCode: rule.code, retryable: "retryable" in value && value.retryable === true, noEffect: rule.noEffect,
    ...("field" in value && typeof value.field === "string" ? { field: value.field } : {}),
  };
}
