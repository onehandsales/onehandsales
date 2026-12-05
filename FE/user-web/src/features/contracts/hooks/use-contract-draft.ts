import { useRef, useState } from "react";
import type { ContractBasics, ContractData } from "../model/contract-types";
import { initialContractBasics } from "../model/contract-basics";
import { useContractMutation } from "./use-contract-mutation";

// 기능 : 계약 단계별 방문과 동기 초안을 분리해 연속 입력·이전 단계 이벤트를 격리한다.
export function useContractDraft(data: ContractData, projectId: string, ready: () => boolean) {
  const [draft, renderDraft] = useState(() => initialContractBasics(data, projectId));
  const latest = useRef(draft); const stage = useRef({ step: 0, epoch: 0 });
  const [view, renderStage] = useState(stage.current); const mutation = useContractMutation();
  // 기능 : 같은 단계 번호라도 이전 방문의 제어는 재사용하지 않는다.
  function current() { return mutation.current() && stage.current === view; }
  // 기능 : 현재 조회와 요청 잠금까지 확인한 입력만 허용한다.
  function editable() { return current() && !mutation.locked() && ready(); }
  // 기능 : 변경 함수는 최신 전체 입력을 기준으로 즉시 합친다.
  function change(update: (value: ContractBasics) => ContractBasics) { if (!editable()) return; latest.current = update(latest.current); renderDraft(latest.current); }
  // 기능 : 단계 이동은 동기 세대를 교체해 같은 렌더의 반복 이동을 막는다.
  function move(step: number) { if (!editable() || step < 0 || step > 4) return false; stage.current = { step, epoch: view.epoch + 1 }; renderStage(stage.current); return true; }
  return { draft, latest, step: view.step, stageKey: view.epoch, current, editable, change, move, mutation };
}
