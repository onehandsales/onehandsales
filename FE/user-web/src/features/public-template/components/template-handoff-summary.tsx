import type { PublicTemplateSelection } from "@/features/public-web";

// 기능 : 공개 선택 정보를 계정 문서 생성·외부 복사 성공과 구분해 인계 화면에 표시한다.
export function TemplateHandoffSummary({ template }: { template: PublicTemplateSelection }) {
  return <section className="template-handoff-summary"><h2>Selected public template</h2><dl><dt>Template</dt><dd>{template.title}</dd><dt>Type</dt><dd>{template.type}</dd><dt>Format</dt><dd>{template.format}</dd></dl><p>Your template selection has been saved.</p></section>;
}
