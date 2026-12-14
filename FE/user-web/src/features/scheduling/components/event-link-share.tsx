import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { Link } from "react-router-dom";
import { useEventCopy } from "../hooks/use-event-copy";
import { eventTypePath } from "../model/event-path";
import type { EventType } from "../model/scheduling-types";
// 기능 : 미수록 Share의 지원 범위를 같은 유형의 로컬 URL 표시와 실제 복사로 제한한다.
export function EventLinkShare({ row, onClose, ready, context, canUse, isCurrent }: { row: EventType; onClose: () => void; ready: boolean; context: string; canUse: () => boolean; isCurrent: () => boolean }) {
  const { t } = useLocale();
  const url = new URL(eventTypePath(row), window.location.origin).href; const clipboard = useEventCopy(url, context, canUse);
  return <Dialog title={t({ key: "schedule.shareTitle" })} onClose={onClose} canRestoreFocus={isCurrent} className="event-link-share"><input aria-label={t({ key: "schedule.shareURL" })} readOnly value={url} onFocus={event => event.currentTarget.select()} /><button disabled={!ready || clipboard.pending} onClick={() => void clipboard.copy()}>{clipboard.pending ? t({ key: "schedule.copying" }) : t({ key: "schedule.copy" })}</button><p><Link to={eventTypePath(row)} aria-disabled={!ready} onClick={event => { if (!canUse()) event.preventDefault(); }}>{t({ key: "schedule.view" })}</Link></p>{clipboard.message && <p role="status">{t({ key: "schedule.copied" })}</p>}{clipboard.error && <p role="alert">{t({ key: "schedule.copyFailed" })}</p>}</Dialog>;
}
