import { useState } from "react";
import type { PreviewScope } from "@/features/preview";
import { useSchedulingStore } from "../data/scheduling-context";
import { useSchedulingMutation } from "./use-scheduling-mutation";
import type { ConnectionInput } from "../model/scheduling-types";
// 기능 : 제공자·동의 초안과 연결 결과를 분리하고 최초 계정으로만 실패 재시도한다.
export function useCalendarConnection(scope: PreviewScope, onConnected: () => void, onClose: () => void) {
  const { store } = useSchedulingStore(); const mutation = useSchedulingMutation();
  const [provider, setProvider] = useState(""); const [consent, setConsent] = useState(false);
  const [accountId, setAccountId] = useState<ConnectionInput["accountId"]>("sample-primary");
  const [intent] = useState(() => crypto.randomUUID()); const [attempted, setAttempted] = useState(false);
  // 기능 : 지원 제공자의 동의 단계로 이동하며 기존 동의 초안을 폐기한다.
  function chooseProvider(value: string) { setProvider(value); setConsent(false); }
  // 기능 : 로컬 연결 성공을 저장 결과로 확인한 후 후속 화면에 전달한다.
  async function submit() { if (provider !== "Google" || !consent) return; setAttempted(true); const result = await mutation.run(signal => store.linkCalendar(scope, { provider: "google", consent, accountId }, intent, signal)); if (result) onConnected(); }
  // 기능 : 닫을 때 진행 연결을 취소하고 미저장 동의 초안을 폐기한다.
  function close() { mutation.cancel(); onClose(); }
  return { provider, chooseProvider, consent, setConsent, accountId, setAccountId, attempted, submit, close, pending: mutation.pending, error: mutation.error };
}
