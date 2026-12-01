import type { ClipboardWriter } from "../model/referral";
export class ReferralCopyError extends Error {
  // 기능 : 브라우저 쓰기 실패와 API 미지원·권한 거부를 구분해 표시 계층에 전달한다.
  constructor(public readonly kind: "denied" | "unsupported" | "failed", message: string) { super(message); this.name = "ReferralCopyError"; }
}
// 기능 : 명시적인 복사 클릭의 문자열만 쓰고 기존 클립보드 읽기나 성공 대체 동작은 수행하지 않는다.
export async function writeReferralLink(url: string, clipboard: ClipboardWriter | undefined = navigator.clipboard) {
  if (!clipboard?.writeText) throw new ReferralCopyError("unsupported", "Automatic copy is unavailable. Select the link and copy it manually.");
  try { await clipboard.writeText(url); }
  catch (cause) {
    if (typeof cause === "object" && cause !== null && "name" in cause && ["NotAllowedError", "SecurityError"].includes(String(cause.name))) throw new ReferralCopyError("denied", "Clipboard access was denied. Retry copying or select the link to copy manually.");
    throw new ReferralCopyError("failed", "The link could not be copied. Retry copying the same link.");
  }
}
