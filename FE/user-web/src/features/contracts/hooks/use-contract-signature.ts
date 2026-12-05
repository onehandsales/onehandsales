import { useEffect, useRef, useState } from "react";
import type { Contract } from "../model/contract-types";
import { useContracts } from "./use-contracts";
import { useContractMutation } from "./use-contract-mutation";
import { useContractComposition } from "./use-contract-composition";

// 기능 : 서명 이름 초안과 최초 유효 의도·확정 결과를 분리해 현재 열기의 저장만 허용한다.
export function useContractSignature(row: Contract, onClose: () => void, onDone: () => void) {
  const query = useContracts(); const mutation = useContractMutation();
  const [target] = useState(() => ({ id: row.id, revision: row.revision }));
  const [name, setName] = useState(""); const latest = useRef("");
  const intent = useRef<{ id: string; name: string } | null>(null); const committed = useRef(false);
  const [invalid, setInvalid] = useState(""); const input = useRef<HTMLInputElement>(null);
  const error = useRef<HTMLParagraphElement>(null); const owner = useRef<Element | null>(null);
  const composition = useContractComposition(query.entry.key, mutation.current);
  // 기능 : 실제 조회·작성자 권한과 요청 잠금을 입력과 제출 직전에 함께 확인한다.
  function editable() { return mutation.current() && !mutation.locked() && !committed.current && query.isCurrent() && !query.isError && !query.isFetching && query.editable && row.status === "Drafted" && row.authorId === query.scope.actorId; }
  // 기능 : 마지막 이름은 렌더 전에 보존하고 실패 입력 변경은 새로운 서명 의도로 구분한다.
  function change(value: string) { if (!editable()) return; if (latest.current !== value) intent.current = null; latest.current = value; setName(value); setInvalid(""); }
  // 기능 : 현재 열기만 취소하고 React 정리 전 이전 입력과 확정을 차단한다.
  function close() { if (mutation.close()) onClose(); }
  // 기능 : 첫 유효 이름 snapshot만 저장하고 확정 뒤 조회 실패가 서명을 재실행하지 않게 한다.
  async function confirm() {
    if (!editable() || composition.blocked()) return;
    const value = latest.current.trim(); owner.current = document.activeElement;
    if (!value || value.length > 200) { setInvalid("Enter a signature name of 1–200 characters."); input.current?.focus(); return; }
    setInvalid(""); intent.current ??= { id: crypto.randomUUID(), name: value }; const snapshot = intent.current;
    const result = await mutation.run(async signal => { const saved = await query.store.sign(query.scope, target.id, target.revision, snapshot.name, snapshot.id, signal); committed.current = true; return saved; });
    if (result) onDone();
  }
  // 기능 : 실패 안내는 제출 초점을 소유할 때만 이동하고 외부로 옮긴 초점을 보존한다.
  useEffect(function focusFailure() {
    if (mutation.error && mutation.current() && (document.activeElement === owner.current || document.activeElement === document.body)) error.current?.focus();
  }, [mutation]);
  return { name, change, close, confirm, composition, input, error, invalid, message: invalid || mutation.error, pending: mutation.pending, ready: editable() };
}
