import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview/model/preview-types";
import { useLocale } from "@/lib/i18n/use-locale";
import type { TeamRow, TeamStore } from "../model/team-types";
import { teamErrorCopy } from "../model/team-copy";
import { useTeamAction } from "../hooks/use-team-action";
import { useTeamEntry } from "../hooks/use-team-entry";

// 기능 : 선택한 초대·팀원만 제거하고 반환된 실패를 같은 대상에서 다시 시도한다.
export function RemoveDialog({ store, scope, target, onClose, onSuccess }: {
  store: TeamStore;
  scope: PreviewScope;
  target: TeamRow;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { t } = useLocale();
  const entry = useTeamEntry();
  const action = useTeamAction(entry);
  const joined = target.status === "joined";
  // 기능 : 현재 제거 확인을 한 번만 종료하고 이전 닫기가 새 모달에 적용되지 않게 한다.
  function close() { if (action.cancel()) onClose(); }
  // 기능 : 저장소가 확인한 동일 팀 대상만 제거하고 성공 후 목록으로 복귀한다.
  function confirm() { void action.run(signal => store.remove(scope, target, signal), onSuccess); }
  return (
    <Dialog className="team-dialog team-remove-dialog" title={t({ key: joined ? "team.removeMemberTitle" : "team.removeTitle" })} onClose={close}>
      <div className="team-remove-body" aria-busy={action.pending}>
        <p>{t({ key: joined ? "team.removeMemberDescription" : "team.removeDescription", values: { email: target.email } })}</p>
        {action.error && <p id="team-remove-error" role="alert" className="team-error">{teamErrorCopy(action.error, { key: "team.errRemoveRetry" }, t)}</p>}
        <div className="dialog__actions">
          <Button variant="secondary" onClick={close}>{t({ key: "common.cancel" })}</Button>
          <Button className="team-danger" variant="danger" aria-describedby={action.error ? "team-remove-error" : undefined}
            pending={action.pending} pendingLabel={{ key: "team.removing" }} onClick={confirm}>
            {t({ key: joined ? "team.removeMember" : "team.cancelInvitation" })}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
