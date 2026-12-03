import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";

// 기능 : 명시적 검색 초안과 조합 입력을 방문별로 소유하고 검색 외 URL·복귀 상태를 보존한다.
export function useHelpSearchForm() {
  const location = useLocation(); const navigate = useNavigate();
  const { runtime, state } = usePreviewEnvironment();
  const query = (new URLSearchParams(location.search).get("q") ?? "").slice(0, 256).trim();
  const [draft, setDraft] = useState(query); const value = useRef(query); const composing = useRef(false);
  // 기능 : 새 이력·범위에서 이전 입력과 미완료 조합을 현재 확정 검색어로 복원한다.
  useLayoutEffect(function restoreEntry() { value.current = query; setDraft(query); composing.current = false; }, [location.key, state.revision, query]);
  // 기능 : 같은 이벤트 묶음 안에서도 마지막 입력을 제출할 수 있도록 초안을 동기화한다.
  function change(next: string) { if (runtime.getSnapshot().revision !== state.revision) return; value.current = next.slice(0, 256); setDraft(value.current); }
  // 기능 : 조합·오래된 범위의 제출을 막고 현재 검색만 동기적으로 이력에 확정한다.
  function submit(event: FormEvent) {
    event.preventDefault(); if (composing.current || runtime.getSnapshot().revision !== state.revision) return;
    const next = new URLSearchParams(location.search); const submitted = value.current.trim();
    if (submitted) next.set("q", submitted); else next.delete("q");
    const path = location.pathname.startsWith("/help/collections/") ? location.pathname : "/help";
    const target = path + (next.size ? `?${next}` : "") + location.hash;
    if (target !== location.pathname + location.search + location.hash) void navigate(target, { state: location.state, flushSync: true });
  }
  return { draft, composing, change, submit };
}
