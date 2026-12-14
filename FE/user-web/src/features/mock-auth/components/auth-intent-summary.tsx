import { useLocale } from "@/lib/i18n/use-locale";
import type { PublicIntent } from "@/features/public-web";
import { PlanHandoffSummary } from "@/features/public-commercial";
import { TemplateHandoffSummary } from "@/features/public-template";
import { InvoiceHandoffSummary } from "@/features/public-invoice";

// 기능 : 가입 전후 동일하게 선택한 공개 정보만 보여 주며 구독·문서 생성 성공으로 표현하지 않는다.
export function AuthIntentSummary({ intent }: { intent?: PublicIntent }) {
  const { t } = useLocale();
  if (!intent || (!intent.email && !intent.selection && !intent.template && !intent.invoice)) return null;
  const title = t({ key: intent.selection ? "commercialSite.selectionTitle" : "resources.selectionTitle" });
  return <aside className="auth-intent" aria-label={title}><h2>{title}</h2>
    {intent.email && <p>{intent.email}</p>}
    {intent.selection && <PlanHandoffSummary selection={intent.selection} />}
    {intent.template && <TemplateHandoffSummary template={intent.template} />}
    {intent.invoice && <InvoiceHandoffSummary invoice={intent.invoice} />}
  </aside>;
}
