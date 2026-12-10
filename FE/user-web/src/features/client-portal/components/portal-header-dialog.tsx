import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import type { Message } from "@/lib/i18n/translate";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, KeyboardEvent, CompositionEvent, MouseEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useObjectUrl } from "@/lib/use-object-url";
import { usePortalComposition } from "../hooks/use-portal-composition";

// 기능 : 헤더 파일 초안·디코딩·저장을 현재 모달에 묶고 실패한 교체는 이전 파일을 보존한다.
export function PortalHeaderDialog({ file, pending, error, retry, committed, loading, current, canRestoreFocus, writable, onReload, onSave, onEdit, onClose, onSaved }: { file: File | null; pending: boolean; error: Message | null; retry: boolean; committed: boolean; loading: boolean; canRestoreFocus: () => boolean; onReload: () => boolean; current: () => boolean; writable: () => boolean; onSave: (file?: File | null) => Promise<boolean>; onEdit: () => void; onClose: () => void; onSaved: () => void }) {
  const { t } = useLocale();
  const [draft, setDraft] = useState(file); const latest = useRef(file); const [reading, setReading] = useState(false); const readingRef = useRef(false); const [fileError, setFileError] = useState<Message | null>(null); const failure = useRef<Message | null>(null);
  const last = useRef<File | null>(null); const generation = useRef(0); const rendered = generation.current; const closed = useRef(false); const saving = useRef(false); const mounted = useRef(true); const url = useObjectUrl(draft); const form = useRef<HTMLFormElement>(null);
  const lastError = useRef<Message | null>(null); const input = useRef<HTMLInputElement>(null); const fileTrigger = useRef<HTMLButtonElement>(null); const progress = useRef<HTMLParagraphElement>(null);
  const retryFocus = useRef<{ trigger: HTMLElement; target: HTMLElement | null; generation: number } | null>(null);
  const composition = usePortalComposition("header", current);
  // 기능 : 이탈한 디코딩 완료는 파일을 표시하지 않으며 StrictMode 재연결을 허용한다.
  useEffect(function lifetime() { mounted.current = true; const requests = generation; return function cleanup() { mounted.current = false; if (readingRef.current) requests.current++; }; }, []);
  // 기능 : 닫힌 모달과 실제 방문 이탈의 이전 이벤트를 거부한다.
  function active() { return mounted.current && !closed.current && current(); }
  // 기능 : 입력은 저장 잠금과 현재 조회·권한을 확인하되 닫기는 별도로 허용한다.
  function editable() { return active() && !saving.current && !pending && writable(); }
  // 기능 : 파일 오류의 원인과 안전한 초안을 함께 유지한다.
  function fail(message: Message | null) { failure.current = message; setFileError(message); }
  // 기능 : 유효한 로컬 이미지의 최신 디코딩만 반영하고 이전 bitmap도 즉시 해제한다.
  async function read(selected: File) {
    if (!editable()) return; const attempt = ++generation.current; last.current = selected; onEdit(); fail(null);
    if (!["image/png", "image/jpeg", "image/webp"].includes(selected.type) || !selected.size || selected.size > 2 * 1024 * 1024) { readingRef.current = false; setReading(false); fail({ key: "clientImage.help" }); return; }
    readingRef.current = true; setReading(true);
    try { const bitmap = await createImageBitmap(selected); bitmap.close(); if (active() && generation.current === attempt) { latest.current = selected; setDraft(selected); } }
    catch { if (active() && generation.current === attempt) fail({ key: "portal.headerReadError" }); }
    finally { if (active() && generation.current === attempt) { readingRef.current = false; setReading(false); } }
  }
  // 기능 : 선택 취소와 이전 파일 제어는 현재 초안을 변경하지 않는다.
  function choose(event: ChangeEvent<HTMLInputElement>) { if (!editable() || rendered !== generation.current) return; const selected = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (selected) { retryFocus.current = null; void read(selected); } }
  // 기능 : 첫 유효 파일을 동기 잠금으로 제출하고 현재 모달의 확정 조회 성공만 닫는다.
  async function submit(event: FormEvent) {
    event.preventDefault(); event.stopPropagation(); if (!active() || rendered !== generation.current || saving.current || pending || readingRef.current || failure.current || composition.blocked() || (!retry && !writable())) return;
    saving.current = true; const attempt = ++generation.current;
    try { if (await onSave(retry ? undefined : latest.current)) { if (active() && generation.current === attempt) onSaved(); } }
    finally { if (active() && generation.current === attempt) saving.current = false; }
  }
  // 기능 : 하위 조합 Enter·229는 상위 토글이나 저장으로 전파되지 않는다.
  function guard(event: KeyboardEvent) { event.stopPropagation(); if (event.key === "Enter" && (composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); composition.confirm(); } }
  // 기능 : 헤더의 조합은 상위 화면과 독립적으로 시작한다.
  function start(event: CompositionEvent) { event.stopPropagation(); composition.start(); }
  // 기능 : 조합 종료 직후 확정 키도 현재 하위 입력에서만 소비한다.
  function end(event: CompositionEvent) { event.stopPropagation(); composition.end(); }
  // 기능 : 제거는 초안만 비우고 이전 파일 완료·Retry를 무효화한다.
  function remove() { if (!editable() || rendered !== generation.current) return; retryFocus.current = null; generation.current++; last.current = null; readingRef.current = false; setReading(false); fail(null); latest.current = null; setDraft(null); onEdit(); }
  // 기능 : 현재 실패 파일만 다시 디코딩한다.
  function retryImage(event: MouseEvent<HTMLButtonElement>) { if (!editable() || rendered !== generation.current || !failure.current || !last.current) return; rememberRetry(event.currentTarget, generation.current + 1); void read(last.current); }
  // 기능 : 현재 실패 조회의 Retry만 시작하고 새 요청 세대로 과거 제어를 폐기한다.
  function reload(event: MouseEvent<HTMLButtonElement>) { if (!active() || loading || rendered !== generation.current || composition.blocked() || !onReload()) return; rememberRetry(event.currentTarget, ++generation.current); }
  // 기능 : 실제 재시도 버튼에 있던 초점만 현재 요청에 귀속한다.
  function rememberRetry(trigger: HTMLElement, token: number) { retryFocus.current = document.activeElement === trigger ? { trigger, target: null, generation: token } : null; }
  // 기능 : 진행·재실패·복구마다 소유 초점만 이동하고 외부 이동이나 다음 파일에서는 복귀를 폐기한다.
  useEffect(function restoreRetryFocus() {
    const request = retryFocus.current; if (!request) return;
    if (!active() || request.generation !== generation.current || (document.activeElement !== document.body && document.activeElement !== request.trigger && document.activeElement !== request.target)) { retryFocus.current = null; return; }
    const busy = reading || loading;
    const target = busy ? progress.current : fileError || error ? form.current?.querySelector<HTMLElement>('[role="alert"]') : fileTrigger.current;
    if (target && !target.matches(":disabled")) { request.target = target; if (document.activeElement !== target) target.focus(); if (!busy) retryFocus.current = null; }
  });
  // 기능 : 조회 오류나 읽기 중에도 현재 모달 취소를 허용하고 이전 닫기는 폐기한다.
  function close() { if (!active() || rendered !== generation.current) return; closed.current = true; retryFocus.current = null; generation.current++; last.current = null; composition.clear(); onClose(); }
  // 기능 : 현재 오류가 생겼을 때 모달 소유 초점만 오류 설명으로 전달한다.
  useEffect(function focusError() { const message = fileError || error; if (message === lastError.current) return; lastError.current = message; const target = form.current; if (message && active() && target?.contains(document.activeElement)) target.querySelector<HTMLElement>('[role="alert"]')?.focus(); });
  return <Dialog title={t({ key: "portal.header" })} className="portal-header-dialog" onClose={close} canRestoreFocus={canRestoreFocus} description={t({ key: "portal.headerPreview" })}>
    <form ref={form} aria-busy={pending || reading || loading} onSubmit={submit} onCompositionStart={start} onCompositionEnd={end} onKeyDown={guard}>
      <div><p>{t({ key: "portal.customHeader" })}</p><input ref={input} type="file" hidden aria-label={t({ key: "portal.chooseHeader" })} accept="image/png,image/jpeg,image/webp" onChange={choose} disabled={pending || !writable()}/><Button ref={fileTrigger} className="portal-header-choose" variant="secondary" aria-describedby={fileError ? "portal-header-error" : undefined} onClick={() => { if (editable()) input.current?.click(); }} disabled={pending || !writable()}>{t({ key: "portal.chooseHeader" })}</Button></div>
      {url && <img className="portal-header-draft" src={url} alt={draft?.name ?? t({ key: "portal.headerDraft" })}/>}
      <p>{draft?.name ?? t({ key: "portal.noImage" })}</p><Button variant="secondary" onClick={remove} disabled={pending || !writable()}>{t({ key: "clientImage.remove" })}</Button>
      {(reading || loading) && <p ref={progress} role="status" tabIndex={-1}>{t({ key: loading ? "portal.reloading" : "clientImage.reading" })}</p>}{fileError && <div role="alert" tabIndex={-1} id="portal-header-error"><p>{t(fileError)}</p><Button variant="secondary" onClick={retryImage} disabled={pending || !writable()}>{t({ key: "clientImage.retry" })}</Button></div>}
      {error && <div role="alert" tabIndex={-1}>{t(error)}{!retry && <Button variant="secondary" pending={loading} onClick={reload}>{t({ key: "portal.retryRead" })}</Button>}</div>}<div className="portal-dialog-actions"><Button variant="secondary" onClick={close}>{t({ key: "common.cancel" })}</Button><Button className="client-primary" type="submit" pending={pending} pendingLabel={{ key: "common.saving" }} disabled={pending || reading || !!fileError || (!retry && !writable())}>{t({ key: retry ? committed ? "portal.retryHeaderLookup" : "portal.retryHeaderSave" : "portal.saveHeader" })}</Button></div>
    </form>
  </Dialog>;
}
