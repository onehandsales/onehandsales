import { requestAdminIdentity } from "@/lib/admin-api-client";
import type { AdminMe } from "../types/admin-auth";

// 역할 : 격리 앱은 준비 시 승인한 단일 출처와 요청 한도를 명시해야 합니다.
export type AdminTransport = {
  readonly origin: string;
  readonly allowedOrigin: string;
  readonly timeoutMs: number;
  readonly maxBytes: number;
};

// 역할 : 홈 표시와 현재 세션 구분에 필요한 필드만 남깁니다.
export type VerifiedAdmin = Pick<AdminMe, "id" | "email" | "platformRole">;

const messages = {
  configuration: "관리자 인증 설정을 확인해 주세요.",
  input: "토큰을 확인해 주세요.",
  denied: "관리자 권한이 필요해요.",
  restricted: "현재 이용할 수 없어요.",
  invalid: "요청 형식을 확인해 주세요.",
  network: "연결을 확인하고 다시 시도해 주세요.",
  timeout: "확인 시간이 지났습니다. 다시 입력해 주세요.",
  unavailable: "관리자 권한을 확인하지 못했습니다. 다시 입력해 주세요.",
  protocol: "관리자 권한을 확인하지 못했습니다.",
  aborted: "",
};

// 역할 : 원문 응답이나 외부 예외 메시지를 표시하지 않는 고정 실패입니다.
export class AdminFailure extends Error {
  // 기능 : 현재 시도에만 안내할 수 있는 오류를 만든다.
  constructor(readonly reason: keyof typeof messages) { super(messages[reason]); }
}

// 기능 : 명시적으로 허용한 임시 루프백 주소와 승인된 한도만 채택합니다.
function validate(config: AdminTransport, input: string) {
  if (!config || config.timeoutMs !== 7000 || config.maxBytes !== 65536 ||
    typeof config.origin !== "string" || config.origin !== config.allowedOrigin ||
    !/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(config.origin) ||
    Number(config.origin.split(":")[2]) > 65535) throw new AdminFailure("configuration");
  if (typeof input !== "string" || /\p{Cc}/u.test(input) ||
    !/^[A-Za-z0-9._~+/-]+=*$/.test(input.trim())) throw new AdminFailure("input");
  return input.trim();
}

// 기능 : 08의 평평한 객체에서 문자열 내부의 구두점을 건너뛰고 이스케이프가 다른 중복 키도 거절합니다.
function objectFrom(text: string): Record<string, unknown> {
  const value = JSON.parse(text);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new AdminFailure("protocol");
  let keys = 0;
  // 1. 문법은 JSON 파서가 확인했다. 중첩과 중복은 병합 이전 원문에서 확인한다.
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '"') {
      while (text[++i] !== '"') if (text[i] === "\\") i++;
    } else if (text[i] === ":") keys++;
    else if (/[\d-]/.test(text[i]!)) {
      // 오류 statusCode 이외의 숫자는 없다. 반올림으로 같은 값이 되는 소수도 받지 않는다.
      if (!/^\d{3}[\s,}]/.test(text.slice(i, i + 4))) throw new AdminFailure("protocol");
      i += 2;
    }
    else if (text[i] === "[" || (text[i] === "{" && keys)) throw new AdminFailure("protocol");
  }
  // 2. 파싱 뒤 사라진 값과 올바르지 않은 유니코드가 있으면 객체 전체를 버린다.
  if (Object.keys(value).length !== keys ||
      Object.values(value).some(v => typeof v === "string" && /\p{Cs}/u.test(v))) throw new AdminFailure("protocol");
  return value;
}

// 기능 : 성공 아홉 키와 두 키 오류의 status·code를 확인하고 표시할 수 없는 값은 버립니다.
function decode(status: number, raw: string): VerifiedAdmin {
  const data = objectFrom(raw);
  if (status !== 200) {
    if (Object.keys(data).length !== 2 || data.statusCode !== status || typeof data.error !== "string") {
      throw new AdminFailure("protocol");
    }
    switch (status + "/" + data.error) {
      case "401/AUTH_REQUIRED": case "401/SESSION_EXPIRED": throw new AdminFailure("input");
      case "403/ADMIN_FORBIDDEN": throw new AdminFailure("denied");
      case "403/InactiveUser": throw new AdminFailure("restricted");
      case "403/FORBIDDEN": case "404/NOT_FOUND": throw new AdminFailure("configuration");
      case "400/VALIDATION_FAILED": case "415/UNSUPPORTED_MEDIA_TYPE": throw new AdminFailure("invalid");
      case "503/READ_FAILED": case "500/INTERNAL_ERROR": throw new AdminFailure("unavailable");
      default: throw new AdminFailure("protocol");
    }
  }
  const {id,email,platformRole} = data;
  if (Object.keys(data).length !== 9 || typeof id !== "string" ||
      !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id) || platformRole !== "ADMIN" ||
      !(email === null || typeof email === "string") ||
      ![data.externalAuthUserId,data.name].every(v => v === null || typeof v === "string") ||
      ![data.timeZone,data.preferredLocale,data.countryCode,data.defaultCurrencyCode]
        .every(v => typeof v === "string" && v.trim())) throw new AdminFailure("protocol");
  return { id,email,platformRole };
}

// 기능 : 송신과 본문 판독에 같은 시한을 적용하고 취소를 무시한 늦은 결과도 폐기합니다.
export async function verifyAdmin(config: AdminTransport, input: string, owner: AbortSignal): Promise<VerifiedAdmin> {
  const start = performance.now();
  const token = validate(config,input);
  const controller = new AbortController();
  const {signal} = controller;
  const deadline = start + config.timeoutMs;
  // 기능 : 취소와 시한 중 처음 확정한 원인을 유지한다.
  function cancel() {
    controller.abort(new AdminFailure(performance.now() >= deadline ? "timeout":"aborted"));
  }
  // 기능 : 동기 판독이나 스케줄링 대기 중 소진한 시간도 반영한다.
  function check() {
    if (owner.aborted || performance.now() >= deadline) cancel();
    signal.throwIfAborted();
  }
  // 기능 : 입력 검사와 준비 시간을 포함한 최초 시한에 하위 요청을 종료한다.
  function expire() {
    controller.abort(new AdminFailure("timeout"));
  }
  const timer = setTimeout(expire, Math.max(0, Math.ceil(deadline - performance.now())));
  owner.addEventListener("abort",cancel,{once:true});
  let rejectStopped!: (reason: unknown) => void;
  // 기능 : 하위 전송이 취소를 무시해도 첫 중단 사유로 호출자의 대기를 끝낸다.
  function stop() { rejectStopped(signal.reason); }
  const stopped = new Promise<never>((_,reject) => {
    rejectStopped = reject;
    signal.addEventListener("abort",stop,{once:true});
  });

  // 기능 : 선언 길이에 의존하지 않고 실제 읽은 바이트 수를 제한합니다.
  async function read() {
    check();
    const response = await requestAdminIdentity(config.origin,token,signal);
    const reader = response.body?.getReader();
    let done = false;
    // 기능 : 조각마다 중단 Promise에 대기를 쌓지 않고 한 번만 현재 판독을 취소한다.
    function cancelBody() {
      if (!reader || done) return;
      done = true;
      void reader.cancel().catch(() => undefined);
    }
    signal.addEventListener("abort", cancelBody, { once: true });
    try {
      // 1. 늦게 도착한 응답까지 폐기하고 선언 길이와 실제 판독량을 각각 대조한다.
      check();
      if (!reader || response.redirected ||
          !/^application\/json(?:\s*;\s*charset\s*=\s*(?:utf-8|"utf-8"))?$/i.test(response.headers.get("content-type") ?? "")) {
        throw new AdminFailure("protocol");
      }
      const bytes = new Uint8Array(config.maxBytes);
      const size = response.headers.get("content-length");
      if (size !== null && (!/^\d+$/.test(size) || Number(size)>bytes.length)) throw new AdminFailure("protocol");
      let offset = 0;
      while (true) {
        const chunk = await reader.read();
        check();
        if (chunk.done) { done = true; break; }
        if (offset + chunk.value.byteLength > bytes.length) throw new AdminFailure("protocol");
        bytes.set(chunk.value,offset);
        offset += chunk.value.byteLength;
      }
      if (!offset || (size !== null && Number(size)!==offset)) throw new AdminFailure("protocol");
      // 2. UTF-8과 응답 계약이 모두 유효할 때만 표시용 필드를 내보낸다.
      try {
        const text = new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes.subarray(0,offset));
        return decode(response.status,text);
      } catch (error) {
        if (error instanceof AdminFailure) throw error;
        throw new AdminFailure("protocol");
      }
    } finally {
      signal.removeEventListener("abort", cancelBody);
      cancelBody();
      reader?.releaseLock();
    }
  }
  try {
    // 1. 하위 전송이 멈추지 않아도 화면 대기는 끝낸다.
    const result = await Promise.race([read(),stopped]);
    check();
    return result;
  } catch (error) {
    check();
    throw error instanceof AdminFailure ? error : new AdminFailure("network");
  } finally {
    // 2. 중단·성공·실패 모두 현재 호출의 자원만 정리한다.
    clearTimeout(timer);
    signal.removeEventListener("abort",stop);
    owner.removeEventListener("abort",cancel);
  }
}
