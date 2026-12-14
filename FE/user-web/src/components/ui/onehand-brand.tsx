import "@/styles/onehand-brand.css";

// 기능 : 기존 손 모양 브랜드 자산과 OneHand CRM 이름을 공개 진입·업무 화면에 동일하게 표시한다.
export function OneHandBrand() {
  return <span className="onehand-brand"><img className="onehand-brand-symbol" src="/brand/logo-mark.svg" alt="" width="36" height="36" /><span>OneHand <span className="onehand-brand-crm">CRM</span></span></span>;
}
