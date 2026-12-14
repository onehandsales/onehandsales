import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useId, useRef, useState } from "react";
import { useProjectAction } from "../hooks/use-project-action";
import { useProjects } from "../hooks/use-projects";
import { projectSettingsDraft, ProjectSettingsError, validateProjectSettings } from "../model/project-settings";
import type { ProjectSettingsDraft } from "../model/project-settings";
import type { ProjectView } from "../model/project-types";
import { ProjectDateField } from "./project-date-field";
// 기능 : 프로젝트 설정 전체를 독립 초안으로 편집하고 명시적 저장·취소·충돌 복구를 연결한다.
export function ProjectSettingsForm({ project, onSaved, onCancel }: { project: ProjectView; onSaved: () => void; onCancel: () => void }) {
  const { t, locale } = useLocale();
  const closed = useRef(false); const phase = useRef(0); const renderedPhase = phase.current; const reloadFocus = useRef(false);
  // 기능 : 취소·최신 값 다시 읽기 전의 제출과 입력을 거부한다.
  function isActive() { return !closed.current && phase.current === renderedPhase; }
  const query = useProjects(); const [initial] = useState(() => query.store.current(query.scope, project.id) ?? project); const [draft, setDraft] = useState(() => projectSettingsDraft(initial)); const [revision, setRevision] = useState(initial.revision); const action = useProjectAction(isActive); const composing = useRef(false); const composition = useRef(0); const form = useRef<HTMLFormElement>(null); const errorBox = useRef<HTMLDivElement>(null); const errorId = useId(); const [issue, setIssue] = useState<ProjectSettingsError | null>(null);
  const isCurrent = action.isCurrent;
  const fieldErrors = {
    name: "project.titleError", rate: "projectDetail.rateError", description: "projectDetail.descriptionError",
    startDate: "projectDetail.dateError", endDate: draft.startDate && draft.endDate && draft.endDate < draft.startDate ? "projectDetail.endError" : "projectDetail.dateError",
    reminders: "common.errorMessage",
  } as const;
  // 기능 : 실행 범위 변경 시 저장하지 않은 같은 폼 초안은 보존하고 이전 조합만 정리한다.
  useEffect(function resetComposition() { composition.current++; composing.current = false; }, [action.key]);
  // 기능 : 충돌 안내의 재조회 버튼이 제거되면 해당 버튼이 가진 초점만 제목으로 돌린다.
  useEffect(function focusReloadedDraft() { if (!reloadFocus.current) return; reloadFocus.current = false; if (isCurrent() && document.activeElement === document.body) form.current?.querySelector<HTMLInputElement>('[name="name"]')?.focus(); }, [renderedPhase, isCurrent]);
  // 기능 : 현재 설정 입력의 새 조합을 구분한다.
  function startComposition() { if (!isCurrent() || !isActive()) return; composition.current++; composing.current = true; }
  // 기능 : 같은 틱의 Enter와 오래된 조합 종료가 저장을 실행하지 못하게 한다.
  function endComposition() { const ticket = composition.current; queueMicrotask(() => { if (isCurrent() && isActive() && ticket === composition.current) composing.current = false; }); }
  // 기능 : 저장 실패는 초안을 유지하고 오류 안내에 초점을 둔다.
  useEffect(function focusSaveError() { if (action.error && !action.pending && isCurrent() && (document.activeElement === document.body || form.current?.contains(document.activeElement))) errorBox.current?.focus(); }, [action.error, action.pending, isCurrent]);
  // 기능 : 오류 입력에 메시지와 상태를 연결한다.
  function fieldProps(field: keyof ProjectSettingsDraft) { return { name: field, "aria-invalid": issue?.field === field || undefined, "aria-describedby": issue?.field === field ? errorId : undefined }; }
  // 기능 : 폼 필드 변경은 저장 원본을 갱신하지 않는다.
  function change<K extends keyof ProjectSettingsDraft>(key: K, value: ProjectSettingsDraft[K]) { if (!isCurrent() || !isActive() || action.pending) return false; if (issue?.field === key) setIssue(null); setDraft(previous => ({ ...previous, [key]: value })); return true; }
  // 기능 : 선택한 전체 설정을 하나의 revision으로 저장하고 성공 후 개요로 복귀한다.
  async function save() { if (action.pending || composing.current || !isCurrent() || !isActive()) return; try { validateProjectSettings(draft); } catch (reason) { if (reason instanceof ProjectSettingsError) { setIssue(reason); form.current?.querySelector<HTMLElement>(`[name="${reason.field}"]`)?.focus(); } return; } setIssue(null); if (await action.run({ type: "settings", projectId: project.id, revision, draft })) { closed.current = true; onSaved(); } }
  // 기능 : 사용자가 요청한 경우에만 오래된 초안을 최신 저장값으로 교체한다.
  function reloadSaved() { if (!isCurrent() || !isActive()) return; const latest = query.store.current(query.scope, project.id); if (latest) { reloadFocus.current = !!errorBox.current?.contains(document.activeElement); action.stop(); phase.current++; composition.current++; composing.current = false; setIssue(null); setDraft(projectSettingsDraft(latest)); setRevision(latest.revision); } }
  // 기능 : 취소는 저장 지연과 초안을 폐기하고 기존 개요로 돌아간다.
  function cancel() { if (!isCurrent() || !isActive()) return; action.stop(); closed.current = true; composition.current++; composing.current = false; onCancel(); }
  return <form ref={form} className="project-settings-layout" noValidate onSubmit={event => { event.preventDefault(); void save(); }} onCompositionStart={startComposition} onCompositionEnd={endComposition} onKeyDown={event => { if ((event.key === "Enter" || event.key === "Escape") && (event.nativeEvent.isComposing || composing.current || event.keyCode === 229)) { event.preventDefault(); return; } if (event.key === "Escape") { event.preventDefault(); cancel(); } }}><div className="project-settings-card"><label>{t({ key: "project.titleField" })}<input aria-label={t({ key: "project.titleField" })} {...fieldProps("name")} maxLength={200} value={draft.name} disabled={action.pending} onChange={event => change("name", event.currentTarget.value)} /></label><div className="project-payment-fields"><label>{t({ key: "projectDetail.payment" })}<select aria-label={t({ key: "projectDetail.payment" })} disabled={action.pending} defaultValue="hourly"><option value="hourly">{t({ key: "projectDetail.hourly" })}</option></select></label><label className="project-rate-label">{t({ key: "projectDetail.hourly" })}<span className="project-rate-fields"><span className="project-rate-input">US$<input aria-label={t({ key: "projectDetail.hourly" })} {...fieldProps("rate")} inputMode="decimal" value={draft.rate} disabled={action.pending} onChange={event => change("rate", event.currentTarget.value)} /></span><select aria-label={t({ key: "projectDetail.currency" })} disabled={action.pending} defaultValue="USD"><option>USD</option></select></span></label></div><label>{t({ key: "projectDetail.description" })}<span className="project-setting-hint">{t({ key: "projectDetail.descriptionHint" })}</span><textarea aria-label={t({ key: "projectDetail.description" })} {...fieldProps("description")} maxLength={4000} placeholder={t({ key: "projectDetail.descriptionExample" })} value={draft.description} disabled={action.pending} onChange={event => change("description", event.currentTarget.value)} /></label><div className="project-date-fields"><ProjectDateField inputProps={fieldProps("startDate")} label={t({ key: "project.start" })} value={draft.startDate} disabled={action.pending} onChange={value => change("startDate", value)} /><ProjectDateField inputProps={fieldProps("endDate")} label={t({ key: "projectDetail.end" })} value={draft.endDate} disabled={action.pending} onChange={value => change("endDate", value)} /></div>{action.pending && <p role="status">{t({ key: "projectDetail.savingSettings" })}</p>}{(issue || action.error) && <div id={errorId} ref={errorBox} tabIndex={-1} className="client-error" role="alert"><p>{issue ? locale === "en" ? issue.message : t({ key: fieldErrors[issue.field] }) : locale === "en" ? action.error : t({ key: "common.errorMessage" })}</p>{!issue && <button type="button" disabled={action.pending} onClick={reloadSaved}>{t({ key: "projectDetail.reload" })}</button>}</div>}<section className="project-reminders"><h2>{t({ key: "projectDetail.reminders" })}</h2><label><input type="checkbox" aria-label={t({ key: "projectDetail.autoReminders" })} checked={draft.reminders} disabled={action.pending} onChange={event => change("reminders", event.currentTarget.checked)} /><span><strong>{t({ key: "projectDetail.autoRemindersTitle" })}</strong><small>{t({ key: "projectDetail.reminderHint" })}</small></span></label></section><footer><button type="button" className="client-text-action project-edit-cancel" onClick={cancel}>{t({ key: "common.cancel" })}</button><button className="client-primary" disabled={action.pending}>{t({ key: "projectDetail.saveSettings" })}</button></footer></div></form>;
}
