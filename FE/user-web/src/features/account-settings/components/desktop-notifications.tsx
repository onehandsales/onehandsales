import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { usePreviewEnvironment } from "@/features/preview";
import { useEffect,useRef,useState } from "react";
import { useNotificationStore } from "../data/notification-context";
import { useAccountComposition } from "../hooks/use-account-composition";
import type { DesktopPermission } from "../model/notification-types";

// 기능 : 실제 권한 API 없이 현재 조회에서 연 한 번의 모의 권한 창만 허용한다.
export function DesktopNotifications({ disabled, isCurrent, onOpenChange }: { disabled: boolean; isCurrent(): boolean; onOpenChange(value: boolean): void }) {
  const { t } = useLocale();
  const { state } = useNotificationStore();
  const [open, setOpen] = useState(0); const active = useRef(0); const sequence = useRef(0); const alive = useRef(true); const trigger = useRef<HTMLButtonElement>(null);
  // 기능 : 화면 종료는 이전 모의 창 콜백을 폐기하며 StrictMode의 재개를 허용한다.
  useEffect(function lifetime() { alive.current = true; return () => { alive.current = false; active.current = 0; }; }, []);
  // 기능 : 렌더 전 중복 열기와 저장/조회 중 이전 진입을 거부한다.
  function show() { if (disabled || !alive.current || !isCurrent() || active.current) return; active.current = ++sequence.current; trigger.current?.focus(); onOpenChange(true); setOpen(active.current); }
  // 기능 : 현재 모달만 닫고 새 모달이나 외부 초점은 건드리지 않는다.
  function close() { if (!alive.current || !isCurrent() || !open || active.current !== open) return; active.current = 0; onOpenChange(false); setOpen(0); }
  // 기능 : 모의 선택은 열렸던 동일 모달과 현재 조회에서만 허용한다.
  function currentModal() { return alive.current && isCurrent() && !!open && active.current === open; }
  return <section className="notification-browser"><h3>{t({ key: "personal.desktop" })}</h3><button ref={trigger} type="button" disabled={disabled} className="notification-enable" onClick={show}>{t({ key: "personal.desktopEnable" })}</button>
    {state.desktop !== "default" && <p role="status">{state.desktop === "granted" ? t({ key: "personal.desktopGranted" }) : state.desktop === "denied" ? t({ key: "personal.desktopDenied" }) : t({ key: "personal.desktopUnsupported" })}</p>}
    {!!open && <DesktopPermissionDialog key={open} isCurrent={currentModal} canRestoreFocus={() => alive.current && isCurrent() && (!active.current || active.current === open)} onClose={close}/>}
  </section>;
}
// 기능 : 중첩 창의 조합/Enter를 상위 저장과 분리하고 모의 상태만 변경한다.
function DesktopPermissionDialog({ isCurrent, canRestoreFocus, onClose }: { isCurrent(): boolean; canRestoreFocus(): boolean; onClose(): void }) {
  const { t } = useLocale();
  const { state: preview } = usePreviewEnvironment(), { store } = useNotificationStore(); const composition = useAccountComposition("desktop-modal", isCurrent);
  // 기능 : 모의 결과 확정은 현재 본인 범위와 열린 모달에서 한 번만 실행한다.
  function choose(value: DesktopPermission) { if (!isCurrent() || composition.blocked() || !preview.session || !preview.workspaceId) return; store.setDesktop({ actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision }, value); onClose(); }
  // 기능 : 조합 중에도 취소를 허용하고 모달의 조합 상태만 폐기한다.
  function close() { if (!isCurrent()) return; composition.clear(); onClose(); }
  return <div onCompositionStart={event => { event.stopPropagation(); composition.start(); }} onCompositionEnd={event => { event.stopPropagation(); composition.end(); }} onKeyDown={event => { event.stopPropagation(); if (event.key === "Enter" && (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || composition.blocked())) event.preventDefault(); }} onSubmit={event => { event.preventDefault(); event.stopPropagation(); }}>
    <Dialog title={t({ key: "personal.desktopEnable" })} description={t({ key: "personal.desktopDescription" })} onClose={close} canRestoreFocus={canRestoreFocus}>
      <div className="notification-permission-actions"><button type="button" onClick={() => choose("granted")}>{t({ key: "personal.allow" })}</button><button type="button" onClick={() => choose("denied")}>{t({ key: "personal.block" })}</button><button type="button" onClick={close}>{t({ key: "common.cancel" })}</button></div>
    </Dialog>
  </div>;
}
