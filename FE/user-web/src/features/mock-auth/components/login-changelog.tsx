import { useState } from "react";
import type { MouseEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useMockAuth } from "../data/auth-context";
import { loginUpdates, resetUpdates } from "../data/login-content";
import type { useAuthEntry } from "../hooks/use-auth-entry";

// 기능 : 원본에 보이는 업데이트 발췌만 읽게 하고 미수록 상세/외부 사이트는 로컬 안내로 구분한다.
export function LoginChangelog({ entry }: { entry: ReturnType<typeof useAuthEntry> }) {
  const [opened, setOpened] = useState<typeof entry.lifetime | null>(null); const { state } = useMockAuth(); const updates = state.loginVariant === "reset" ? resetUpdates : loginUpdates;
  // 기능 : 현재 방문에서만 업데이트 안내를 닫는다.
  function close() { if (entry.isCurrent()) setOpened(null); }
  // 기능 : 현재 업데이트 버튼을 초점 복귀점으로 정하고 해당 방문의 안내를 연다.
  function open(event: MouseEvent<HTMLButtonElement>) { if (!entry.isCurrent()) return; event.currentTarget.focus({ preventScroll: true }); setOpened(entry.lifetime); }
  return <><aside className="login-changelog" aria-labelledby="changelog-title"><h2 id="changelog-title">The Changelog</h2><div className="login-changelog-scroll" tabIndex={0} aria-label="Historical changelog excerpts">
    {updates.map(update => <p key={update.title}><span className={update.badge ? "is-improvement" : undefined}>{update.badge ?? "New"}</span> <strong>{update.title}</strong> {update.body}</p>)}
  </div><button type="button" onClick={open}>Bonsai updates</button></aside>
    {opened === entry.lifetime && <Dialog title="Historical Bonsai updates" description="These excerpts come from the reference screen. Full update articles and their original destinations were not supplied." onClose={close}><p>No external updates service is opened.</p><button type="button" onClick={close}>Back to login</button></Dialog>}
  </>;
}
