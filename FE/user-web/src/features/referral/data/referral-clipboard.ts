import type { ClipboardWriter } from "../model/referral";
export class ReferralCopyError extends Error {
  // 기능 : 브라우저 쓰기 실패와 API 미지원·권한 거부를 구분해 표시 계층에 전달한다.
  constructor(public readonly kind: "denied" | "unsupported" | "failed", message: string) { super(message); this.name = "ReferralCopyError"; }
}
// 기능 : 명시적 클릭의 문자열만 쓰고 API 접근/쓰기 오류를 정규화하며 클립보드 내용은 읽지 않는다.
export async function writeReferralLink(url: string, clipboard?: ClipboardWriter) {
  try {
    // 이유 : 브라우저가 객체 접근 자체를 거부해도 쓰기 거부와 같은 오류 경계에서 처리한다.
    const writer = clipboard ?? navigator.clipboard;
    if (typeof writer?.writeText !== "function") throw new ReferralCopyError("unsupported", "Automatic copy is unavailable. Select the link and copy it manually.");
    await writer.writeText(url);
  }
  catch (cause) {
    if (cause instanceof ReferralCopyError) throw cause;
    if (typeof cause === "object" && cause !== null && "name" in cause && ["NotAllowedError", "SecurityError"].includes(String(cause.name))) throw new ReferralCopyError("denied", "Clipboard access was denied. Retry copying or select the link to copy manually.");
    throw new ReferralCopyError("failed", "The link could not be copied. Retry copying the same link.");
  }
}
