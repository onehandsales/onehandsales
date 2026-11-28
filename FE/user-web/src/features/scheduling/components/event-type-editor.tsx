import type { PreviewScope } from "@/features/preview";
import { useEffect, useRef } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { CalendarConnection } from "../model/scheduling-types";
import { useEventEditor } from "../hooks/use-event-editor";
import { EventDetails } from "./event-details";
import { EventAvailability } from "./event-availability";
// 기능 : 전체 화면 작성 단계와 입력 UI를 조합하며 취소를 저장 없는 초안 종료로 전달한다.
export function EventTypeEditor({ scope, connections, onClose }: { scope: PreviewScope; connections: CalendarConnection[]; onClose: () => void }) {
  const editor = useEventEditor(scope, connections); const steps = ["Details", "Availability", "Advanced Settings", "Branding & Design"];
  const sectionRef = useRef<HTMLElement>(null);
  // 기능 : 단계 이동과 검증 실패에서 새 제목 또는 오류로 초점을 옮겨 상태 변화를 알린다.
  useEffect(function focusStep() { sectionRef.current?.querySelector<HTMLElement>(editor.error ? "[role=alert]" : "h3")?.focus(); }, [editor.step, editor.error]);
  return <Dialog className="event-type-editor" title="New Event Type" onClose={onClose}><form aria-describedby={editor.error ? "event-input-error" : undefined} onSubmit={editor.next} onKeyDown={editor.keyDown} onCompositionStart={editor.compositionStart} onCompositionEnd={editor.compositionEnd} noValidate><div className="event-editor-actions"><button type="button" onClick={onClose}>Cancel</button><button className="scheduling-primary" type="submit" disabled={editor.step === 2}>Continue</button></div><div className="event-editor-layout"><nav aria-label="Event creation steps">{steps.map((step, index) => <button type="button" key={step} disabled={index > editor.step} aria-current={editor.step === index ? "step" : undefined} onClick={() => editor.back(index)}><span>{index + 1}</span>{step}</button>)}</nav><section ref={sectionRef}><h3 tabIndex={-1}>Step {editor.step + 1}: {editor.step === 0 ? "Add details to your event type" : editor.step === 1 ? "Setup your availability" : "Advanced Settings"}</h3>{editor.error && <p role="alert" tabIndex={-1} id="event-input-error">{editor.error}</p>}{editor.step === 0 ? <EventDetails draft={editor.draft} connections={connections} onChange={editor.change} onCalendar={editor.chooseCalendar} onMeeting={editor.chooseMeeting} /> : editor.step === 1 ? <EventAvailability scope={scope} draft={editor.draft} connections={connections} onChange={editor.change} /> : <p>Details and availability are ready for G51 advanced settings. This draft has not created an event type or a booking.</p>}</section></div></form></Dialog>;
}
