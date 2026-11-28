import { Link } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import type { EventType } from "../model/scheduling-types";
import { eventTypePath } from "../model/event-path";
import { useEventCopy } from "../hooks/use-event-copy";
// 기능 : 미수록 Share의 지원 범위를 같은 유형의 로컬 URL 표시와 실제 복사로 제한한다.
export function EventLinkShare({ row, onClose }: { row: EventType; onClose: () => void }) {
  const url = new URL(eventTypePath(row), window.location.origin).href; const clipboard = useEventCopy(url);
  return <Dialog title="Share booking page" onClose={onClose} className="event-link-share"><p>Local preview: share this event type’s URL. No email is sent.</p><input aria-label="Booking page URL" readOnly value={url} /><button disabled={clipboard.pending} onClick={() => void clipboard.copy()}>{clipboard.pending ? "Copying…" : "Copy Link"}</button><p><Link to={eventTypePath(row)}>View Booking Page</Link></p>{clipboard.message && <p role="status">{clipboard.message}</p>}{clipboard.error && <p role="alert">{clipboard.error}</p>}</Dialog>;
}
