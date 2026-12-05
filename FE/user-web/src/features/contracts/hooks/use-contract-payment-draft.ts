import { useRef, useState } from "react";
import { initialContractPayment } from "../model/contract-payment";
import { copyContractBasics } from "../model/contract-basics";
import type { Contract, ContractBasics, ContractPaymentDraft } from "../model/contract-types";

// 기능 : 지급 입력을 동기로 합치고 같은 제출 의도와 확정된 생성 결과를 분리한다.
export function useContractPaymentDraft(editable: () => boolean) {
  const [payment, render] = useState(initialContractPayment); const latest = useRef(payment);
  const intent = useRef<{ id: string; basics: ContractBasics; payment: ContractPaymentDraft } | null>(null);
  const committed = useRef<Contract | null>(null);
  // 기능 : 현재 단계의 입력만 합치고 수정한 실패 입력은 새로운 제출 의도로 처리한다.
  function change(update: (value: ContractPaymentDraft) => ContractPaymentDraft) {
    if (!editable() || committed.current) return;
    latest.current = update(latest.current); intent.current = null; render(latest.current);
  }
  // 기능 : 최초 유효 제출의 첨부 메타데이터와 전체 지급 입력을 독립 복사한다.
  function snapshot(basics: ContractBasics) {
    if (!intent.current) intent.current = { id: crypto.randomUUID(), basics: copyContractBasics(basics), payment: { ...latest.current } };
    return intent.current;
  }
  // 기능 : 이전 단계의 수정 가능성을 열 때 실패 의도를 종료한다.
  function resetIntent() { intent.current = null; }
  return { payment, latest, change, snapshot, resetIntent, committed };
}
