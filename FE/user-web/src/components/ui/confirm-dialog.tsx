import { useRef, type ReactNode } from "react";
import { Dialog } from "./dialog";
import { Button } from "./button";
import { useLocale } from "@/lib/i18n/use-locale";
import type { FieldText } from "./use-field-presentation";
type ConfirmDialogProps = { title: FieldText; description: FieldText; confirmLabel: FieldText; onConfirm: () => void; onClose: () => void; pending?: boolean; danger?: boolean; cancelWhilePending?: boolean; children?: ReactNode };
// 기능 : 취소를 최초 초점으로 두고 위험 행동과 대기 중 닫기 정책을 명시하는 확인창을 제공한다.
export function ConfirmDialog({ title, description, confirmLabel, onConfirm, onClose, pending = false, danger = false, cancelWhilePending = false, children }: ConfirmDialogProps) {
  const cancel = useRef<HTMLButtonElement>(null), { t } = useLocale();
  // 기능 : 사용자 원문과 앱 메시지를 구분하여 현재 언어의 완성된 문장을 표시한다.
  function text(value: FieldText) { return typeof value === "string" ? value : t(value); }
  const canCancel = !pending || cancelWhilePending;
  return <Dialog title={text(title)} description={text(description)} onClose={onClose} dismissible={canCancel} initialFocusRef={cancel}
    footer={<div className="dialog__actions"><Button ref={cancel} variant="secondary" disabled={!canCancel} onClick={onClose}>{t({ key: "common.cancel" })}</Button>
      <Button variant={danger ? "danger" : "primary"} pending={pending} pendingLabel={{ key: "common.processing" }} onClick={onConfirm}>{text(confirmLabel)}</Button></div>}>
    {children}
  </Dialog>;
}
