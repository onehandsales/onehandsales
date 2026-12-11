import { useLocale } from "@/lib/i18n/use-locale";
import { useId, useState } from "react";
import { CheckCircle2, Plus, Search, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useServiceTemplates } from "../hooks/use-service-templates";
import type { Service } from "../model/service-types";
import { servicePrice } from "../model/service-values";

const industries = [
  ["Architecture", "service.indArchitecture"], ["Marketing", "service.indMarketing"],
  ["Accounting & Finance", "service.indFinance"], ["Legal", "service.indLegal"],
  ["Design", "service.indDesign"], ["Coaching", "service.indCoaching"], ["Consulting", "service.indConsulting"],
  ["Photography & Videography", "service.indPhotography"], ["Sales", "service.indSales"],
  ["Development", "service.indDevelopment"], ["Writing", "service.indWriting"], ["Web Development", "service.indWeb"],
  ["Product", "service.indProduct"], ["Home Services", "service.indHome"],
] as const;

// 기능 : 공용 템플릿을 업종별 탐색하고 독립 복사한 실제 저장 ID를 안내한다.
export function ServiceTemplates({ scope, editable, onClose, onEdit }: { scope: PreviewScope; editable: boolean; onClose(): void; onEdit(row: Service): void }) {
  const { t, locale } = useLocale();
  const templates = useServiceTemplates(scope, onClose, onEdit);
  const { catalog, industry, search, saved, mutation } = templates;
  const visible = catalog.filter(row => (!industry || row.industry === industry) && `${row.name} ${row.description}`.toLowerCase().includes(search.toLowerCase()));
  return <Dialog className="service-templates" title={t({ key: "service.templateTitle" })} onClose={templates.close}>
    <div ref={templates.browser} className="service-template-layout" onCompositionStart={templates.composition.start} onCompositionEnd={templates.composition.end} onKeyDown={templates.keyDown}><aside><p>{t({ key: "service.templateHint" })}</p><nav aria-label={t({ key: "service.industries" })}><button type="button" className={!industry ? "selected" : ""} onClick={() => templates.changeIndustry("")}>{t({ key: "service.allTemplates" })} <span>{catalog.length}</span></button>{industries.map(([name, key]) => <button type="button" key={name} className={industry === name ? "selected" : ""} onClick={() => templates.changeIndustry(name)}>{t({ key })}<span>{catalog.filter(row => row.industry === name).length}</span></button>)}</nav></aside>
      <div><label className="service-template-search"><Search size={22} aria-hidden="true" /><input aria-label={t({ key: "service.templateSearch" })} placeholder={t({ key: "service.templateSearch" })} value={search} onChange={event => templates.changeSearch(event.target.value)} /><button type="button" aria-label={t({ key: "service.templateClear" })} onClick={templates.clearSearch}><X size={20} aria-hidden="true" /></button></label>
        <div ref={templates.additionStatus} tabIndex={-1} aria-label={t({ key: "service.additionStatus" })} aria-busy={mutation.pending}>{templates.failed && mutation.error && <p className="service-error" role="alert">{t({ key: templates.failed.saved ? "service.savedReadError" : "service.copyError" })} <button type="button" ref={templates.retryButton} disabled={mutation.pending} onClick={templates.retry}>{t({ key: "service.copyRetry" })}</button></p>}</div>
        {visible.length === 0 && <p role="status">{t({ key: "service.templateEmpty" })}</p>}
        {visible.map(row => <article key={row.id} className="service-template-row" data-template-id={row.id}><div><strong>{row.name}</strong><p>{row.description}</p></div><strong>{servicePrice(row, locale)}</strong><span className="service-category" style={{ color: row.category.color, background: `${row.category.color}12` }}>{row.category.name}</span><TemplateAdd current={templates.current} name={row.name} disabled={!editable || mutation.pending} onAdd={() => void templates.add(row.id)} /></article>)}
      </div></div>
    {saved && <div ref={templates.notice} className="service-toast" role="status" data-service-id={saved.id}><CheckCircle2 aria-hidden="true" size={18} />{t({ key: "service.copied" })} <button type="button" ref={templates.savedButton} onClick={templates.editSaved}>{t({ key: "service.editCopied" })}</button><button type="button" aria-label={t({ key: "service.dismissCopy" })} onClick={templates.dismiss}><X size={18} /></button></div>}
  </Dialog>;
}

// 기능 : 원본 Add to library 안내를 포인터와 키보드 초점에서 같은 버튼에 연결한다.
function TemplateAdd({ name, disabled, current, onAdd }: { name: string; disabled: boolean; current(): boolean; onAdd(): void }) {
  const { t } = useLocale();
  const id = useId(); const [dismissed, setDismissed] = useState(false);
  // 기능 : 현재 표시의 새 포인터·초점 진입에서만 안내를 다시 허용한다.
  function show() { if (current()) setDismissed(false); }
  // 기능 : Escape는 안내만 닫고 같은 키로 상위 탐색기를 닫지 않는다.
  function keyDown(event: React.KeyboardEvent) { if (current() && event.key === 'Escape' && !dismissed) { event.preventDefault(); event.stopPropagation(); setDismissed(true); } }
  return <span className="service-add-control" onPointerEnter={show} onFocus={show} onKeyDown={keyDown}><button type="button" className="service-add" aria-label={t({ key: "service.addTemplate", values: { name } })} aria-describedby={id} disabled={disabled} onClick={onAdd}><Plus size={24} aria-hidden="true" /></button><span id={id} role="tooltip" hidden={dismissed} className="service-add-tooltip">{t({ key: "service.addToLibrary" })}</span></span>;
}
