import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { PreviewScope } from "@/features/preview";
import { useFormStore } from "../data/form-context";
import { useFormMutation } from "./use-form-mutation";
import { useFormComposition } from "./use-form-composition";

// 기능 : 탐색 입력·첫 생성 의도·확정 ID 조회를 독립적으로 관리한다.
export function useFormCreation(scope: PreviewScope, editable: boolean, onClose: () => void, onCreated: (id: string) => void) {
  const { store } = useFormStore(); const mutation = useFormMutation(); const { entry } = mutation;
  const location = useLocation(); const navigate = useNavigate();
  const active = useRef<{ templateId: string | null; intent: string; savedId: string | null } | null>(null);
  const [lookupError, setLookupError] = useState(""); const [savedId, setSavedId] = useState<string | null>(null);
  const search = useRef(new URLSearchParams(location.search).get("templateSearch") ?? "");
  const [searchDraft, setSearchDraft] = useState(search.current); const ticket = useRef(0);
  const composition = useFormComposition(entry.key, entry.isCurrent);
  useEffect(function bindVisit() { active.current = null; setSavedId(null); setLookupError(""); search.current = new URLSearchParams(location.search).get("templateSearch") ?? ""; setSearchDraft(search.current); return cancelSearch; }, [entry.key, location.search]);
  // 기능 : 이전 입력 예약을 새 방문과 분리한다.
  function cancelSearch() { ticket.current++; }
  // 기능 : 현재 방문의 탐색 조건만 변경하고 외부 query·hash·state를 보존한다.
  function update(values: Record<string, string | null>, replace = false) {
    if (!entry.isCurrent() || mutation.isBusy() || composition.blocked()) return;
    const next = new URLSearchParams(location.search); Object.entries(values).forEach(([key, value]) => { if (value) next.set(key, value); else next.delete(key); });
    void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace, state: location.state });
  }
  // 기능 : 연속 입력을 합쳐 마지막 검색값만 현재 방문에 반영한다.
  function scheduleSearch() { const token = ++ticket.current; queueMicrotask(function settleInput() { queueMicrotask(function flush() { if (ticket.current === token && entry.isCurrent() && !composition.blocked()) update({ templateSearch: search.current, templateType: null, templateIndustry: null, templatePage: null }, true); }); }); }
  // 기능 : 조합 중에는 URL을 유지하고 검색 초안만 갱신한다.
  function changeSearch(value: string) { if (!entry.isCurrent() || mutation.isBusy()) return; search.current = value; setSearchDraft(value); scheduleSearch(); }
  // 기능 : 종료 직후 확정 키를 막은 뒤 완성된 검색을 반영한다.
  function endComposition() { composition.end(); scheduleSearch(); }
  // 기능 : 조합·229 키로 생성이나 선택이 실행되지 않게 한다.
  function keyDown(event: KeyboardEvent) { if (event.key === "Enter" && (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || composition.blocked())) { event.preventDefault(); event.stopPropagation(); composition.confirm(); } }
  // 기능 : 현재 탐색기를 닫으면 진행 생성만 취소하고 확정 원본은 보존한다.
  function close() { if (!entry.isCurrent()) return; mutation.cancel(); ticket.current++; active.current = null; onClose(); }
  // 기능 : 확정된 ID만 재조회하며 실패해도 생성 명령을 다시 실행하지 않는다.
  function lookup(id: string) {
    if (!entry.isCurrent()) return;
    try {
      const found = store.current(scope, id); if (!found) throw new Error("Saved form could not be found. Retry the saved ID lookup.");
      onCreated(found.id);
    } catch (reason) { if (entry.isCurrent()) setLookupError(reason instanceof Error ? reason.message : "Unable to look up the saved form."); }
  }
  // 기능 : 첫 유효 선택을 고정하고 같은 실패 의도만 재시도한다.
  async function apply(templateId: string | null, retry = false) {
    if (!entry.isCurrent() || !editable || mutation.isBusy() || composition.blocked() || active.current?.savedId) return;
    if (retry && !mutation.error) return;
    if (!active.current) active.current = { templateId, intent: crypto.randomUUID(), savedId: null };
    const selection = active.current;
    const result = await mutation.run(signal => store.create(scope, selection.templateId, selection.intent, signal));
    if (!result || !entry.isCurrent() || active.current !== selection) return;
    selection.savedId = result.id; setSavedId(result.id); lookup(result.id);
  }
  // 기능 : 실패한 확정 ID 조회만 다시 실행한다.
  function retryLookup() { if (savedId && lookupError && entry.isCurrent()) lookup(savedId); }
  return { mutation, entry, apply, close, update, lookupError, savedId, searchDraft, changeSearch, composition, endComposition, keyDown, retryLookup };
}
