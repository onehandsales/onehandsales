import { useEffect, useRef, useState } from "react";
import type { PreviewScope } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import type { ExpenseFilters } from "../model/expense-filters";
import type { ExpenseExport } from "../model/expense-export";
import { useBookkeepingMutation } from "./use-bookkeeping-mutation";
import { useBookkeepingEntry } from "./use-bookkeeping-entry";

type Phase = "closed" | "generating" | "error" | "ready" | "preview";
type Attempt = { intent: string; filters: ExpenseFilters; phase: Phase; sequence: number; busy: boolean };
// 기능 : 방문·열기·요청 단계를 구분하여 고정 CSV 재시도와 메모리 열람을 조정한다.
export function useExpenseExport(scope: PreviewScope) {
  const { store } = useBookkeepingStore(); const entry = useBookkeepingEntry(); const mutation = useBookkeepingMutation(entry);
  const attempt = useRef<Attempt | null>(null), life = useRef(0), composing = useRef(false), timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cycle = life.current, target = attempt.current, sequence = target?.sequence;
  const [phase, setPhase] = useState<Phase>("closed"), [result, setResult] = useState<ExpenseExport | null>(null);
  // 기능 : 실제 방문과 열기가 현재인 제어만 허용한다.
  function current() { return entry.isCurrent() && cycle === life.current && target === attempt.current; }
  // 기능 : 같은 열기 안에서도 이전 요청 단계의 Retry·Download를 거부한다.
  function actionable(expected: Phase[]) { return current() && !!target && !target.busy && !composing.current && sequence === target.sequence && expected.includes(target.phase); }
  // 기능 : 현재 요청의 완료만 적용하며 정상 원본 publish는 준비 snapshot을 폐기하지 않는다.
  function owns(value: Attempt) { return entry.isCurrent() && attempt.current === value; }
  // 기능 : 조합 종료 예약과 잠금을 닫기·이탈에서 정리한다.
  function clearComposition() { if (timer.current !== null) clearTimeout(timer.current); timer.current = null; composing.current = false; }
  // 기능 : 이탈·StrictMode 정리는 진행 요청의 UI 참조와 조합 예약을 폐기한다.
  useEffect(function lifetime() { return function dispose() { attempt.current = null; clearComposition(); }; }, [entry]);
  // 기능 : 현재 조합 시작은 이전 종료 예약을 폐기한다.
  function compositionStart() { if (!current() || !target) return; clearComposition(); composing.current = true; }
  // 기능 : 조합 종료 직후 암묵 실행을 한 구간 막고 현재 열기에만 잠금을 해제한다.
  function compositionEnd() { if (!current() || !target) return; clearComposition(); composing.current = true; timer.current = setTimeout(function release() { timer.current = null; if (owns(target)) composing.current = false; }, 0); }
  // 기능 : 229 Enter 뒤의 클릭도 조합 종료와 동일한 잠금으로 차단한다.
  function blockComposition() { if (!current() || !target) return; if (!composing.current) compositionEnd(); }
  // 기능 : 최초 조건과 저장소 snapshot을 유지한 생성의 결과만 현재 요청에 반영한다.
  async function prepare(value: Attempt) {
    value.busy = true; value.sequence++; value.phase = "generating"; setPhase("generating");
    const saved = await mutation.run(signal => store.prepareExpenseExport(scope, value.filters, value.intent, signal));
    if (!owns(value)) return;
    value.busy = false; value.phase = saved ? "ready" : "error"; if (saved) setResult(saved); setPhase(value.phase);
  }
  // 기능 : 실제 실패한 생성만 재시도하고 수락 여부를 초점 소유자에 반환한다.
  function generate() { if (!actionable(["error"]) || !target) return false; void prepare(target); return true; }
  // 기능 : 현재 닫힌 진입점만 독립 의도와 확정 필터를 만들어 생성한다.
  function open(filters: ExpenseFilters) { if (!current() || attempt.current || composing.current) return false; const value: Attempt = { intent: crypto.randomUUID(), filters: structuredClone(filters), phase: "generating", sequence: 0, busy: false }; life.current++; attempt.current = value; setResult(null); void prepare(value); return true; }
  // 기능 : 동일 준비 ID의 메모리 내용만 재조회하고 실패해도 생성 결과는 유지한다.
  async function inspect() {
    if (!actionable(["ready", "preview"]) || !target || !result) return;
    target.busy = true; target.sequence++;
    const value = await mutation.run(signal => store.readExpenseExport(scope, target.intent, signal));
    if (!owns(target)) return;
    target.busy = false; if (value) { target.phase = "preview"; setResult(value); setPhase("preview"); }
  }
  // 기능 : 현재 열기만 닫고 이전 Close가 새 요청·초점·오류에 적용되지 않게 한다.
  function close() { if (!current() || !target) return; life.current++; attempt.current = null; clearComposition(); mutation.cancel(); setPhase("closed"); setResult(null); }
  return { phase, result, pending: mutation.pending, error: mutation.error, composing, compositionStart, compositionEnd, blockComposition, current, open, generate, inspect, close };
}
