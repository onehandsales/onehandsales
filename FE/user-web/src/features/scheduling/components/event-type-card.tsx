import { useRef, type FocusEvent, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { Link2, MoreHorizontal, Video } from "lucide-react";
import type { EventType } from "../model/scheduling-types";
import { eventTypePath } from "../model/event-path";
import { useEventCopy } from "../hooks/use-event-copy";
// 기능 : 저장된 유형의 식별·편집·복사 의도를 표시하고 예약 건수와 독립적인 카드 메뉴를 제공한다.
export function EventTypeCard({ row, editable, onEdit, onShare, onDeleteInfo }: { row: EventType; editable: boolean; onEdit: () => void; onShare: () => void; onDeleteInfo: () => void }) {
  const menu = useRef<HTMLDetailsElement>(null); const url = new URL(eventTypePath(row), window.location.origin).href; const clipboard = useEventCopy(url);
  // 기능 : 메뉴 이탈은 토글을 닫고 저장 상태를 변경하지 않는다.
  function blur(event: FocusEvent) { if (!event.currentTarget.contains(event.relatedTarget as Node)) { if (menu.current) menu.current.open = false; } }
  // 기능 : Escape는 카드 메뉴를 닫고 트리거로 초점을 복귀시킨다.
  function keyDown(event: KeyboardEvent) { if (event.key === "Escape" && menu.current?.open) { event.preventDefault(); event.stopPropagation(); menu.current.open = false; menu.current.querySelector("summary")?.focus(); } }
  // 기능 : 메뉴 명령을 실행하기 전에 열린 메뉴와 이전 복사 안내를 정리한다.
  function action(callback: () => void) { if (menu.current) { menu.current.open = false; menu.current.querySelector("summary")?.focus(); } clipboard.dismiss(); callback(); }
  return <article className="scheduling-event-type" data-event-type-id={row.id}>
    <details ref={menu} className="event-card-menu" onBlur={blur} onKeyDown={keyDown}><summary aria-label={`Actions for ${row.draft.name}`}><MoreHorizontal size={20} /></summary><div><button disabled={!editable} onClick={() => action(onEdit)}>Edit Event Type</button><Link to={eventTypePath(row)}>View Booking Page</Link><button disabled={clipboard.pending} onClick={() => action(() => void clipboard.copy())}>Copy Link</button><button onClick={() => action(onShare)}>Share</button><button disabled={!editable} onClick={() => action(onDeleteInfo)}>Delete</button></div></details>
    <strong>{row.draft.name}</strong><p><Video size={15} aria-hidden="true" />{row.draft.meetingType === "video" ? "Video Conferencing" : row.draft.meetingType === "phone" ? "Phone call" : "In person"}, {Number(row.draft.duration) * (row.draft.durationUnit === "hours" ? 60 : 1)} min</p>
    <div className="event-card-links"><Link to={eventTypePath(row)}>View Booking Page</Link><button className="event-copy" disabled={clipboard.pending} onClick={() => void clipboard.copy()}><Link2 size={14} />{clipboard.pending ? "Copying…" : "Copy Link"}</button></div>
    {clipboard.message && <p role="status" className="event-copy-result">{clipboard.message}<button aria-label="Dismiss copy notice" onClick={clipboard.dismiss}>×</button></p>}{clipboard.error && <div role="alert">{clipboard.error}<input aria-label="Booking URL to copy manually" readOnly value={url} /></div>}
  </article>;
}
