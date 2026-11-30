import { useRef, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { usePreviewEnvironment } from "@/features/preview";
import { useNotificationStore } from "../data/notification-context";
import type { DesktopPermission } from "../model/notification-types";
// 기능 : 실제 권한 API 없이 브라우저 단위 권한 상태와 개인 선호의 차이를 보여준다.
export function DesktopNotifications({ disabled, onClose }: { disabled: boolean; onClose(): void }) {
  const { state: preview } = usePreviewEnvironment(), { store, state } = useNotificationStore(); const [open, setOpen] = useState(false); const composing = useRef(false), trigger = useRef<HTMLButtonElement>(null);
  // 기능 : 모의 결과만 확정하고 취소·조합 중 선택은 기존 상태를 보존한다.
  function choose(value: DesktopPermission) { if (composing.current || !preview.session || !preview.workspaceId) return; store.setDesktop({ actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision }, value); setOpen(false); onClose(); }
  return <section className="notification-browser"><h3>Browser Notifications</h3><button ref={trigger} type="button" disabled={disabled} className="notification-enable" onClick={() => { trigger.current?.focus(); composing.current = false; setOpen(true); }}>Enable desktop notifications</button>
    {state.desktop !== "default" && <p role="status">Local browser simulation: {state.desktop}. No OS permission or notification was requested.</p>}
    {open && <Dialog title="Desktop notifications — local simulation" description="This does not request browser or OS permission. The simulated browser state is separate from personal notification preferences." onClose={() => { composing.current = false; setOpen(false); onClose(); }}>
      <div onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (event.nativeEvent.isComposing || composing.current)) event.preventDefault(); }}><p>Current mock state: {state.desktop}</p><div className="notification-permission-actions"><button type="button" onClick={() => choose("granted")}>Simulate Allow</button><button type="button" onClick={() => choose("denied")}>Simulate Deny</button><button type="button" onClick={() => choose("unsupported")}>Simulate Unsupported</button><button type="button" onClick={() => { composing.current = false; setOpen(false); onClose(); }}>Cancel</button></div></div>
    </Dialog>}
  </section>;
}
