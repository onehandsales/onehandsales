import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";

// 기능 : 자동화 실행 폼과 구분한 소개 카드의 시작 조건·실행 예시와 제한 진입을 표시한다.
export function ClientAutomationsTab({ onUnavailable }: { onUnavailable: (name: string) => void }) {
  const { t } = useLocale();
  return <div className="clients-body"><section className="client-automation">
    <div className="client-automation-art" role="img" aria-label={t({ key: "clientAuto.illustration" })}>
      <div><h3>{t({ key: "clientAuto.new" })}</h3><p>{t({ key: "clientAuto.trigger" })}</p><span>{t({ key: "clientAuto.contract" })} <ChevronDown size={15} aria-hidden="true" /></span></div>
      <div><h3>{t({ key: "clientAuto.action" })}</h3><span>{t({ key: "clientAuto.meeting" })} <ChevronDown size={15} aria-hidden="true" /></span></div>

    </div>
    <div className="client-automation-description"><h2>{t({ key: "clientAuto.title" })}</h2><p>{t({ key: "clientAuto.description" })}</p><Button className="client-primary" onClick={() => onUnavailable("New Automation")}>{t({ key: "clientAuto.new" })}</Button></div>
    <p className="client-automation-support">{t({ key: "clientAuto.questions" })} <Link to="/support">{t({ key: "clientAuto.support" })}</Link></p>
  </section></div>;
}
