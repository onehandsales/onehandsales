import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { usePublicExperience } from "@/features/public-web";
import { useInvoiceDraftStore } from "../data/invoice-context";
import { calculateInvoice, invoiceMaxLines, isBlankLine, validateInvoice } from "../model/invoice-draft";
import type { InvoiceDraft, InvoiceIssue, InvoiceLine } from "../model/invoice-draft";

type TextField = Exclude<keyof InvoiceDraft, "id" | "items" | "logo">;

export const invoiceLogoTypes = ["image/png", "image/jpeg", "image/webp", "image/gif"];

// 기능 : 초안 편집·항목·검증과 취소 가능한 로컬 가입 인계를 조정한다.
export function useInvoiceGenerator() {
  const { draft, update } = useInvoiceDraftStore();
  const { state, runtime } = usePreviewEnvironment();
  const { start } = usePublicExperience();
  const navigate = useNavigate();
  const location = useLocation();
  const [issues, setIssues] = useState<InvoiceIssue[]>([]);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState(false);
  const [preview, setPreview] = useState<InvoiceDraft | null>(null);
  const [logoError, setLogoError] = useState<"logoInvalid" | "logoRead" | null>(null);
  const [readingLogo, setReadingLogo] = useState(false);
  const logoOperation = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const operation = useRef(0);
  const submitted = useRef(false);
  const composing = useRef(false);
  const failedRevision = useRef<number | null>(null);
  const focusRequest = useRef<{ id: string; fallbackId?: string; previous: Element | null; key: string; revision: number } | null>(null);
  // 기능 : 문맥·라우트 이탈 뒤 늦은 완료가 다른 화면을 가입으로 바꾸지 못하게 한다.
  useEffect(function registerHandoffLifetime() {
    setPending(false);
    setIssues([]);
    setFailure(false);
    setPreview(null);
    setLogoError(null);
    setReadingLogo(false);
    composing.current = false;
    // 기능 : 이전 실행의 타이머·초점 요청·제출 잠금을 폐기한다.
    return function clearHandoffLifetime() {
      logoOperation.current += 1;
      operation.current += 1;
      if (timer.current) clearTimeout(timer.current);
      focusRequest.current = null;
      submitted.current = false;
    };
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
  // 기능 : 수정한 입력의 이전 오류만 지우면서 다른 필드의 검증 결과를 보존한다.
  function changeField(field: TextField, value: string, inputId?: string) {
    cancelPending();
    if (inputId) setIssues(current => current.filter(issue => issue.field !== inputId));
    setFailure(false);
    update(current => ({ ...current, [field]: value }));
  }
  // 기능 : 같은 행의 편집값만 반영하고 다른 항목의 검증 결과를 보존한다.
  function changeLine(id: string, field: keyof Omit<InvoiceLine, "id">, value: string) {
    cancelPending();
    setIssues(current => current.filter(issue => issue.field !== `${id}-${field}` && !(issue.field === "items" && value.trim())));
    setFailure(false);
    update(current => ({ ...current, items: current.items.map(line => line.id === id ? { ...line, [field]: value } : line) }));
  }
  // 기능 : 새 고유 편집 행을 추가하며 기존 합계와 항목 ID를 보존한다.
  function addLine() {
    cancelPending(); setIssues([]); setFailure(false);
    const id = `line-${crypto.randomUUID()}`;
    update(current => current.items.length >= invoiceMaxLines ? current : { ...current, items: [...current.items, { id, description: "", quantity: "", unitPrice: "" }] });
    focusAfterRender(`${id}-description`);
  }
  // 기능 : 선택 행만 제거하고 다음 입력 또는 추가 버튼으로 초점을 복구한다.
  function removeLine(id: string) {
    cancelPending(); setIssues(current => current.filter(issue => !issue.field.startsWith(`${id}-`))); setFailure(false);
    const index = draft.items.findIndex(line => line.id === id);
    const next = draft.items[index + 1] ?? draft.items[index - 1];
    update(current => ({ ...current, items: current.items.filter(line => line.id !== id) }));
    focusAfterRender(next ? `${next.id}-description` : "invoice-add-item", "invoice-add-item");
  }
  // 기능 : 로컬 이미지 읽기 중 새 선택·삭제·문맥 변경이 일어나면 이전 이미지 결과를 폐기한다.
  async function changeLogo(file?: File) {
    const token = ++logoOperation.current;
    setLogoError(null);
    setReadingLogo(false);
    cancelPending();
    if (!file) {
      update(current => ({ ...current, logo: undefined }));
      focusAfterRender("invoice-logo");
      return;
    }
    if (!invoiceLogoTypes.includes(file.type) || file.size > 2 * 1024 * 1024) {
      setLogoError("logoInvalid");
      return;
    }
    setReadingLogo(true);
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (token === logoOperation.current && runtime.getSnapshot().revision === state.revision) {
        update(current => ({ ...current, logo: file }));
      }
    } catch {
      if (token === logoOperation.current) setLogoError("logoRead");
    } finally {
      URL.revokeObjectURL(url);
      if (token === logoOperation.current) setReadingLogo(false);
    }
  }
  // 기능 : 미리보기와 가입이 같은 검증·초안 복제 경로를 사용하도록 한다.
  function prepareSnapshot(element: HTMLFormElement) {
    if (composing.current || readingLogo || submitted.current || runtime.getSnapshot().revision !== state.revision) return null;
    const found = validateInvoice(draft);
    // 이유 : number 입력의 불완전 지수처럼 DOM에서 빈 문자열이 된 수치도 검출한다.
    element.querySelectorAll<HTMLInputElement>('input[type="number"]').forEach(input => {
      if (input.validity.badInput && !found.some(issue => issue.field === input.id)) found.push({ field: input.id, code: "errorNumber" });
    });
    setIssues(found);
    setFailure(false);
    const first = found[0];
    if (first) {
      focusAfterRender(first.field === "items" && draft.items[0] ? `${draft.items[0].id}-description` : first.field, "invoice-add-item");
      return null;
    }
    return structuredClone({ ...draft, items: draft.items.filter(line => !isBlankLine(line)) });
  }
  // 기능 : 완성된 항목을 로컬 가입에 한 번만 전달한다.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // 1. 유효한 입력을 현재 제출의 초안으로 고정한다.
    const validated = prepareSnapshot(event.currentTarget);
    if (!validated) return;
    const snapshot: InvoiceDraft = validated;
    submitted.current = true;
    setPending(true);
    const token = ++operation.current;
    // 2. 가입 후 재진입에 필요한 전체 주소와 이력 상태를 보존한다.
    const returnTo = location.pathname + location.search + location.hash;
    const returnState: unknown = structuredClone(location.state);
    // 기능 : 취소되지 않은 제출만 성공시키고 일회 실패 뒤에는 같은 입력으로 재시도를 허용한다.
    function completeHandoff() {
      // 이유 : 문맥 변경 뒤 effect 정리가 아직 실행되지 않았어도 이전 제출을 소비하지 않는다.
      if (token !== operation.current || runtime.getSnapshot().revision !== state.revision) return;
      if (state.scenario === "write-error" && failedRevision.current !== state.revision) {
        if (document.activeElement?.id === "invoice-cancel-handoff") focusAfterRender("invoice-download");
        failedRevision.current = state.revision; submitted.current = false; setPending(false);
        setFailure(true); return;
      }
      const publicIntentId = start("invoicegenerator", "/invoice-generator", false, { invoice: snapshot, returnTo, returnState });
      // 이유 : 즉시 뒤로가기가 가입 렌더를 건너뛰어 이전 제출 잠금을 남기지 않도록 이동을 먼저 반영한다.
      void navigate("/signup", { state: { publicIntentId }, flushSync: true });
    }
    // 3. 기존 목 지연만 예약하며 취소·문맥 변경은 이 실행을 무효화한다.
    timer.current = setTimeout(completeHandoff, state.scenario === "slow" ? 1500 : 80);
  }
  // 기능 : 검증이 끝난 현재 초안을 읽기 모달에 연다.
  function openPreview(element: HTMLFormElement) {
    const snapshot = prepareSnapshot(element);
    if (snapshot) setPreview(snapshot);
  }
  // 기능 : 미리보기만 닫고 편집 초안을 유지한다.
  function closePreview() { setPreview(null); }
  return {
    draft, preview, logoError, readingLogo, changeLogo, openPreview, closePreview,
    totals: calculateInvoice(draft), issues, pending, failure, composing, changeField, changeLine, addLine, removeLine, submit, cancelHandoff };
}
