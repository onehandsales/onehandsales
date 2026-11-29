import { useRef, useState } from "react";
import type { PreviewScope } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import { useBookkeepingMutation } from "./use-bookkeeping-mutation";
// 기능 : 개인 비용 설정의 최초 의도·실패·저장 후 재조회를 UI와 분리한다.
export function usePersonalPreference(scope: PreviewScope) {
  const { store } = useBookkeepingStore(); const mutation = useBookkeepingMutation(); const attempt = useRef<{ id: string; value: boolean } | null>(null); const [saved, setSaved] = useState("");
  // 기능 : 같은 최초 토글을 재시도하고 실제 재조회 전에는 추가 조작을 차단한다.
  async function toggle(value: boolean) { setSaved(""); attempt.current ??= { id: crypto.randomUUID(), value }; const first = attempt.current; const result = await mutation.run(async signal => { await store.setIncludePersonal(scope, first.value, first.id, signal); return store.read(scope, signal); }); if (result) { attempt.current = null; setSaved("Personal expense preference saved locally."); } }
  // 기능 : 실패한 요청의 최초 값으로만 재시도한다.
  async function retry() { if (attempt.current) await toggle(attempt.current.value); }
  // 기능 : 실패 의도를 폐기하고 현재 저장값을 그대로 유지한다.
  function cancel() { mutation.cancel(); attempt.current = null; setSaved(""); }
  return { mutation, saved, toggle, retry, cancel, locked: !!attempt.current };
}
