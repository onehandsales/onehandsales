import { CalendarDays, Check } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
// 기능 : 원본의 별도 업그레이드 안내를 과거 화면 미리보기로 표시하며 복사·유형 생성·결제를 제한하지 않는다.
export function SchedulingUpgrade({ onClose, isCurrent }: { onClose: () => void; isCurrent: () => boolean }) {
  return <Dialog title="Unlock multiple events with Professional" className="scheduling-upgrade" onClose={onClose} canRestoreFocus={isCurrent}><CalendarDays className="upgrade-calendar" size={100} strokeWidth={1} /><ul>{["Get unlimited events for your business", "Remove Bonsai branding from everywhere", "Unlock advanced automations and integrations"].map(text => <li key={text}><Check size={20} />{text}</li>)}</ul><button className="scheduling-primary" disabled>Upgrade to Professional ($39/mo)</button><p>See all features and other available plans</p><small>Recorded screen preview only. Historical price; no subscription or payment action.</small></Dialog>;
}
