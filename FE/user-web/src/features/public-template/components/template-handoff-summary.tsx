import type { PublicTemplateSelection } from "@/features/public-web";
import { useLocale } from "@/lib/i18n/use-locale";
import { templateLabel } from "../data/template-copy";

// 기능 : 가입의 템플릿 인계에서 저장된 이름·유형·파일 형식을 현재 언어로 표시한다.
export function TemplateHandoffSummary({ template }: { template: PublicTemplateSelection }) {
  const { locale, t } = useLocale();
  const title = templateLabel(template.title, locale);
  return <section className="template-handoff-summary"><h2>{t({ key: "publicTemplates.selection" })}</h2>
    <dl><dt>{t({ key: "publicTemplates.template" })}</dt><dd lang={title === template.title && locale !== "en" ? "en" : undefined}>{title}</dd>
      <dt>{t({ key: "publicTemplates.type" })}</dt><dd>{templateLabel(template.type, locale)}</dd>
      <dt>{t({ key: "publicTemplates.format" })}</dt><dd>{templateLabel(template.format, locale)}</dd></dl>
    <p>{t({ key: "publicTemplates.selectionNote" })}</p>
  </section>;
}
