import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { PreviewScope } from "@/features/preview";
import { useServiceStore } from "../data/service-context";
import type { Service } from "../model/service-types";
import { useServiceMutation } from "./use-service-mutation";
import { useServiceComposition } from "./use-service-composition";

type CopyIntent = { templateId: string; submission: string; saved?: Service };
// 기능 : 탐색 입력·첫 복사 의도·실패 Retry·성공 안내를 별도 수명으로 관리한다.
export function useServiceTemplates(scope: PreviewScope, onClose: () => void, onEdit: (row: Service) => void) {
  const { store } = useServiceStore(); const mutation = useServiceMutation(); const composition = useServiceComposition(mutation.entry.key, mutation.current);
  const [catalog] = useState(() => store.templates(scope));
  const [industry, setIndustry] = useState(''); const [search, setSearch] = useState(''); const [view, setView] = useState(0); const viewRef = useRef(0);
  const [saved, setSaved] = useState<Service | null>(null); const savedRef = useRef<Service | null>(null);
  const [failed, setFailed] = useState<CopyIntent | null>(null); const failedRef = useRef<CopyIntent | null>(null); const running = useRef<CopyIntent | null>(null);
  const retryButton = useRef<HTMLButtonElement>(null); const savedButton = useRef<HTMLButtonElement>(null); const owner = useRef<Element | null>(null);
  const browser = useRef<HTMLDivElement>(null); const notice = useRef<HTMLDivElement>(null); const additionStatus = useRef<HTMLDivElement>(null);
  const focusedSaved = useRef<Service | null>(null); const focusedFailure = useRef<CopyIntent | null>(null);
  // 기능 : 이전 검색·업종 표시에서 캡처한 복사 제어를 차단한다.
  function current() { return mutation.current() && view === viewRef.current; }
  // 기능 : 탐색 초안은 저장 중에도 바꿀 수 있으나 이전 표시의 제어는 폐기한다.
  function changeSearch(value: string) { if (!mutation.current()) return; viewRef.current++; setView(viewRef.current); setSearch(value); }
  // 기능 : 현재 탐색 표시의 검색 지우기만 적용한다.
  function clearSearch() { if (current()) { composition.clear(); changeSearch(''); } }
  // 기능 : 현재 업종 선택만 반영하며 표시 이름을 분류 ID로 사용하지 않는다.
  function changeIndustry(value: string) { if (!current()) return; viewRef.current++; setView(viewRef.current); setIndustry(value); }
  // 기능 : 현재 탐색기의 진행 요청만 취소하고 이미 저장된 결과는 유지한다.
  function close() { if (mutation.cancel()) onClose(); }
  // 기능 : 첫 요청을 동기 고정하고 성공 후 조회 실패는 같은 저장 ID만 다시 읽는다.
  async function execute(attempt: CopyIntent) {
    if (!current() || mutation.locked() || running.current || composition.blocked()) return;
    running.current = attempt; owner.current = document.activeElement;
    if (owner.current === retryButton.current && additionStatus.current) { additionStatus.current.focus(); owner.current = additionStatus.current; }
    failedRef.current = null; setFailed(null);
    try {
      const result = await mutation.run(async signal => {
        attempt.saved ??= await store.copy(scope, attempt.templateId, attempt.submission, signal);
        const found = store.current(scope, attempt.saved.id); if (!found) throw new Error("Saved service could not be found. Please retry."); return found;
      });
      if (!mutation.current() || running.current !== attempt) return;
      if (result) { savedRef.current = result; setSaved(result); }
      else { const failure = { ...attempt }; failedRef.current = failure; setFailed(failure); }
    } finally { if (running.current === attempt) running.current = null; }
  }
  // 기능 : 의도적인 새 추가와 실패한 같은 템플릿의 재시도를 구분한다.
  function add(id: string) { if (!current()) return; const attempt = failedRef.current?.templateId === id ? failedRef.current : { templateId: id, submission: crypto.randomUUID() }; return execute(attempt); }
  // 기능 : 해당 실패 객체가 아직 남아 있을 때만 이전 의도를 다시 실행한다.
  function retry() { if (failed && failedRef.current === failed && current()) return execute(failed); }
  // 기능 : 안내가 참조하는 실제 ID가 최신일 때만 편집으로 이동한다.
  function editSaved() { if (mutation.current() && saved && savedRef.current === saved && mutation.cancel()) onEdit(saved); }
  // 기능 : 현재 성공 안내만 닫고 안내가 소유한 초점은 보이는 추가 제어나 검색으로 복구한다.
  function dismiss() {
    if (!mutation.current() || !saved || savedRef.current !== saved) return;
    if (notice.current?.contains(document.activeElement)) {
      const row = Array.from(browser.current?.querySelectorAll<HTMLElement>('[data-template-id]') ?? []).find(node => node.dataset.templateId === saved.templateId);
      (row?.querySelector<HTMLButtonElement>('.service-add:not(:disabled)') ?? browser.current?.querySelector<HTMLInputElement>('input'))?.focus();
    }
    savedRef.current = null; setSaved(null);
  }
  // 기능 : 현재 탐색 입력의 조합 확정 키를 복사·닫기 동작으로 전달하지 않는다.
  function keyDown(event: KeyboardEvent) { if ((event.key === 'Enter' || event.keyCode === 229) && (event.nativeEvent.isComposing || event.keyCode === 229 || composition.blocked())) { composition.confirm(); event.preventDefault(); } }
  // 기능 : 실패한 추가의 요청 소유 초점을 같은 의도의 Retry로 옮긴다.
  useEffect(function focusRetry() { if (failed && focusedFailure.current !== failed && mutation.current() && (document.activeElement === owner.current || document.activeElement === document.body)) { focusedFailure.current = failed; retryButton.current?.focus(); } }, [failed, mutation]);
  // 기능 : 성공으로 제거된 Retry의 초점만 현재 저장 ID 편집 제어로 복구한다.
  useEffect(function focusSavedRetry() { if (!saved || focusedSaved.current === saved) return; focusedSaved.current = saved; if (savedRef.current === saved && mutation.current() && owner.current && ((owner.current === additionStatus.current && document.activeElement === owner.current) || (!owner.current.isConnected && document.activeElement === document.body))) savedButton.current?.focus(); }, [saved, mutation]);
  return { current, catalog, industry, search, saved, failed, mutation, composition, retryButton, savedButton, browser, notice, additionStatus, changeSearch, clearSearch, changeIndustry, close, add, retry, editSaved, dismiss, keyDown };
}
