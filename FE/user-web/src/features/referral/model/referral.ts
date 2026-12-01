import type { PreviewScope } from "@/features/preview";
export type ReferralRecord = { id: string; actorId: string; workspaceId: string; code: string; invitesSent: number; successfulReferrals: number; freeMonths: number };
export type ReferralSource = { read: (scope: PreviewScope, signal: AbortSignal) => Promise<ReferralRecord | null> };
export type ClipboardWriter = { writeText: (text: string) => Promise<void> };
export type CopyStatus = "idle" | "pending" | "success" | "denied" | "unsupported" | "failed";
// 기능 : 추천 표본 코드를 인증/팀 초대와 다른 로컬 안내 주소로만 연결한다.
export function referralUrl(code: string, origin: string) { return new URL(`/referral/${encodeURIComponent(code)}`, origin).href; }
