import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { PreviewScope } from "@/features/preview";
import type { FormShare, WorkspaceForm } from "../model/form-types";
import { useFormStore } from "../data/form-context";
import { emptyFormShare, formEmbedCode, publicFormPath, selectShareTarget } from "../model/form-sharing";
import { useFormMutation } from "./use-form-mutation";
export type ShareTab = "link" | "embed" | "email";
// 기능 : 공유 탭·수신 초안·복사 결과·확정 요청을 독립 관리하고 닫기에서 늦은 결과를 폐기한다.
export function useFormShare(form: WorkspaceForm, scope: PreviewScope, onSent: (record: FormShare) => void) {
  const { store, state } = useFormStore(); const mutation = useFormMutation(); const [tab, setTab] = useState<ShareTab>("link"); const [draft, setDraft] = useState(emptyFormShare); const [hideHeader, setHideHeader] = useState(false); const [confirm, setConfirm] = useState(false); const [copy, setCopy] = useState(""); const [copyError, setCopyError] = useState(""); const [copying, setCopying] = useState(false); const copyGeneration = useRef(0); const composing = useRef(false); const intent = useRef(crypto.randomUUID());
  const choices = useQuery({ queryKey: ["form-share-choices", scope.actorId, scope.workspaceId, scope.revision, state.scenario, state.version], queryFn: ({ signal }) => store.shareChoices(scope, signal), enabled: tab === "email", retry: false });
  const url = window.location.origin + publicFormPath(form.workspaceId, form.id); const embed = formEmbedCode(url, hideHeader);
  // 기능 : 이전 복사 결과를 탭·코드 변경이나 다른 작업의 성공으로 재사용하지 않는다.
  function clearCopy() { copyGeneration.current++; setCopy(""); setCopyError(""); setCopying(false); }
  // 기능 : 탭 전환은 작성 중 이메일을 보존하되 이전 복사·확정·재시도 의도를 함께 취소한다.
  function changeTab(value: ShareTab) { if (mutation.pending || tab === value) return; clearCopy(); cancelConfirm(); setTab(value); }
  // 기능 : 실제 Clipboard promise가 성공한 현재 동작에만 복사 완료를 표시한다.
  async function copyValue() { if (copying) return; clearCopy(); const expected = copyGeneration.current; setCopying(true); try { if (!navigator.clipboard?.writeText) throw new Error("Clipboard is unavailable. Select and copy the text manually."); await navigator.clipboard.writeText(tab === "embed" ? embed : url); if (expected === copyGeneration.current) setCopy(tab === "embed" ? "Embed code copied." : "Your link has been copied."); } catch { if (expected === copyGeneration.current) setCopyError("Copy failed or permission was denied. Select and copy the text manually."); } finally { if (expected === copyGeneration.current) setCopying(false); } }
  // 기능 : 명시적 확인에서만 첫 수신 대상·메시지로 목 발송하고 실제 이력을 다시 조회한다.
  async function send() { if (composing.current || !confirm) return; const saved = await mutation.run(signal => store.sendForm(scope, form.id, draft, intent.current, signal)); if (!saved) return; const data = await mutation.run(signal => store.read(scope, signal)); const record = data?.shares.find(value => value.id === saved.id && value.formId === form.id); if (record) onSent(record); }
  // 기능 : 확인 취소는 진행 중 요청과 재시도 의도를 폐기하고 편집 초안으로 돌아간다.
  function cancelConfirm() { mutation.cancel(); setConfirm(false); intent.current = crypto.randomUUID(); }
  // 기능 : 모달 수명이 끝나면 클립보드의 늦은 완료 표시도 무효화한다.
  useEffect(function lifetime() { const token = copyGeneration; return function cleanup() { token.current++; }; }, []);
  // 기능 : 고객·프로젝트 선택 변경을 ID 기반 초안 정책에 위임한다.
  function selectTarget(field: "clientId" | "projectId", id: string) { setDraft(value => selectShareTarget(value, field, id)); }
  // 기능 : 임베드 표시 변경은 이전 복사 결과를 폐기하고 새 코드로 반영한다.
  function changeHeader(value: boolean) { clearCopy(); setHideHeader(value); }
  return { tab, changeTab, draft, setDraft, selectTarget, hideHeader, changeHeader, confirm, setConfirm, cancelConfirm, copy, copyError, copying, copyValue, url, embed, choices, composing, send, ...mutation };
}
