import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { PreviewScope } from "@/features/preview";
import { useServiceStore } from "../data/service-context";
import type { Service, ServiceCategory, ServiceDraft } from "../model/service-types";
import { serviceDraft, serviceIssue } from "../model/service-values";
import { useServiceMutation } from "./use-service-mutation";
import { useServiceComposition } from "./use-service-composition";

// 기능 : 편집 초안의 최신값·첫 유효 snapshot·재시도·오류 초점을 방문에 한정한다.
export function useServiceDraft(row: Service | null, categories: ServiceCategory[], scope: PreviewScope, onClose: () => void, onSaved: (row: Service) => void) {
  const { store } = useServiceStore(); const mutation = useServiceMutation();
  const [draft, setDraft] = useState(() => serviceDraft(row ?? undefined)); const latest = useRef(draft);
  const [target] = useState(() => row ? { ...row } : null);
  const intent = useRef<{ submission: string; draft: ServiceDraft; saved?: Service } | null>(null);
  const [issue, setIssue] = useState<ReturnType<typeof serviceIssue>>(null);
  const form = useRef<HTMLFormElement>(null); const focusOwner = useRef<Element | null>(null); const errorId = useId();
  const composition = useServiceComposition(mutation.entry.key, mutation.current);
  // 기능 : 렌더 전 연속 변경을 누적하며 저장 중 입력은 snapshot을 바꾸지 않는다.
  function change<K extends keyof ServiceDraft>(field: K, value: ServiceDraft[K]) {
    if (!mutation.current() || mutation.locked() || intent.current?.saved) return;
    latest.current = { ...latest.current, [field]: value }; setDraft(latest.current); intent.current = null; setIssue(null);
  }
  // 기능 : 현재 저장만 취소하고 닫힌 폼의 다음 이벤트를 거부한다.
  function close() { if (mutation.cancel()) onClose(); }
  // 기능 : 첫 오류 필드로 초점을 보내며 오류 설명을 연결한다.
  function showIssue(value: NonNullable<ReturnType<typeof serviceIssue>>) { setIssue(value); form.current?.querySelector<HTMLElement>(`[name="${value.field}"]`)?.focus(); }
  // 기능 : 동일 의도의 실패는 snapshot으로 재시도하고 확정 저장 이후에는 ID 조회만 반복한다.
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!mutation.current() || mutation.locked() || composition.blocked()) return;
    const snapshot = { ...latest.current }; const invalid = serviceIssue(snapshot) ?? (snapshot.categoryId && !categories.some(value => value.id === snapshot.categoryId) ? { field: "categoryId" as const, message: "Choose a category from this workspace." } : null);
    if (invalid) { showIssue(invalid); return; }
    setIssue(null); focusOwner.current = document.activeElement;
    const attempt = intent.current ?? { submission: crypto.randomUUID(), draft: snapshot }; intent.current = attempt;
    const result = await mutation.run(async signal => {
      attempt.saved ??= await store.save(scope, target?.id ?? null, target?.revision ?? 0, attempt.draft, attempt.submission, signal);
      const found = store.current(scope, attempt.saved.id); if (!found) throw new Error("Saved service could not be found. Please retry."); return found;
    });
    if (result && mutation.current() && intent.current === attempt) onSaved(result);
  }
  // 기능 : 조합 중이거나 조합 확정용 Enter/229이면 제출 기본 동작을 차단한다.
  function keyDown(event: KeyboardEvent) { if ((event.key === 'Enter' || event.keyCode === 229) && (event.nativeEvent.isComposing || event.keyCode === 229 || composition.blocked())) { composition.confirm(); event.preventDefault(); } }
  // 기능 : 저장 실패 시 요청 시작 지점의 초점만 오류 설명으로 옮긴다.
  useEffect(function focusFailure() { if (mutation.error && mutation.current() && (document.activeElement === focusOwner.current || document.activeElement === document.body)) form.current?.querySelector<HTMLElement>('[role="alert"]')?.focus(); }, [mutation.error, mutation]);
  // 기능 : 첫 오류 필드와 설명을 일관된 접근성 속성으로 연결한다.
  function field(name: keyof ServiceDraft) { return { name, 'aria-invalid': issue?.field === name || undefined, 'aria-describedby': issue?.field === name ? errorId : undefined }; }
  return { draft, change, close, submit, keyDown, composition, mutation, form, field, errorId, issue, committed: !!intent.current?.saved, error: issue?.message || mutation.error };
}
