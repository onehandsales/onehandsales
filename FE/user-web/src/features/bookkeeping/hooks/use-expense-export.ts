import { useEffect, useRef, useState } from "react";
import type { PreviewScope } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import type { ExpenseFilters } from "../model/expense-filters";
import type { ExpenseExport } from "../model/expense-export";
import { useBookkeepingMutation } from "./use-bookkeeping-mutation";

// 기능 : 내보내기 진입·고정 재시도·메모리 열람과 이탈 시 취소를 조정한다.
export function useExpenseExport(scope: PreviewScope) {
  const { store } = useBookkeepingStore(); const mutation = useBookkeepingMutation();
  const attempt = useRef<{ intent: string; filters: ExpenseFilters } | null>(null); const composing = useRef(false);
  const busy = useRef(false);
  // 기능 : 이력·접근 문맥 교체 후 이전 결과가 모달을 다시 열지 못하게 한다.
  useEffect(function clearOnUnmount() { return () => { attempt.current = null; busy.current = false; }; }, []);
  const [phase, setPhase] = useState<"closed" | "generating" | "error" | "ready" | "preview">("closed"); const [result, setResult] = useState<ExpenseExport | null>(null);
  // 기능 : 같은 요청의 생성 실패만 재시도하며 닫힌 뒤 완료된 결과는 화면에 적용하지 않는다.
  async function generate() {
    const target = attempt.current; if (!target || busy.current || composing.current) return;
    busy.current = true; setPhase("generating");
    const value = await mutation.run(signal => store.prepareExpenseExport(scope, target.filters, target.intent, signal));
    if (attempt.current !== target) return;
    busy.current = false;
    if (value) { setResult(value); setPhase("ready"); } else setPhase("error");
  }
  // 기능 : 사용자 진입마다 독립 요청을 만들고 전달받은 확정 필터만 고정한다.
  function open(filters: ExpenseFilters) {
    if (attempt.current || composing.current) return;
    attempt.current = { intent: crypto.randomUUID(), filters: structuredClone(filters) }; setResult(null); void generate();
  }
  // 기능 : Download는 준비된 CSV를 메모리에서 재조회하여 읽기 전용 표시하고 파일을 쓰지 않는다.
  async function inspect() {
    const target = attempt.current; if (!target || busy.current || composing.current || !result) return;
    busy.current = true;
    const value = await mutation.run(signal => store.readExpenseExport(scope, target.intent, signal));
    if (attempt.current === target) busy.current = false;
    if (attempt.current === target && value) { setResult(value); setPhase("preview"); }
  }
  // 기능 : 닫기는 진행 요청과 초안을 폐기하며 거래나 이미 준비된 결과를 수정하지 않는다.
  function close() { attempt.current = null; busy.current = false; composing.current = false; mutation.cancel(); setPhase("closed"); setResult(null); }
  return { phase, result, pending: mutation.pending, error: mutation.error, composing, open, generate, inspect, close };
}
