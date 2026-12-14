import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { usePreviewEnvironment, type PreviewScope } from "@/features/preview";
import type { FormShare, FormShareDraft, WorkspaceForm } from "../model/form-types";
import { useFormStore } from "../data/form-context";
import { emptyFormShare, formEmbedCode, publicFormPath, selectShareTarget } from "../model/form-sharing";
import { useFormMutation } from "./use-form-mutation";
import { useFormComposition } from "./use-form-composition";
import { useFormShareChoices } from "./use-form-share-choices";
import { useFormShareCopy } from "./use-form-share-copy";
export type ShareTab = "link" | "embed" | "email";
export const formShareFieldIds = {
  clientId: "form-share-client",
  projectId: "form-share-project",
  contactId: "form-share-contact",
  message: "form-share-message",
} satisfies Record<keyof FormShareDraft, string>;
type Intent = { input: FormShareDraft; id: string; saved: FormShare | null };
// 기능 : 공유 초안·첫 확인 의도·확정 이력 조회를 현재 모달과 분리하여 소유한다.
export function useFormShare(form: WorkspaceForm, scope: PreviewScope, canRead: () => boolean, isOpen: () => boolean, onSent: (record: FormShare) => void, clientId?: string) {
  const {store} = useFormStore(); const {runtime} = usePreviewEnvironment(); const mutation = useFormMutation();
  const [panel,setPanel] = useState({tab:(clientId ? "email" : "link") as ShareTab,hideHeader:false}); const panelRef = useRef(panel);
  const [draft,setDraft] = useState(() => ({ ...emptyFormShare(), clientId: clientId ?? "" })); const draftRef = useRef(draft);
  const [target,setTarget] = useState<Intent | null>(null); const active = useRef<Intent | null>(null);
  const [lookupError,setLookupError] = useState(""); const [invalidField, setInvalidField] = useState<keyof FormShareDraft | null>(null);
  const status = useRef<HTMLDivElement>(null); const focus = useRef<Element|null|undefined>(undefined);
  // 기능 : 확인 취소 후 제거된 버튼의 소유 초점만 현재 작성 버튼에 돌린다.
  useEffect(function restore(){if(focus.current===undefined||!current())return;const owner=focus.current;focus.current=undefined;if(document.activeElement===owner||document.activeElement===document.body)status.current?.closest("form")?.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus();});
  // 기능 : 닫힌 모달·이전 탭·실제 이력 변경 이후의 제어를 차단한다.
  function current() { return mutation.isCurrent() && isOpen() && panelRef.current === panel; }
  const composition = useFormComposition(mutation.entry.key, current);
  const choices = useFormShareChoices(scope,panel.tab === "email",current);
  const url = window.location.origin + publicFormPath(form.workspaceId,form.id); const embed = formEmbedCode(url,panel.hideHeader);
  const copy = useFormShareCopy(panel,panel.tab === "embed" ? embed : url,panel.tab === "embed" ? "Embed code copied." : "Your link has been copied.",() => current() && canRead());
  // 기능 : 쓰기 권한과 현재 조회를 입력과 명령 양쪽에서 확인한다.
  function writable() { return current() && canRead() && runtime.getSnapshot().session?.role === "owner" && choices.ready(); }
  // 기능 : 정상 입력은 렌더 전에 최신 전체 초안에 반영하고 확정된 입력은 고정한다.
  function change(field: keyof FormShareDraft, value: string) {
    if (!writable() || mutation.isBusy() || active.current) return;
    const before = draftRef.current;
    const next = field === "clientId" || field === "projectId" ? selectShareTarget(before,field,value) : field === "contactId" ? value === before.contactId ? before : {...before,contactId:value,message:""} : {...before,message:value};
    draftRef.current = next; setDraft(next);
    setInvalidField(previous => previous === field || field === "clientId" ? null : previous);
  }
  // 기능 : 탭 변경은 이메일 초안을 보존하고 이전 확인·복사 결과만 폐기한다.
  function changeTab(tab: ShareTab) {
    if (!current() || mutation.isBusy() || composition.blocked() || panel.tab === tab || active.current?.saved) return false;
    mutation.cancel(); active.current = null; setTarget(null); setLookupError(""); setInvalidField(null); const next={...panel,tab}; panelRef.current=next; setPanel(next); return true;
  }
  // 기능 : 임베드 옵션 변경 즉시 이전 코드 제어를 무효화한다.
  function changeHeader(hideHeader: boolean) { if (!current() || !canRead() || panel.tab!=="embed" || panel.hideHeader===hideHeader) return; const next={...panel,hideHeader}; panelRef.current=next; setPanel(next); }
  // 기능 : 취소는 현재 확인 의도만 폐기하며 확정 이력을 되돌리지 않는다.
  function cancelConfirm() { if (!current() || !target || active.current!==target || target.saved) return; const owner=document.activeElement;if(owner===document.body||owner?.closest(".form-share-confirm"))focus.current=owner;mutation.cancel(); active.current=null; setTarget(null); setInvalidField(null); composition.clear(); }
  // 기능 : 현재 초점이 공유 안에 있을 때만 오류 설명으로 이동한다.
  function focusStatus() { if (document.activeElement === document.body || document.activeElement?.closest(".form-share-dialog")) status.current?.focus(); }
  // 기능 : 저장된 share ID만 재조회하며 실패 이후 발송 명령을 반복하지 않는다.
  async function lookup(selection: Intent) {
    if (!current() || active.current!==selection || !selection.saved || mutation.isBusy()) return;
    setLookupError(""); const result=await mutation.run(async signal=>{const data=await store.read(scope,signal);const record=data.shares.find(value=>value.id===selection.saved!.id && value.formId===form.id);if(!record)throw new Error("Saved share lookup unavailable.");return record;});
    if (!current() || active.current!==selection) return;
    if(result) onSent(result); else {setLookupError("The form was sent. Retry loading its delivery status.");focusStatus();}
  }
  // 기능 : 유효한 첫 확인에서 수신 대상 전체를 고정하고 같은 실패만 재시도한다.
  async function submit() {
    if (!writable() || mutation.isBusy() || composition.blocked() || active.current?.saved) return;
    if (!active.current) {
      // 1. 작성 순서에서 첫 오류를 찾고 해당 입력을 안내한다.
      const input = { ...draftRef.current };
      const client = choices.data?.clients.clients.find(value => value.id === input.clientId);
      const contact = choices.data?.clients.contacts.find(value => value.id === input.contactId && client?.contactIds.includes(value.id));
      const project = choices.data?.projects.find(value => value.id === input.projectId && value.clientId === input.clientId);
      let field: keyof FormShareDraft | null = null;
      if (!client) field = "clientId";
      else if (input.projectId && !project) field = "projectId";
      else if (!contact || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) field = "contactId";
      else if (input.message.length > 4000) field = "message";
      if (field) {
        setInvalidField(field);
        document.getElementById(formShareFieldIds[field])?.focus();
        return;
      }

      // 2. 확인이 필요한 입력 전체와 발송 의도를 고정한다.
      const next = { input, id: crypto.randomUUID(), saved: null };
      active.current = next;
      setTarget(next);
      setInvalidField(null);
      return;
    }
    // 3. 같은 확인 의도만 저장하고 확정된 이력을 다시 조회한다.
    if(!target || target!==active.current)return;
    const selection=target; const saved=await mutation.run(signal=>store.sendForm(scope,form.id,selection.input,selection.id,signal));
    if(!current() || active.current!==selection)return;
    if(saved){selection.saved=saved;await lookup(selection);}else focusStatus();
  }
  // 기능 : 조합 종료 직후 Enter와 keyCode229의 암묵적 제출을 차단한다.
  function keyDown(event: KeyboardEvent) { if(event.key==="Enter"&&(event.nativeEvent.isComposing||event.nativeEvent.keyCode===229||composition.blocked())){event.preventDefault();event.stopPropagation();composition.confirm();} }
  // 기능 : 실제 조회 실패 뒤 같은 확정 이력만 다시 확인한다.
  function retryLookup(){if(current() && lookupError && target?.saved)void lookup(target);}
  return {tab:panel.tab,hideHeader:panel.hideHeader,changeTab,changeHeader,draft,change,confirm:!!target,cancelConfirm,submit,composition,keyDown,choices,url,embed,...copy,pending:mutation.pending,error:lookupError||mutation.error,invalidField,lookupError,saved:target?.saved,status,retryLookup,current,writable,canRestore:()=>mutation.isCurrent()&&isOpen()};
}
