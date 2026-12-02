import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { usePublicExperience } from "@/features/public-web";
import { useInvoiceDraftStore } from "../data/invoice-context";
import { calculateInvoice, invoiceMaxLines, isBlankLine, validateInvoice } from "../model/invoice-draft";
import type { InvoiceDraft, InvoiceIssue, InvoiceLine } from "../model/invoice-draft";

// 기능 : 초안 편집·항목·검증과 취소 가능한 로컬 가입 인계를 조정한다.
export function useInvoiceGenerator() {
  const { draft, update } = useInvoiceDraftStore();
  const { state, runtime } = usePreviewEnvironment();
  const { start } = usePublicExperience();
  const navigate = useNavigate();
  const location = useLocation();
  const [issues, setIssues] = useState<InvoiceIssue[]>([]);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const operation = useRef(0);
  const submitted = useRef(false);
  const composing = useRef(false);
  const failedRevision = useRef<number | null>(null);
  const focusRequest = useRef<{ id: string; fallbackId?: string; previous: Element | null; key: string; revision: number } | null>(null);
  // 기능 : 문맥·라우트 이탈 뒤 늦은 완료가 다른 화면을 가입으로 바꾸지 못하게 한다.
  useEffect(function registerHandoffLifetime() {
    setPending(false); setIssues([]); setFailure(""); composing.current = false;
    // 기능 : 이전 실행의 타이머·초점 요청·제출 잠금을 폐기한다.
    return function clearHandoffLifetime() { operation.current += 1; if (timer.current) clearTimeout(timer.current); focusRequest.current = null; submitted.current = false; };
  }, [state.revision, location.key]);
  // 기능 : 조작 시점의 초점과 실행 문맥을 고정해 다음 렌더의 복구 요청으로 남긴다.
  function focusAfterRender(id: string, fallbackId?: string) {
    focusRequest.current = { id, fallbackId, previous: document.activeElement, key: location.key, revision: state.revision };
  }
  // 기능 : DOM 변경 후 초점을 복구하되 사용자가 새로 고른 초점을 유지하고 이전 문맥의 요청은 버린다.
  useLayoutEffect(function restoreFocusAfterCommit() {
    const request = focusRequest.current; focusRequest.current = null;
    if (!request || request.key !== location.key || request.revision !== state.revision) return;
    if (document.activeElement !== request.previous && (request.previous?.isConnected || document.activeElement !== document.body)) return;
    (document.getElementById(request.id) ?? (request.fallbackId ? document.getElementById(request.fallbackId) : null))?.focus();
  });
  // 기능 : 편집 또는 취소가 시작되면 이전 제출을 무효화하고 입력을 보존한다.
  function cancelPending() { operation.current += 1; if (timer.current) clearTimeout(timer.current); submitted.current = false; setPending(false); }
  // 기능 : 준비 취소로 제거되는 버튼의 초점을 다시 제출할 수 있는 진입점으로 복구한다.
  function cancelHandoff() { cancelPending(); focusAfterRender("invoice-download"); }
  // 기능 : 고객 정보·기한을 단일 초안에 반영하고 이전 검증 메시지를 지운다.
  function changeField(field: "clientName" | "clientAddress" | "dueDate", value: string) { cancelPending(); setIssues([]); setFailure(""); update(current => ({ ...current, [field]: value })); }
  // 기능 : 행 ID로 변경 대상을 찾아 삭제된 행이나 다른 행을 수정하지 않는다.
  function changeLine(id: string, field: keyof Omit<InvoiceLine, "id">, value: string) { cancelPending(); setIssues([]); setFailure(""); update(current => ({ ...current, items: current.items.map(line => line.id === id ? { ...line, [field]: value } : line) })); }
  // 기능 : 새 고유 편집 행을 추가하며 기존 합계와 항목 ID를 보존한다.
  function addLine() {
    cancelPending(); setIssues([]); setFailure("");
    const id = `line-${crypto.randomUUID()}`;
    update(current => current.items.length >= invoiceMaxLines ? current : { ...current, items: [...current.items, { id, description: "", quantity: "", unitPrice: "" }] });
    focusAfterRender(`${id}-description`);
  }
  // 기능 : 선택 행만 제거하고 다음 입력 또는 추가 버튼으로 초점을 복구한다.
  function removeLine(id: string) {
    cancelPending(); setIssues(current => current.filter(issue => !issue.field.startsWith(`${id}-`))); setFailure("");
    const index = draft.items.findIndex(line => line.id === id);
    const next = draft.items[index + 1] ?? draft.items[index - 1];
    update(current => ({ ...current, items: current.items.filter(line => line.id !== id) }));
    focusAfterRender(next ? `${next.id}-description` : "invoice-add-item", "invoice-add-item");
  }
  // 기능 : 완성된 항목 snapshot을 로컬 가입에 한 번만 전달하고 PDF 성공을 만들지 않는다.
  function submit(event: FormEvent<HTMLFormElement>) {
    // 1. 조합·중복 제출과 미완성 입력을 막고 첫 오류로 돌아간다.
    event.preventDefault(); if (composing.current || submitted.current || runtime.getSnapshot().revision !== state.revision) return;
    const found = validateInvoice(draft);
    // 이유 : number 입력의 불완전 지수처럼 DOM이 빈 문자열로 노출한 잘못된 편집도 인계하지 않는다.
    event.currentTarget.querySelectorAll<HTMLInputElement>('input[type="number"]').forEach(input => { if (input.validity.badInput && !found.some(issue => issue.field === input.id)) found.push({ field: input.id, message: "Enter a valid number." }); });
    setIssues(found); setFailure("");
    if (found.length) { document.getElementById(found[0]!.field === "items" ? draft.items[0] ? `${draft.items[0].id}-description` : "invoice-add-item" : found[0]!.field)?.focus(); return; }
    // 2. 지연 중 바뀔 수 있는 초안과 복귀 상태를 이 제출의 값으로 고정한다.
    submitted.current = true; setPending(true);
    const token = ++operation.current;
    const snapshot: InvoiceDraft = structuredClone({ ...draft, items: draft.items.filter(line => !isBlankLine(line)) });
    const returnTo = location.pathname + location.search + location.hash;
    const returnState: unknown = structuredClone(location.state);
    // 기능 : 취소되지 않은 제출만 성공시키고 일회 실패 뒤에는 같은 입력으로 재시도를 허용한다.
    function completeHandoff() {
      // 이유 : 문맥 변경 뒤 effect 정리가 아직 실행되지 않았어도 이전 제출을 소비하지 않는다.
      if (token !== operation.current || runtime.getSnapshot().revision !== state.revision) return;
      if (state.scenario === "write-error" && failedRevision.current !== state.revision) {
        if (document.activeElement?.id === "invoice-cancel-handoff") focusAfterRender("invoice-download");
        failedRevision.current = state.revision; submitted.current = false; setPending(false);
        setFailure("The preview could not continue. Your invoice is still here. Please try again."); return;
      }
      const publicIntentId = start("invoicegenerator", "/invoice-generator", false, { invoice: snapshot, returnTo, returnState });
      // 이유 : 즉시 뒤로가기가 가입 렌더를 건너뛰어 이전 제출 잠금을 남기지 않도록 이동을 먼저 반영한다.
      void navigate("/signup", { state: { publicIntentId }, flushSync: true });
    }
    // 3. 기존 목 지연만 예약하며 취소·문맥 변경은 이 실행을 무효화한다.
    timer.current = setTimeout(completeHandoff, state.scenario === "slow" ? 1500 : 80);
  }
  return { draft, totals: calculateInvoice(draft), issues, pending, failure, composing, changeField, changeLine, addLine, removeLine, submit, cancelHandoff };
}
