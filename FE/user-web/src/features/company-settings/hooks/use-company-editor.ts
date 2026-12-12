import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { useCompanySetup } from "@/features/company-setup/data/company-context";
import { CompanyReadError, settingsError } from "../model/settings-types";
import type { CompanySettings } from "../model/settings-types";
import { useCompanyEntry } from "./use-company-entry";
// 기능 : 회사 전체 초안을 페이지·모달 수명에 묶고 취소·실패·중복 저장을 처리한다.
export function useCompanyEditor(onSaved?: () => void) {
  const entry = useCompanyEntry();
  const { state: preview } = usePreviewEnvironment(); const { store, state } = useCompanySetup();
  const [draft, setDraft] = useState<CompanySettings | null>(null); const draftRef = useRef<CompanySettings | null>(null); const savedRevision = useRef(0);
  const [savedProfile, setSavedProfile] = useState({ slug: "", enabled: false });
  const [loading, setLoading] = useState(true); const [pending, setPending] = useState(false); const [error, setError] = useState(""); const [readKind, setReadKind] = useState(""); const [saved, setSaved] = useState(false); const [retry, setRetry] = useState(0);
  const request = useRef<AbortController | null>(null); const composing = useRef(false); const canEdit = preview.session?.role === "owner";
  const renderedRequest = request.current;
  const reloadButton = useRef<HTMLButtonElement>(null); const reloadEntry = useRef<string | null>(null);
  const form = useRef<HTMLFormElement>(null); const errorSummary = useRef<HTMLParagraphElement>(null); const focusOwner = useRef<Element | null>(null); const restoreSubmit = useRef(false);
  const scope = preview.session && preview.workspaceId ? { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision } : null;
  // 기능 : 입력은 보존하면서 진행 중인 조회·저장만 취소한다.
  function cancel() { if (!entry.isCurrent()) return; request.current?.abort(); request.current = null; setPending(false); }
  // 기능 : 표시된 저장 요청만 취소하며 이전 취소 이벤트가 새 요청을 중단하지 못하게 한다.
  function cancelSaving() { if (!entry.isCurrent() || !renderedRequest || request.current !== renderedRequest) return; restoreSubmit.current = document.activeElement?.getAttribute("data-company-cancel") === "true"; cancel(); }
  // 기능 : 편집값 수정은 이전 저장을 취소하고 다음 저장의 초안으로만 남긴다.
  function edit(patch: Partial<CompanySettings>) { if (!entry.isCurrent() || !canEdit) return; cancel(); setError(""); setSaved(false); if (draftRef.current) { draftRef.current = { ...draftRef.current, ...patch }; setDraft(draftRef.current); } }
  // 기능 : 명시적 재조회는 초안을 버리고 현재 호출 버튼의 초점 복귀만 같은 방문에 예약한다.
  function reload() { if (!entry.isCurrent()) return; reloadEntry.current = reloadButton.current === document.activeElement ? entry.key : null; cancel(); draftRef.current = null; setDraft(null); setRetry(value => value + 1); }
  // 기능 : 실행 범위·이력·시나리오 변경에서 이전 저장 안내와 늦은 결과를 지우고 필요한 조회만 시작한다.
  useEffect(function loadCompany() {
    request.current?.abort(); request.current = null; composing.current = false; restoreSubmit.current = false; setPending(false); setSaved(false); setError(""); setReadKind("");
    if (!preview.session || !preview.workspaceId) return;
    if (draftRef.current && !["read-error", "empty", "denied"].includes(state.settingsScenario)) return function cancelSave() { request.current?.abort(); };
    const controller = new AbortController(); const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal]); request.current = controller; draftRef.current = null; setDraft(null); setLoading(true);
    void store.readSettings({ actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision }, signal).then(value => {
      if (signal.aborted || !entry.isCurrent()) return; savedRevision.current = value.settingsRevision; draftRef.current = value; setDraft(value); setSavedProfile({ slug: value.slug, enabled: value.publicProfile });
    }).catch((failure: unknown) => { if (!signal.aborted && entry.isCurrent() && !(failure instanceof DOMException && failure.name === "AbortError")) { setError(failure instanceof Error ? failure.message : "Unable to read company."); setReadKind(failure instanceof CompanyReadError ? failure.kind : "read"); } }).finally(() => { if (request.current === controller) { request.current = null; if (entry.isCurrent()) setLoading(false); } });
    return function cancelOnLeave() { controller.abort(); request.current?.abort(); };
  }, [entry, preview.revision, preview.session, preview.workspaceId, retry, state.settingsScenario, store]);
  // 기능 : 재조회로 제거된 버튼의 초점을 현재 제어에 돌리되 다른 방문과 외부 초점은 보존한다.
  useEffect(function focusAfterReload() {
    if (loading || request.current || !reloadEntry.current) return;
    const key = reloadEntry.current; reloadEntry.current = null;
    if (key === entry.key && entry.isCurrent() && document.activeElement === document.body) (reloadButton.current ?? document.querySelector<HTMLButtonElement>(`button[form="${form.current?.id}"]`))?.focus();
  }, [loading, draft, error, entry]);
  // 기능 : 사용 가능한 전체 초안만 저장하며 성공 전 회사 소비 화면을 바꾸지 않는다.
  async function save() {
    if (!entry.isCurrent() || !scope || !draftRef.current || !canEdit || request.current || composing.current) return;
    focusOwner.current = document.activeElement;
    const message = settingsError(draftRef.current); if (message) { setError(message); return; }
    const controller = new AbortController(); const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal]); request.current = controller; setPending(true); setSaved(false);
    try { const value = await store.saveSettings(scope, draftRef.current, savedRevision.current, signal); if (!signal.aborted && entry.isCurrent()) { savedRevision.current = value.settingsRevision; draftRef.current = value; setDraft(value); setSavedProfile({ slug: value.slug, enabled: value.publicProfile }); setError(""); setSaved(true); onSaved?.(); } }
    catch (failure) { if (!signal.aborted && entry.isCurrent() && !(failure instanceof DOMException && failure.name === "AbortError")) setError(failure instanceof Error ? failure.message : "Unable to save company."); }
    finally { if (request.current === controller) { request.current = null; if (entry.isCurrent()) setPending(false); } }
  }
  // 기능 : 조합 입력 상태는 현재 방문에만 적용한다.
  function setComposing(value: boolean) { if (entry.isCurrent()) composing.current = value; }
  // 기능 : 조합 중이거나 종료 직후의 Enter를 회사 저장으로 해석하지 않는다.
  function keyDown(event: KeyboardEvent<HTMLFormElement>) { if (event.key === "Enter" && (event.nativeEvent.isComposing || composing.current || event.keyCode === 229)) event.preventDefault(); }
  // 기능 : 주소·로고 하위 편집이 끝난 현재 폼만 전체 저장으로 넘긴다.
  function submit(event: FormEvent<HTMLFormElement>, blocked: boolean) { event.preventDefault(); if (!blocked) void save(); }
  // 기능 : 과거 방문의 닫기 이벤트가 새 저장 안내를 지우지 않도록 한다.
  function dismissSaved() { if (entry.isCurrent()) setSaved(false); }
  // 기능 : 저장 오류는 기존 조작 초점을 소유한 경우에만 오류 안내로 이동한다.
  useEffect(function focusSaveError() { if (error && draft && !pending && entry.isCurrent() && (document.activeElement === focusOwner.current || document.activeElement === document.body)) errorSummary.current?.focus(); }, [error, draft, pending, entry]);
  // 기능 : 취소 버튼이 사라질 때 그 버튼의 초점만 현재 활성 저장 버튼으로 돌린다.
  useEffect(function focusAfterCancel() { if (pending || !restoreSubmit.current) return; restoreSubmit.current = false; if (entry.isCurrent() && document.activeElement === document.body) document.querySelector<HTMLButtonElement>(`button[form="${form.current?.id}"]`)?.focus(); }, [pending, entry]);
  return { entry, form, errorSummary, reloadButton, draft, savedProfile, loading, pending, error, readKind, saved, dismissSaved, setComposing, keyDown, submit, canEdit, edit, save, cancel: cancelSaving, reload, companyId: scope ? "company-" + scope.workspaceId : "" };
}
