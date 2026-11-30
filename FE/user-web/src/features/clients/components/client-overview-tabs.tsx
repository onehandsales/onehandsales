import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";

// 기능 : 자동화 실행 폼과 구분한 원본 소개 카드의 겹친 예시·잎·장식·문구를 표시한다.
export function ClientAutomationsTab({ onUnavailable }: { onUnavailable: (name: string) => void }) {
  return <div className="clients-body"><section className="client-automation">
    <div className="client-automation-art" role="img" aria-label="Illustration of an example automation">
      <div><h3>New Automation</h3><p>Triggered</p><span>When a contract is signed <ChevronDown size={15} aria-hidden="true" /></span></div>
      <div><h3>Action</h3><span>Schedule a meeting <ChevronDown size={15} aria-hidden="true" /></span></div>
      {/* 이유 : 원본 개별 자산이 없어 윤곽을 재구성하며 원본 SVG 동일성으로 판정하지 않는다. */}
      <svg className="client-automation-leaf" viewBox="0 0 200 100" aria-hidden="true"><path d="M3 6C67 3 125 20 166 69L194 96C178 86 165 78 151 80C87 89 44 58 3 6Z" fill="#80a465" /><path d="M3 6C67 3 125 20 166 69L194 96C127 53 57 24 3 6Z" fill="#61875d" /><path d="m44 31 13 20m12-7 14 20m9-10 18 19m10-6 13 11" stroke="#a4b98b" strokeWidth="3" /></svg>
    </div>
    <div className="client-automation-description"><h2>Workflow Automation</h2><p>Set up custom actions to be performed automatically on your behalf -- from sending welcome emails to requesting client intake forms.</p><button className="client-primary" onClick={() => onUnavailable("New Automation")}>New Automation</button></div>
    <p className="client-automation-support">Have questions? <Link to="/support">Contact Support</Link></p>
  </section></div>;
}
