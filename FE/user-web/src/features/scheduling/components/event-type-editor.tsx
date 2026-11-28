import type { PreviewScope } from "@/features/preview";
import { useEffect, useRef } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { CalendarConnection } from "../model/scheduling-types";
import { useEventEditor } from "../hooks/use-event-editor";
import { EventAdvanced } from "./event-advanced";
import { EventBranding } from "./event-branding";
import { eventTypePath } from "../model/event-path";
import { EventDetails } from "./event-details";
import { EventAvailability } from "./event-availability";
// 기능 : 전체 화면 작성 단계와 입력 UI를 조합하며 취소를 저장 없는 초안 종료로 전달한다.
export function EventTypeEditor({ scope, connections, onClose }: { scope: PreviewScope; connections: CalendarConnection[]; onClose: () => void }) {
  const editor = useEventEditor(scope, connections); const steps = ["Details", "Availability", "Advanced Settings", "Branding & Design"];
  const sectionRef = useRef<HTMLElement>(null);
  // 기능 : 단계 이동과 검증 실패에서 새 제목 또는 오류로 초점을 옮겨 상태 변화를 알린다.
  useEffect(function focusStep() { sectionRef.current?.querySelector<HTMLElement>(editor.error ? "[role=alert]" : "h3")?.focus(); }, [editor.step, editor.error, editor.saved]);
  if (editor.saved) return <Dialog className="event-type-editor" title="Event Type Created" onClose={onClose}><div className="event-editor-actions"><button type="button" onClick={onClose}>Close</button></div><section ref={sectionRef} className="event-created" data-event-type-id={editor.saved.id}><h3 tabIndex={-1}>Your event is live!</h3><p>Your local booking page link:</p><input aria-label="Created event URL" readOnly value={new URL(eventTypePath(editor.saved), window.location.origin).href} /><p>Local event type saved. No booking, meeting or email was created.</p></section></Dialog>;
  return <Dialog className="event-type-editor" title="New Event Type" onClose={onClose}><form aria-describedby={editor.error ? "event-input-error" : undefined} onSubmit={editor.next} onKeyDown={editor.keyDown} onCompositionStart={editor.compositionStart} onCompositionEnd={editor.compositionEnd} noValidate><div className="event-editor-actions"><button type="button" onClick={onClose}>Cancel</button><button className="scheduling-primary" type="submit" disabled={editor.pending || editor.imageBusy}>{editor.pending ? "Saving…" : editor.step === 3 ? "Finish" : "Continue"}</button></div><div className="event-editor-layout"><nav aria-label="Event creation steps">{steps.map((step, index) => <button type="button" key={step} disabled={index > editor.step} aria-current={editor.step === index ? "step" : undefined} onClick={() => editor.back(index)}><span>{index + 1}</span>{step}</button>)}</nav><section ref={sectionRef}><h3 tabIndex={-1}>Step {editor.step + 1}: {editor.step === 0 ? "Add details to your event type" : editor.step === 1 ? "Setup your availability" : editor.step === 2 ? "Advanced Settings" : "Branding & Design"}</h3>{editor.error && <p role="alert" tabIndex={-1} id="event-input-error">{editor.error}</p>}{editor.attempted && !editor.pending && <button type="button" onClick={editor.editAttempt}>Edit inputs before retry</button>}<fieldset className="event-step-fields" disabled={editor.pending || editor.attempted}>{editor.step === 0 ? <EventDetails draft={editor.draft} connections={connections} onChange={editor.change} onCalendar={editor.chooseCalendar} onMeeting={editor.chooseMeeting} /> : editor.step === 1 ? <EventAvailability scope={scope} draft={editor.draft} connections={connections} onChange={editor.change} /> : editor.step === 2 ? <EventAdvanced value={editor.draft.advanced} onChange={value => editor.change("advanced", value)} /> : <EventBranding value={editor.draft.branding} onChange={value => editor.change("branding", value)} onBusy={editor.setImageBusy} />}</fieldset></section></div></form></Dialog>;
}
