import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { SavedSetting } from "../model/invoice-types";
import { useInvoiceMutation } from "./use-invoice-mutation";
// 기능 : 설정 초안·저장 revision·실패 의도·IME 제출 경계를 폼 수명에 소유한다.
export function useInvoiceEditor<T>(initial: SavedSetting<T>, save: (input: SavedSetting<T>, intent: string, signal: AbortSignal) => Promise<SavedSetting<T>>, onSaved: (id: string) => void, onClose: () => void) {
  const [draft, setDraft] = useState(() => structuredClone(initial)); const mutation = useInvoiceMutation(); const composing = useRef(false); const intent = useRef(crypto.randomUUID());
  // 기능 : 편집값만 바꾸고 저장 ID와 revision은 보존한다.
  function edit(patch: Partial<T>) { if (!mutation.pending) setDraft(value => ({ ...value, values: { ...value.values, ...patch } })); }
  // 기능 : 제출 입력을 고정하고 성공한 경우에만 저장 revision과 제출 의도를 갱신한다.
  async function submit(event: FormEvent) { event.preventDefault(); if (composing.current) return; const result = await mutation.run(signal => save(structuredClone(draft), intent.current, signal)); if (result) { setDraft(result); intent.current = crypto.randomUUID(); onSaved(result.id); } }
  // 기능 : 조합 중 Enter는 네이티브 제출까지 차단한다.
  function keyDown(event: KeyboardEvent) { if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }
  // 기능 : 조합 시작을 기록한다.
  function compositionStart() { composing.current = true; }
  // 기능 : 조합 종료 뒤 정상 제출을 허용한다.
  function compositionEnd() { composing.current = false; }
  // 기능 : 취소는 요청과 미저장 입력을 폐기한다.
  function close() { mutation.cancel(); onClose(); }
  return { draft, edit, submit, close, pending: mutation.pending, error: mutation.error, formEvents: { onKeyDown: keyDown, onCompositionStart: compositionStart, onCompositionEnd: compositionEnd } };
}
