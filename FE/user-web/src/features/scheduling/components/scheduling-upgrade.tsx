import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { CalendarDays,Check } from "lucide-react";
// 기능 : 원본의 별도 업그레이드 안내를 과거 화면 미리보기로 표시하며 복사·유형 생성·결제를 제한하지 않는다.
export function SchedulingUpgrade({ onClose, isCurrent }: { onClose: () => void; isCurrent: () => boolean }) {
  const { t } = useLocale();
  return <Dialog title={t({ key: "schedule.upgradeTitle" })} className="scheduling-upgrade" onClose={onClose} canRestoreFocus={isCurrent}><CalendarDays className="upgrade-calendar" size={100} strokeWidth={1} /><ul>{(["schedule.upgradeEvents", "schedule.upgradeBrand", "schedule.upgradeAutomation"] as const).map(key => <li key={key}><Check size={20} aria-hidden="true" />{t({ key })}</li>)}</ul><p>{t({ key: "schedule.upgradeDisabled" })}</p></Dialog>;
}
