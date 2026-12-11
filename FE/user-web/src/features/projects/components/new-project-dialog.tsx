import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useLocale } from "@/lib/i18n/use-locale";
import { useCallback, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode, type SyntheticEvent } from "react";
import { useProjectEntry } from "../hooks/use-project-entry";
import { Link } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import { NewClientDialog, useClients } from "@/features/clients";
import { useTeamStore } from "@/features/team";
import { projectDraftIssue } from "../model/project-types";
import type { Project, ProjectDraft } from "../model/project-types";
import { useProjectCreation } from "../hooks/use-project-creation";
import { ProjectClientPicker } from "./project-client-picker";
type ProjectDialogProps = { initial: ProjectDraft; onClose: () => void; onCreated: (project: Project) => void; preparation?: ReactNode };
// 기능 : 방문·범위별 초안을 격리하고 준비 상태에서 같은 모달을 유지한다.
export function NewProjectDialog(props: ProjectDialogProps) {
  const entry = useProjectEntry();
  return <ProjectDialogForm key={entry.key} {...props} entry={entry} />;
}
// 기능 : 고객과 프로젝트 생성의 독립 초안을 연결하고 현재 방문의 조작만 반영한다.
function ProjectDialogForm({ initial, onClose, onCreated, preparation, entry }: ProjectDialogProps & { entry: ReturnType<typeof useProjectEntry> }) {
  const { t, locale } = useLocale();
  const clients = useClients(); const { store: team } = useTeamStore(); const form = useProjectCreation(initial, onCreated, entry); const composing = useRef(false); const [newClient, setNewClient] = useState(false); const member = team.joinedMembers(clients.scope.workspaceId).find(row => row.role === "Owner");
  const errorId = useId(); const issue = projectDraftIssue(form.draft); const invalid = form.error === issue?.message ? issue.field : undefined;
  const phase = useRef(0); const renderedPhase = phase.current; const composition = useRef(0);
  // 기능 : 하위 폼 전환·닫기 전에 렌더된 부모 제어를 즉시 무효화한다.
  const isActive = useCallback(function isActive() { return entry.isCurrent() && !newClient && phase.current === renderedPhase; }, [entry, newClient, renderedPhase]);
  // 기능 : 현재 부모 입력의 조합을 시작하고 이전 조합 종료 예약을 무효화한다.
  function startComposition() { if (!isActive()) return; composition.current++; composing.current = true; }
  // 기능 : 조합 종료 직후 제출을 막고 현재 편집의 마지막 종료만 일반 입력으로 전환한다.
  function endComposition() { const ticket = composition.current; queueMicrotask(() => { if (isActive() && ticket === composition.current) composing.current = false; }); }
  // 기능 : 조합 확정과 취소 키가 부모 모달 닫기·제출로 전파되지 않게 한다.
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (["Enter", "Escape"].includes(event.key) && (event.nativeEvent.isComposing || composing.current || event.keyCode === 229)) { event.preventDefault(); event.stopPropagation(); }
  }
  // 기능 : 첫 오류 입력으로 초점을 옮기고 현재 확정 초안만 제출한다.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!isActive() || preparation || composing.current || form.pending) return;
    if (issue) event.currentTarget.querySelector<HTMLElement>(issue.field === "name" ? '[name="name"]' : ".project-client-trigger")?.focus();
    void form.submit();
  }
  // 기능 : 고객 하위 폼으로 전환할 때 프로젝트 입력의 미완료 조합 상태를 종료한다.
  function openClient() { if (!isActive() || form.pending) return; phase.current++; composing.current = false; setNewClient(true); }
  // 기능 : 현재 하위 고객 폼만 종료하고 부모 프로젝트 초안을 다시 편집하게 한다.
  function closeClient() { if (!entry.isCurrent() || !newClient || phase.current !== renderedPhase) return; phase.current++; setNewClient(false); }
  // 기능 : 현재 하위 폼에서 저장한 고객 ID만 부모 초안에 반영한다.
  function createdClient(client: { id: string }) { if (!entry.isCurrent() || !newClient || phase.current !== renderedPhase) return; form.setDraft(value => ({ ...value, clientId: client.id })); closeClient(); }
  // 기능 : 이전 방문의 입력·메뉴·지원 링크가 현재 화면을 변경하지 못하게 한다.
  function guard(event: SyntheticEvent) { if (!isActive()) { event.preventDefault(); event.stopPropagation(); } }
  // 기능 : 모달 닫기에서 저장 취소를 먼저 확정하고 현재 출발 화면으로 복귀한다.
  function close() { if (!isActive()) return; phase.current++; form.cancel(); onClose(); }
  if (newClient && clients.data) return <NewClientDialog store={clients.store} scope={clients.scope} tags={clients.data.tags} onClose={closeClient} onCreated={createdClient} />;
  const sample = form.draft.clientId === `${clients.scope.workspaceId}:client-sample`;
  const error = invalid ? t({ key: invalid === "name" ? "project.titleError" : "project.clientError" })
    : locale === "en" ? form.error : t({ key: "project.createError" });
  return <Dialog className="project-dialog" title={t({ key: "project.new" })} onClose={close}
    footer={!preparation && <>
      <div className="project-dialog-actions">
        <Button variant="secondary" onClick={close}>{t({ key: "common.cancel" })}</Button>
        <Button type="submit" form="new-project-form" pending={form.pending} pendingLabel={{ key: "project.creating" }}>{t({ key: "project.create" })}</Button>
      </div>
      <p className="project-dialog-support">{t({ key: "project.supportHint" })} <Link to="/support" onClick={guard}>{t({ key: "project.support" })}</Link></p>
    </>}>
    {preparation || <form id="new-project-form" noValidate aria-busy={form.pending} onClickCapture={guard}
      onChangeCapture={guard} onKeyDownCapture={guard} onCompositionStart={startComposition}
      onCompositionEnd={endComposition} onKeyDown={handleKeyDown} onSubmit={handleSubmit}>
      <div className="project-title-field">
        <Field label={{ key: "project.titleField" }} name="name" required
          aria-invalid={invalid === "name" || undefined} aria-describedby={invalid === "name" ? errorId : undefined}
          maxLength={200} placeholder={t({ key: initial.origin === "client" ? "project.designExample" : "project.consultingExample" })}
          value={form.draft.name} disabled={form.pending} onChange={event => {
            const name = event.currentTarget.value;
            form.setDraft(value => ({ ...value, name }));
          }} />
      </div>
      {initial.origin !== "client" && clients.data && <div className="project-client-field">
        <ProjectClientPicker data={clients.data} value={form.draft.clientId} disabled={form.pending} isCurrent={isActive}
          errorId={invalid === "clientId" ? errorId : undefined} onChange={clientId => form.setDraft(value => ({ ...value, clientId }))} onNew={openClient} />
        {sample && <p className="project-sample-note">{t({ key: "project.sample" })}</p>}
      </div>}
      <div className="project-team-field">
        <span>{t({ key: "project.team" })}</span>
        <p>
          {member && <span className="project-member-avatar" aria-hidden="true">{member.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]?.toUpperCase()).join("")}</span>}
          {member?.name ?? t({ key: "project.teamUnavailable" })}
        </p>
      </div>
      {form.error && <p id={errorId} className="client-error" role="alert">{error}</p>}
    </form>}
  </Dialog>;
}
