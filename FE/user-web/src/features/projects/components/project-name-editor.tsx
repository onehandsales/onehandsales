import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useId, useRef, useState } from "react";
import { Pencil, X } from "lucide-react";
import { useProjects } from "../hooks/use-projects";
import { useProjectAction } from "../hooks/use-project-action";
import type { ProjectView } from "../model/project-types";
import { projectTitle } from "../model/project-settings";
// 기능 : 제목 초안만 명시적으로 저장하고 취소·이탈·충돌 시 과거 이름과 생성 이력을 보존한다.
export function ProjectNameEditor({ project, onSaved }: { project: ProjectView; onSaved: () => void }) {
  const { t, locale } = useLocale();
  const phase = useRef(0); const active = useRef(false); const renderedPhase = phase.current;
  // 기능 : 닫거나 다시 연 편집의 이전 입력·제출·완료를 거부한다.
  function isEditing() { return active.current && phase.current === renderedPhase; }
  const [draft, setDraft] = useState<{ name: string; revision: number } | null>(null); const action = useProjectAction(isEditing); const query = useProjects(); const input = useRef<HTMLInputElement>(null); const trigger = useRef<HTMLButtonElement>(null); const composing = useRef(false); const composition = useRef(0); const form = useRef<HTMLFormElement>(null); const restore = useRef(false); const editing = !!draft;
  const [issue, setIssue] = useState(""); const errorId = useId(); const error = issue || action.error; const focusedPhase = useRef(-1);
  const isCurrent = action.isCurrent;
  // 기능 : 방문이 바뀌면 이전 조합·초점 의도를 폐기한다.
  useEffect(function resetEntry() { composing.current = false; composition.current++; restore.current = false; }, [action.key]);
  // 기능 : 편집 진입과 종료의 초점을 처리하되 이미 선택한 외부 초점은 보존한다.
  useEffect(function focusEditor() { if (!isCurrent()) return; if (editing && focusedPhase.current !== renderedPhase) { focusedPhase.current = renderedPhase; input.current?.focus(); input.current?.select(); } else if (!editing && restore.current) { restore.current = false; if (document.activeElement === document.body) trigger.current?.focus(); } }, [editing, renderedPhase, action.key, isCurrent]);
  // 기능 : 저장 실패는 편집이 가진 초점만 활성 입력으로 돌려준다.
  useEffect(function focusFailure() { if (action.error && !action.pending && isCurrent() && (document.activeElement === document.body || form.current?.contains(document.activeElement))) input.current?.focus(); }, [action.error, action.pending, isCurrent]);
  // 기능 : 조합 시작을 새 번호로 구분한다.
  function startComposition() { if (!isCurrent() || !isEditing()) return; composition.current++; composing.current = true; }
  // 기능 : 같은 틱의 Enter와 이전 종료가 다음 조합을 제출하지 못하게 한다.
  function endComposition() { const ticket = composition.current; queueMicrotask(() => { if (isCurrent() && isEditing() && ticket === composition.current) composing.current = false; }); }
  // 기능 : 저장 직후 재진입에도 지연된 조회 대신 현재 원본으로 새 초안을 시작한다.
  function begin() { if (!isCurrent() || active.current) return; action.stop(); phase.current++; active.current = true; composing.current = false; setIssue(""); const saved = query.store.current(query.scope, project.id) ?? project; setDraft({ name: saved.name, revision: saved.revision }); }
  // 기능 : 미저장 제목과 늦은 저장을 함께 취소한다.
  function cancel() { if (!isCurrent() || !isEditing()) return; action.stop(); finish(); setIssue(""); }
  // 기능 : 현재 편집만 닫고 제거되는 제어가 가진 초점의 복귀를 예약한다.
  function finish() { restore.current = document.activeElement === document.body || !!form.current?.contains(document.activeElement); active.current = false; phase.current++; composition.current++; composing.current = false; setDraft(null); }
  // 기능 : 현재 편집 초안만 수정하고 저장 원본은 유지한다.
  function change(name: string) { if (!isCurrent() || !isEditing() || action.pending || !draft) return; setIssue(""); setDraft({ ...draft, name }); }
  // 기능 : 편집 시작 revision으로 저장해 다른 변경을 조용히 덮지 않는다.
  async function save() { if (!draft || action.pending || composing.current || !isCurrent() || !isEditing()) return; try { projectTitle(draft.name); } catch (reason) { setIssue((reason as Error).message); input.current?.focus(); return; } setIssue(""); if (await action.run({ type: "rename", projectId: project.id, revision: draft.revision, name: draft.name })) { finish(); onSaved(); } }
  return draft ? <form ref={form} className="project-name-editor" noValidate onSubmit={event => { event.preventDefault(); void save(); }} onCompositionStart={startComposition} onCompositionEnd={endComposition} onKeyDown={event => { if ((event.key === "Enter" || event.key === "Escape") && (event.nativeEvent.isComposing || composing.current || event.keyCode === 229)) { event.preventDefault(); return; } if (event.key === "Escape") { event.preventDefault(); cancel(); } }}><input ref={input} aria-label={t({ key: "projectDetail.name" })} aria-invalid={!!error || undefined} aria-describedby={error ? errorId : undefined} value={draft.name} maxLength={200} disabled={action.pending} onChange={event => change(event.currentTarget.value)} /><button className="client-primary" disabled={action.pending}>{t({ key: "common.save" })}</button><button type="button" className="project-name-cancel project-edit-cancel" aria-label={t({ key: "projectDetail.cancelName" })} onClick={cancel}><X size={16} /></button>{action.pending && <span role="status">{t({ key: "projectDetail.savingName" })}</span>}{error && <p id={errorId} className="client-error" role="alert">{issue ? t({ key: "project.titleError" }) : locale === "en" ? error : t({ key: "common.errorMessage" })}{!issue && <> {t({ key: "projectDetail.nameConflict" })}</>}</p>}</form> : <><h1>{project.name}</h1><button ref={trigger} aria-label={t({ key: "projectDetail.editName" })} onClick={begin}><Pencil size={15} /></button></>;
}
