import { OneHandBrand } from "@/components/ui/onehand-brand";
import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { Check,CircleHelp } from "lucide-react";
import type { KeyboardEvent } from "react";
import { useState } from "react";

import { useAccountComposition } from "../hooks/use-account-composition";

const benefits = ["personal.modeManage", "personal.modeOnboard", "personal.modePay", "personal.modeUnlimited"] as const;
// 기능 : 원본 Business 선택 안내에서 멈추고 계정 활성화·구독 구매를 실행하지 않는다.
export function ClientModeGate({ onClose, isCurrent, canRestoreFocus, entryKey }: { onClose: () => void; isCurrent: () => boolean; canRestoreFocus: () => boolean; entryKey: string }) {
  const { t } = useLocale();
  const [boundary, setBoundary] = useState(false); const composition = useAccountComposition(entryKey, isCurrent);
  // 기능 : 선택 버튼과 도움말은 이번 목 종료 범위만 알리고 저장 성공을 표시하지 않는다.
  function explainBoundary() { if (isCurrent() && !composition.blocked()) setBoundary(true); }
  // 기능 : 조합 중 Enter/Space를 버튼 실행으로 전달하지 않는다.
  function guardComposition(event: KeyboardEvent<HTMLDivElement>) { if ((event.key === "Enter" || event.key === " ") && (composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }
  return <Dialog className="client-mode-gate" title={t({ key: "personal.modePlanTitle" })} canRestoreFocus={canRestoreFocus} onClose={onClose}>
    <OneHandBrand />
    <div className="client-mode-plan" onCompositionStart={event => { event.stopPropagation(); composition.start(); }} onCompositionEnd={event => { event.stopPropagation(); composition.end(); }} onKeyDown={event => { if (event.key === "Enter" || event.key === " " || event.keyCode === 229) event.stopPropagation(); guardComposition(event); }}>
      <section className="client-mode-business" aria-labelledby="client-mode-business-title">
        <span className="client-mode-plan-check"><Check aria-hidden="true" size={18}/></span>
        <p>{t({ key: "personal.modePlanIntro" })}</p><h3 id="client-mode-business-title">Business</h3><hr/>
        <h4>{t({ key: "personal.modeBenefits" })}</h4><ul>{benefits.map(benefit => <li key={benefit}><Check size={18} aria-hidden="true"/>{t({ key: benefit })}</li>)}</ul>
      </section>
      <button type="button" className="client-mode-choose" onClick={explainBoundary} aria-describedby="client-mode-boundary">{t({ key: "personal.modeChoose" })}</button>
      <p id="client-mode-boundary" className="client-mode-boundary" role="status">{boundary ? t({ key: "personal.modeUnavailable" }) : t({ key: "personal.modeUnchanged" })}</p>
      <button type="button" className="client-mode-help" aria-label={t({ key: "personal.modeName" })} onClick={explainBoundary}><CircleHelp aria-hidden="true"/></button>
    </div>
  </Dialog>;
}
