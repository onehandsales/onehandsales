import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview/model/preview-types";
import type { TeamRow, TeamStore } from "../model/team-types";
import { useTeamAction } from "../hooks/use-team-action";
import { useTeamEntry } from "../hooks/use-team-entry";
// 기능 : 선택한 대기 초대 snapshot을 확인하고 실패 후에도 같은 대상만 다시 제거한다.
export function RemoveDialog({ store, scope, target, onClose, onSuccess }: { store: TeamStore; scope: PreviewScope; target: TeamRow; onClose: () => void; onSuccess: () => void }) {
  const entry = useTeamEntry(); const action = useTeamAction(entry);
  // 기능 : 현재 제거 확인을 닫기 전에 진행 요청을 즉시 폐기한다.
  function close() { if (!entry.isCurrent()) return; action.cancel(); onClose(); }
  return <Dialog className="team-dialog team-remove-dialog" title="Confirm Removal" onClose={close}><div className="team-remove-body" aria-busy={action.pending}><p>Removing <strong>{target.email}</strong> from your team will revoke their access to all projects and documents.</p>{action.error && <p id="team-remove-error" role="alert" className="team-error">{action.error}</p>}<button type="button" className="team-danger" aria-describedby={action.error ? "team-remove-error" : undefined} disabled={action.pending} onClick={() => void action.run(signal => store.remove(scope, target, signal), onSuccess)}>{action.pending ? "Removing…" : "Remove Member"}</button></div></Dialog>;
}
