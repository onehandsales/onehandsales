import { useRef, useState } from "react";
import type { PreviewScope } from "@/features/preview";
import { useFormStore } from "../data/form-context";
import { settingsIssue } from "../model/form-settings";
import type { FormSettings, WorkspaceForm } from "../model/form-types";
import { copySettings } from "../model/form-values";
import { useFormMutation } from "./use-form-mutation";
// 기능 : 설정 초안과 저장 설정의 수명을 콘텐츠 초안·게시 snapshot과 분리한다.
export function useFormSettings(row: WorkspaceForm, scope: PreviewScope) {
  const { store } = useFormStore(); const mutation = useFormMutation(); const [draft, setDraft] = useState(() => copySettings(row.settings)); const [revision, setRevision] = useState(row.settingsRevision); const [dirty, setDirty] = useState(false); const [validation, setValidation] = useState(""); const [message, setMessage] = useState(""); const [resetKey, setResetKey] = useState(0); const intent = useRef(crypto.randomUUID()); const composing = useRef(false);
  // 기능 : 한 설정의 변경이 다른 설정 초안을 초기화하지 않게 한다.
  function change(value: FormSettings) { if (mutation.pending) return; setDraft(value); setDirty(true); setValidation(""); setMessage(""); intent.current = crypto.randomUUID(); }
  // 기능 : 취소 시 진행 요청과 해당 설정 초안만 제거한다.
  function cancel() { mutation.cancel(); const saved = store.current(scope, row.id); if (saved) { setDraft(copySettings(saved.settings)); setRevision(saved.settingsRevision); } setDirty(false); setValidation(""); setMessage(""); setResetKey(value => value + 1); intent.current = crypto.randomUUID(); }
  // 기능 : 유효한 설정을 한 번 저장하고 같은 ID 재조회로 결과를 확인한다.
  async function save() { if (composing.current || mutation.pending || !dirty) return; const issue = settingsIssue(draft); setValidation(issue); if (issue) return; const saved = await mutation.run(signal => store.saveSettings(scope, row.id, draft, revision, intent.current, signal)); if (!saved || store.current(scope, row.id)?.settingsRevision !== saved.settingsRevision) return; setDraft(copySettings(saved.settings)); setRevision(saved.settingsRevision); setDirty(false); setMessage("Settings saved"); }
  return { draft, dirty, change, cancel, save, composing, pending: mutation.pending, error: validation || mutation.error, message, resetKey };
}
