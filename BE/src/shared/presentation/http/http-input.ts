import type { Request } from "express";
import { HttpFailure, type HttpRoute } from "./http-contract";

const dangerous = new Set(["__proto__", "prototype", "constructor"]);
const media = /^application\/json(?:\s*;\s*charset\s*=\s*(?:utf-8|"utf-8"))?$/i;

// 기능 : 문자열 안의 구두점은 건너뛰고 객체마다 키와 원시 정수 토큰을 변환 전에 확인합니다.
export function parseJsonObject(bytes: Uint8Array): Record<string, unknown> {
  try {
    // 1. 숫자로 받는 공통 입력은 안전 정수입니다. 정밀 소수는 업무의 십진 문자열로 받습니다.
    const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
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
        if (!current || current.has(name) || dangerous.has(name)) throw new HttpFailure();
        current.add(name);
      } else if (/[-0-9]/.test(char)) {
        const start = i;
        while (/[0-9eE+.-]/.test(text.charAt(i + 1))) i++;
        const number = text.slice(start, i + 1);
        if (!/^(0|-?[1-9]\d*)$/.test(number) || !Number.isSafeInteger(Number(number))) throw new HttpFailure();
      }
    }
    // 2. 전체 JSON 문법과 루트 타입은 표준 파서에서 확인한다.
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new HttpFailure();
    return parsed;
  } catch {
    throw new HttpFailure();
  }
}

// 기능 : 수신 중에도 한도를 강제하고 중단·거절 때 부분 자료와 구독을 해제합니다.
export function readBody(req: Request, route: HttpRoute, signal: AbortSignal): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let length = 0;
    const limit = route.jsonBytes;
    const declared = req.headers["content-length"];

    // 기능 : 사용 완료한 버퍼와 요청 이벤트를 즉시 해제합니다.
    function release() {
      req.off("data", append).off("end", finish).off("error", cancel).off("aborted", cancel);
      signal.removeEventListener("abort", cancel);
      chunks.length = 0;
    }
    // 기능 : 실패한 본문은 재파싱하거나 업무로 넘기지 않습니다.
    function stop(error: unknown) {
      release();
      req.pause();
      reject(error);
    }
    // 기능 : 연결과 요청 예산이 끝나면 입력 대기를 중단합니다.
    function cancel() {
      stop(new HttpFailure());
    }
    // 기능 : 첫 바이트에서 매체를 확인하고 한도를 넘는 조각은 쌓지 않습니다.
    function append(chunk: Buffer) {
      if (limit === undefined) return stop(new HttpFailure());
      if (!length && (!media.test(req.headers["content-type"] ?? "") ||
          !/^identity$/i.test(req.headers["content-encoding"] ?? "identity"))) {
        return stop(new HttpFailure("UNSUPPORTED_MEDIA_TYPE"));
      }
      length += chunk.length;
      if (length > limit) return stop(new HttpFailure(route.sizeError ?? "PAYLOAD_TOO_LARGE"));
      chunks.push(chunk);
    }
    // 기능 : 실제 길이와 선언을 비교한 다음 한 번만 파싱합니다.
    function finish() {
      try {
        if ((declared !== undefined && Number(declared) !== length) ||
            (limit !== undefined && !length)) throw new HttpFailure();
        // 본문이 한 바이트라도 오면 위에서 먼저 거절한다. 빈 GET의 구 매체만 별도 검사한다.
        if (route.legacyAdminMedia && req.headers["content-type"] !== undefined &&
            !media.test(req.headers["content-type"])) throw new HttpFailure("UNSUPPORTED_MEDIA_TYPE");
        resolve(length ? parseJsonObject(chunks.length === 1 && chunks[0] ? chunks[0] : Buffer.concat(chunks, length)) : undefined);
      } catch (error) {
        reject(error);
      } finally {
        release();
      }
    }
    if (signal.aborted || req.destroyed) return cancel();
    signal.addEventListener("abort", cancel, { once: true });
    req.once("error", cancel).once("aborted", cancel).once("end", finish).on("data", append);
  });
}

// 기능 : 경로를 한 번만 해석하고 별칭과 경로 경계 변경을 막습니다.
export function parsePath(url: string): string[] {
  const raw = url.split("?", 1)[0] ?? "";
  if (!raw.startsWith("/") || /[^\x21-\x7e]|#/.test(url)) throw new HttpFailure();
  return raw.slice(1).split("/").map(segment => {
    const value = decode(segment);
    if (!value || value === "." || value === ".." || /[/\\%?#]|\p{Cc}/u.test(value)) throw new HttpFailure();
    return value;
  });
}

// 기능 : 퍼센트 인코딩과 UTF-8이 잘못되면 부분 복구 없이 거절합니다.
function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    throw new HttpFailure();
  }
}

// 기능 : 단일 query의 이름을 해석한 뒤 중복을 검사하고 +를 공백으로 처리합니다.
export function parseQuery(url: string): Map<string, string> {
  const query = new Map<string, string>();
  const start = url.indexOf("?");
  if (start < 0 || start === url.length - 1) return query;
  for (const pair of url.slice(start + 1).replace(/\+/g, " ").split("&")) {
    const split = pair.indexOf("=");
    const key = decode(split < 0 ? pair : pair.slice(0, split));
    if (!key || dangerous.has(key) || query.has(key) || /[[\]]/.test(key)) throw new HttpFailure();
    query.set(key, decode(split < 0 ? "" : pair.slice(split + 1)));
  }
  return query;
}
