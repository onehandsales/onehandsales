import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { Link } from "react-router-dom";
import { useLayoutEffect,useRef,type FocusEvent,type FormEvent,type KeyboardEvent,type MouseEvent } from "react";
import { useAutomationRule } from "../hooks/use-proposal-automation";
import { automationLength,type AutomationEvent } from "../model/proposal-automation";
import type { Proposal } from "../model/proposal-types";

// 기능 : 단일 자동화 모달 안에 규칙 입력을 표시하고 하위 저장 의도를 hook에 전달한다.
export function ProposalAutomationForm({ proposal, events, screen, onSaved, onCancel }: { proposal: Proposal; events: AutomationEvent[]; screen: AbortSignal; onSaved: () => void; onCancel: () => void }) {
  const { t, locale } = useLocale();
  const editor = useAutomationRule(proposal.id, proposal.archivedAt !== null, screen);
  const { query, save, draft, change, editable } = editor;
  const options = query.prepared?.events ?? events; const unavailable = !!draft.eventTypeId && !options.some(row => row.id === draft.eventTypeId && row.available);
  const form = useRef<HTMLFormElement>(null); const owner = useRef<Element | null>(null); const status = useRef<HTMLDivElement>(null); const retryFocus = useRef(false);
  const ready = query.isCurrent() && !query.isError; const editFocus = useRef<Element | null>(null);
  const fieldFocus = useRef<Element | null>(null);
  // 기능 : 현재 폼이 소유한 제출 초점만 첫 오류나 저장 오류로 이동한다.
  useLayoutEffect(function focusResult() { if (!save.current()) return; const active = document.activeElement; if (owner.current && !save.pending) { const prior = owner.current; owner.current = null; if (save.error && (active === prior || active === document.body)) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled), #automation-rule-error')?.focus(); } if (retryFocus.current && !query.isFetching) { retryFocus.current = false; if (active === status.current) { if (query.isError) status.current?.querySelector('button')?.focus(); else form.current?.closest('dialog')?.querySelector<HTMLElement>('[data-dialog-heading]')?.focus(); } } });
  // 기능 : 제거된 Edit 버튼의 소유 초점만 편집 재개 입력으로 옮기고 외부 초점은 보존한다.
  useLayoutEffect(function restoreEditedInput() {
    const prior = editFocus.current; if (!prior) return;
    if (!save.current() || (document.activeElement !== prior && document.activeElement !== document.body && document.activeElement?.isConnected)) { editFocus.current = null; return; }
    const target = form.current?.querySelector<HTMLSelectElement>('[data-automation-type]');
    if (ready && editable && !editor.locked && target && !target.matches(':disabled')) { editFocus.current = null; target.focus(); }
    else if (!query.isFetching && (query.isError || (ready && !editable))) { editFocus.current = null; const destination = query.isError ? status.current?.querySelector('button') : form.current?.closest('dialog')?.querySelector<HTMLElement>('[data-dialog-heading]'); destination?.focus(); }
    else { status.current?.focus(); editFocus.current = status.current; }
  });
  // 기능 : 현재 입력이 조회 오류·읽기 전용으로 비활성화되면 소유 초점을 오류나 제목으로 끝낸다.
  useLayoutEffect(function finishUnavailableFocus() {
    const prior = fieldFocus.current; if (!save.current() || !prior) return;
    const active = document.activeElement;
    if (active !== prior && active !== document.body) { fieldFocus.current = null; return; }
    if (prior.matches(':disabled') && !query.isFetching && (query.isError || (ready && !editable))) {
      fieldFocus.current = null;
      const target = query.isError ? status.current?.querySelector('button') : form.current?.closest('dialog')?.querySelector<HTMLElement>('[data-dialog-heading]');
      target?.focus();
    }
  });
  // 기능 : 현재 폼 안의 입력만 조회·권한 전환 시 복구할 초점 소유자로 기록한다.
  function rememberFieldFocus(event: FocusEvent<HTMLFormElement>) { if (save.current()) fieldFocus.current = event.target.closest('fieldset') ? event.target : null; }
  // 기능 : 폼 밖으로 이동한 초점은 이전 조회·권한 전환의 복구 대상에서 제외한다.
  function releaseFieldFocus(event: FocusEvent<HTMLFormElement>) { if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) fieldFocus.current = null; }
  // 기능 : 현재 실패 의도를 끝낸 경우에만 입력 재개 초점을 예약한다.
  function editInputs() { const active = document.activeElement; if (editor.edit()) editFocus.current = form.current?.contains(active) ? active : null; }
  // 기능 : 현재 폼의 첫 제출만 전달하고 검증된 저장 결과에서만 창을 닫는다.
  async function submit(event: FormEvent) { event.preventDefault(); if (!save.current() || save.busy()) return; const active = document.activeElement; owner.current = form.current?.contains(active) ? active : null; if (await editor.submit()) onSaved(); }
  // 기능 : 현재 실패한 선택지 조회만 재시도하며 진행 상태에 소유 초점을 유지한다.
  function retry() { if (!save.current() || !query.isError || !query.isCurrent()) return; if (status.current?.contains(document.activeElement)) { retryFocus.current = true; status.current.focus(); } void query.retry(); }
  // 기능 : 조합 확정 키가 같은 처리 구간의 폼 제출로 이어지지 않게 막는다.
  function keyDown(event: KeyboardEvent) { if (event.key === "Enter" && (save.composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) { save.composition.confirm(); event.preventDefault(); } }
  // 기능 : 현재 규칙 화면에서만 예약 유형 관리로 이동한다.
  function openScheduling(event: MouseEvent<HTMLAnchorElement>) { if (!save.current() || save.busy()) event.preventDefault(); }

  const availableTypes = options.some(row => row.available);
  const duplicateNames = new Map<string, number>();
  const validationKey = editor.field === "eventTypeId" ? unavailable ? "proposalDelivery.typeUnavailable" : "proposalDelivery.typeRequired" :
    editor.field === "header" ? "proposalDelivery.headerError" : editor.field === "message" ? "proposalDelivery.messageError" : "proposalDelivery.ruleError";

  return <>
    <p>{t({ key: "proposalDelivery.ruleScope" })}</p>
    <dl className="automation-trigger proposal-delivery-review">
      <div><dt>{t({ key: "proposalDelivery.trigger" })}</dt><dd>{t({ key: "proposalDelivery.triggerValue" })}</dd></div>
      <div><dt>{t({ key: "proposalDelivery.ruleAction" })}</dt><dd>{t({ key: "proposalDelivery.ruleActionValue" })}</dd></div>
    </dl>
    <form ref={form} aria-describedby={save.error ? "automation-rule-error" : undefined} onFocusCapture={rememberFieldFocus} onBlurCapture={releaseFieldFocus}
      onSubmit={submit} onCompositionStart={save.composition.start} onCompositionEnd={save.composition.end} onKeyDown={keyDown}>
      <fieldset disabled={!editable || !ready || editor.locked || save.pending} className="automation-rule-fields">
        <label>{t({ key: "proposalDelivery.bookingType" })}
          <select data-automation-type aria-label={t({ key: "proposalDelivery.bookingTypeName" })} aria-invalid={editor.field === "eventTypeId" || unavailable}
            aria-describedby={editor.field === "eventTypeId" ? "automation-rule-error" : unavailable ? "automation-missing-type" : undefined}
            value={draft.eventTypeId} onChange={event => change({ eventTypeId: event.target.value })}>
            <option value="">{t({ key: "proposalDelivery.chooseType" })}</option>
            {unavailable && !options.some(row => row.id === draft.eventTypeId) && <option value={draft.eventTypeId} disabled>{t({ key: "proposalDelivery.missingType" })}</option>}
            {options.map(row => {
              const duplicate = options.some(other => other.id !== row.id && other.name === row.name);
              const count = (duplicateNames.get(row.name) ?? 0) + 1;
              duplicateNames.set(row.name, count);
              const name = duplicate ? t({ key: "proposalDelivery.typeChoice", values: { name: row.name, count } }) : row.name;
              return <option key={row.id} value={row.id} disabled={!row.available}>
                {name}{row.available ? "" : " · " + t({ key: "proposalDelivery.unavailable" })}
              </option>;
            })}
          </select>
        </label>
        <label>{t({ key: "proposalDelivery.header" })}<input aria-label={t({ key: "proposalDelivery.headerName" })}
          aria-invalid={editor.field === "header"} aria-describedby={`automation-header-count${editor.field === "header" ? " automation-rule-error" : ""}`}
          value={draft.header} onChange={event => change({ header: event.target.value })} />
          <small id="automation-header-count" className="automation-count">{t({ key: "proposalDelivery.count", values: { used: automationLength(draft.header), limit: 175 } })}</small>
        </label>
        <label>{t({ key: "proposalDelivery.message" })}<textarea aria-label={t({ key: "proposalDelivery.messageName" })}
          aria-invalid={editor.field === "message"} aria-describedby={`automation-message-count${editor.field === "message" ? " automation-rule-error" : ""}`}
          value={draft.message} onChange={event => change({ message: event.target.value })} />
          <small id="automation-message-count" className="automation-count">{t({ key: "proposalDelivery.count", values: { used: automationLength(draft.message), limit: 175 } })}</small>
        </label>
      </fieldset>
      {ready && !availableTypes && <p role="status">{t({ key: options.length ? "proposalDelivery.noAvailableTypes" : "proposalDelivery.emptyTypes" })}{" "}
        <Link to="/app/scheduling" onClick={openScheduling}>{t({ key: "proposalDelivery.manageTypes" })}</Link></p>}
      {unavailable && !editor.field && <p id="automation-missing-type" role="alert">{t({ key: "proposalDelivery.typeUnavailable" })}</p>}
      <div ref={status} tabIndex={-1} className="automation-query-status">
        {query.isFetching ? <p role="status">{t({ key: "proposalDelivery.loadingTypes" })}</p> : query.isError ? <p role="alert">
          {locale === "en" ? query.error.message : t({ key: "proposalDelivery.readTypesError" })}{" "}
          <Button variant="secondary" onClick={retry}>{t({ key: "proposalDelivery.retryTypes" })}</Button>
        </p> : null}
      </div>
      {editor.committed && <p role="status">{t({ key: "proposalDelivery.rulePending" })}</p>}
      {save.error && <p id="automation-rule-error" role="alert" tabIndex={-1}>
        {!editor.field && locale === "en" ? save.error : t({ key: validationKey })}
      </p>}
      <footer className="automation-footer proposal-delivery-footer">
        <Button variant="quiet" onClick={onCancel}>{t({ key: "common.cancel" })}</Button>
        {editor.locked && !editor.committed && !save.pending && <Button variant="secondary" disabled={!editable || !ready} onClick={editInputs}>{t({ key: "proposalDelivery.editInputs" })}</Button>}
        <Button type="submit" pending={save.pending}
          pendingLabel={{ key: editor.committed ? "proposalDelivery.ruleChecking" : "proposalDelivery.confirmBusy" }}
          disabled={!editor.committed && (!editable || !ready || !availableTypes)}>
          {t({ key: editor.committed ? "proposalDelivery.retrySavedRule" : editor.locked ? "proposalDelivery.retryRule" : "proposalDelivery.saveRule" })}
        </Button>
      </footer>
    </form>
  </>;
}
