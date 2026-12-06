import { useState } from "react";
import type { KeyboardEvent } from "react";
import { Check, CircleHelp } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";

import { useAccountComposition } from "../hooks/use-account-composition";

const benefits = ["Subcontractor Management", "Subcontractor Onboarding", "Subcontractor Payments", "Unlimited Subcontractors"];
// 기능 : 원본 Business 선택 안내에서 멈추고 계정 활성화·구독 구매를 실행하지 않는다.
export function ClientModeGate({ onClose, isCurrent, canRestoreFocus, entryKey }: { onClose: () => void; isCurrent: () => boolean; canRestoreFocus: () => boolean; entryKey: string }) {
  const [boundary, setBoundary] = useState(false); const composition = useAccountComposition(entryKey, isCurrent);
  // 기능 : 선택 버튼과 도움말은 이번 목 종료 범위만 알리고 저장 성공을 표시하지 않는다.
  function explainBoundary() { if (isCurrent() && !composition.blocked()) setBoundary(true); }
  // 기능 : 조합 중 Enter/Space를 버튼 실행으로 전달하지 않는다.
  function guardComposition(event: KeyboardEvent<HTMLDivElement>) { if ((event.key === "Enter" || event.key === " ") && (composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }
  return <Dialog className="client-mode-gate" title="Choose your subscription plan" canRestoreFocus={canRestoreFocus} onClose={onClose}>
    <img className="client-mode-gate-logo" src="/bonsai-auth/logo.png" alt="bonsai"/>
    <img className="client-mode-leaves client-mode-leaves-right" src="/bonsai-company/636e402149cf125413320bca_branch%202.webp" alt=""/>
    <img className="client-mode-leaves client-mode-leaves-left" src="/bonsai-company/636e402149cf125413320bca_branch%202.webp" alt=""/>
    <div className="client-mode-plan" onCompositionStart={event => { event.stopPropagation(); composition.start(); }} onCompositionEnd={event => { event.stopPropagation(); composition.end(); }} onKeyDown={event => { if (event.key === "Enter" || event.key === " " || event.keyCode === 229) event.stopPropagation(); guardComposition(event); }}>
      <section className="client-mode-business" aria-labelledby="client-mode-business-title">
        <span className="client-mode-plan-check"><Check aria-hidden="true" size={18}/><span className="sr-only">Business is highlighted in this preview</span></span>
        <p>For teams and agencies</p><h3 id="client-mode-business-title">Business</h3><hr/>
        <h4>Included in Business:</h4><ul>{benefits.map(benefit => <li key={benefit}><Check size={18} aria-hidden="true"/>{benefit}</li>)}</ul>
      </section>
      <button type="button" className="client-mode-choose" onClick={explainBoundary} aria-describedby="client-mode-boundary">Choose Business</button>
      <p id="client-mode-boundary" className="client-mode-boundary" role="status">{boundary ? "This local preview stops at plan selection. No purchase or account mode change has been made." : "Local preview — no purchase or mode change."}</p>
      <button type="button" className="client-mode-help" aria-label="About this local preview" onClick={explainBoundary}><CircleHelp aria-hidden="true"/></button>
    </div>
  </Dialog>;
}
