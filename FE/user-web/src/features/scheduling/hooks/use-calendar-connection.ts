import { useRef, useState, type KeyboardEvent } from "react";
import type { PreviewScope } from "@/features/preview";
import { useSchedulingStore } from "../data/scheduling-context";
import { useSchedulingMutation } from "./use-scheduling-mutation";
import { useSchedulingComposition } from "./use-scheduling-composition";
import type { ConnectionInput } from "../model/scheduling-types";
// 기능 : 연결 입력을 동기 보관하고 첫 유효 의도·현재 모달에서만 연결 결과를 전달한다.
export function useCalendarConnection(scope: PreviewScope, onConnected: () => void, onClose: () => void, canWrite: () => boolean) {
  const { store } = useSchedulingStore(); const mutation = useSchedulingMutation();
  const [draft, setDraft] = useState({ provider: "", consent: false, accountId: "sample-primary" as ConnectionInput["accountId"] }); const latest = useRef(draft);
  const closed = useRef(false); const intent = useRef<{ id: string; input: ConnectionInput } | null>(null); const [attempted, setAttempted] = useState(false);
  // 기능 : 이미 닫힌 모달과 실제 방문이 달라진 제어를 거부한다.
  function current() { return !closed.current && mutation.isCurrent(); }
  const composition = useSchedulingComposition(mutation.entry.key, current);
  // 기능 : 제출 전 최신 계정·동의를 보관하고 첫 요청 이후의 입력 교체를 막는다.
  function update(value: Partial<typeof draft>) { if (!current() || !canWrite() || intent.current || mutation.isBusy()) return; latest.current = { ...latest.current, ...value }; setDraft(latest.current); }
  // 기능 : 이전 제공자 화면의 중복 선택으로 새 동의를 초기화하지 않는다.
  function chooseProvider(value: string) { if (latest.current.provider !== draft.provider) return; update({provider: value, consent: false}); }
  // 기능 : 최초 유효 snapshot으로만 연결하고 확정 결과는 재실행 없이 부모 조회로 전달한다.
  async function submit() {
    if (!current() || !canWrite() || composition.blocked() || mutation.isBusy()) return;
    const value = latest.current; if (value.provider !== "Google" || !value.consent) return;
    intent.current ??= { id: crypto.randomUUID(), input: { provider: "google", consent: value.consent, accountId: value.accountId } }; const target = intent.current; setAttempted(true);
    const result = await mutation.run(signal => store.linkCalendar(scope, target.input, target.id, signal));
    if (result && current()) { closed.current = true; onConnected(); }
  }
  // 기능 : 현재 모달의 닫기만 요청·조합을 폐기하며 저장된 연결은 보존한다.
  function close() { if (!current()) return; mutation.cancel(); composition.clear(); closed.current = true; onClose(); }
  // 기능 : 조합 종료 직후 Enter와 keyCode229를 연결 확정으로 전달하지 않는다.
  function keyDown(event: KeyboardEvent) { if (event.key === "Enter" && (event.nativeEvent.isComposing || event.keyCode === 229 || composition.blocked())) { event.preventDefault(); event.stopPropagation(); composition.confirm(); } }
  return { ...draft, chooseProvider, setConsent: (consent: boolean) => update({consent}), setAccountId: (accountId: ConnectionInput["accountId"]) => update({accountId}), attempted, submit, close, current, canRestoreFocus: mutation.isCurrent, keyDown, composition, pending: mutation.pending, error: mutation.error };
}
