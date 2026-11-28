import { useRef } from "react";
import type { PreviewScope } from "@/features/preview";
import type { FormResponse } from "../model/form-types";
import { useFormStore } from "../data/form-context";
import { useFormMutation } from "./use-form-mutation";
// 기능 : 응답 삭제 요청 수명과 실제 원본 재조회를 담당한다.
export function useResponseDeletion(response: FormResponse, scope: PreviewScope, onDeleted: () => void) {
  const { store } = useFormStore(); const mutation = useFormMutation(); const intent = useRef(crypto.randomUUID());
  // 기능 : 삭제 결과를 같은 ID 조회로 확인한 뒤 목록 문맥으로 복귀한다.
  async function remove() { const result = await mutation.run(async signal => { await store.deleteResponse(scope, response.formId, response.id, intent.current, signal); if (store.response(scope, response.formId, response.id)) throw new Error("The response is still present. Please retry."); return true; }); if (result) onDeleted(); }
  return { ...mutation, remove };
}
