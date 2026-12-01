import { invitationAccess, PreviewError, type PreviewRuntime, type PreviewScope } from "@/features/preview";
import { abortableDelay } from "@/lib/abortable-delay";
import type { ReferralRecord, ReferralSource } from "../model/referral";
// 기능 : 본인/작업공간의 안정된 읽기 전용 추천 표본을 반환하며 다른 저장소를 변경하지 않는다.
export function createReferralSource(runtime: PreviewRuntime): ReferralSource {
  const failed = new Set<number>();
  // 기능 : 현재 세션·작업공간·차수와 초대 제한을 조회 전후에 재검증한다.
  function guard(scope: PreviewScope) {
    const current = runtime.getSnapshot();
    if (!current.session || current.session.id !== scope.actorId || current.workspaceId !== scope.workspaceId || current.revision !== scope.revision) throw new DOMException("Referral context changed", "AbortError");
    if (current.scenario === "denied" || invitationAccess(current) || !current.session.workspaces.some(workspace => workspace.id === scope.workspaceId)) throw new PreviewError("denied", "Referral information is unavailable for this workspace access.");
    return current;
  }
  // 기능 : 재조회에도 같은 ID/URL/0현황을 읽고 실패·없는 표본을 정상0과 분리한다.
  async function read(scope: PreviewScope, signal: AbortSignal): Promise<ReferralRecord | null> {
    const current = guard(scope); signal.throwIfAborted();
    await abortableDelay(current.scenario === "slow" ? 1500 : 100, signal); signal.throwIfAborted(); guard(scope);
    if (current.scenario === "read-error" && !failed.has(scope.revision)) { failed.add(scope.revision); throw new PreviewError("read", "Unable to load referral information. Retry the same account."); }
    if (current.scenario === "empty") return null;
    // 의미 : 가상 ID를 조합한 고정 표본이며 실제 추천 토큰 생성이나 업무 기록 생성이 아니다.
    return { id: `referral:${scope.workspaceId}:${scope.actorId}`, actorId: scope.actorId, workspaceId: scope.workspaceId, code: `mock-${scope.workspaceId}-${scope.actorId}`, invitesSent: 0, successfulReferrals: 0, freeMonths: 0 };
  }
  return { read };
}
