import { formCategoryLabel } from "../model/form-copy";
import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { FilePenLine,Plus,Search,X } from "lucide-react";
import type { KeyboardEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { useFormCreation } from "../hooks/use-form-creation";
import { formCatalog,formIndustries,formTypes } from "../model/form-catalog";
import type { FormTemplate } from "../model/form-types";
import { FormDocument } from "./form-document";
import { FormTemplateCard } from "./form-template-card";

// 기능 : URL의 탐색 조건과 미리보기를 실제 폼 생성 의도에서 분리한다.
export function FormTemplateBrowser({ templates, scope, editable, onClose, onCreated }: { templates: FormTemplate[]; scope: PreviewScope; editable: boolean; onClose(): void; onCreated(id: string): void }) {
  const { t, locale } = useLocale();
  const [params] = useSearchParams(); const creation = useFormCreation(scope, editable, onClose, onCreated);
  const { mutation, entry, apply, close, update } = creation;
  const blocked = mutation.pending || !!creation.savedId;
  const search = params.get("templateSearch") ?? ""; const type = params.get("templateType") ?? ""; const industry = params.get("templateIndustry") ?? "";
  const tab = params.get("templateTab") ?? "Type"; const mode = params.get("create"); const previewId = params.get("template"); const preview = templates.find(row => row.id === previewId);
  const pageText = params.get("templatePage") ?? "1"; const page = Number(pageText); const catalog = formCatalog(templates, search, type, industry, Number.isInteger(page) ? page : 1);
  const invalid = !["Type", "Industry"].includes(tab) || (!!type && !formTypes.includes(type)) || (!!industry && !formIndustries.includes(industry)) || !/^[1-9]\d*$/.test(pageText) || page > catalog.pages || (!!previewId && !preview);
  // 기능 : 분류 탭을 방향키·Home·End로 선택하고 현재 버튼에 초점을 유지한다.
  function moveTab(event: KeyboardEvent<HTMLDivElement>) {
    if (!entry.isCurrent() || mutation.isBusy() || creation.composition.blocked() || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key) || event.nativeEvent.isComposing) return;
    event.preventDefault(); const name = event.key === "Home" ? "Type" : event.key === "End" ? "Industry" : tab === "Type" ? "Industry" : "Type";
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-tab="${name}"]`)?.focus(); update({ templateTab: name });
  }
  // 기능 : 카탈로그의 실제 조건과 표시 이름을 분리한다.
  function categoryName(value: string) {
    const key = formCategoryLabel(value);
    return key ? t({ key }) : value;
  }
  const error = <>{mutation.error && <p className="form-error" role="alert">{locale === "en" ? mutation.error : t({ key: "formEditor.failure" })}<button type="button" disabled={blocked} onClick={() => void apply(null, true)}>{t({ key: "formEditor.retryCreate" })}</button></p>}{creation.lookupError && <p className="form-error" role="alert">{t({ key: "formEditor.createdHint" })} {locale === "en" ? creation.lookupError : null}<button onClick={creation.retryLookup}>{t({ key: "formEditor.retrySaved" })}</button></p>}</>;
  const inputHandlers = { onCompositionStart: creation.composition.start, onCompositionEnd: creation.endComposition, onKeyDownCapture: creation.keyDown };
  if (mode === "form") return <Dialog title={t({ key: "formEditor.new" })} className="form-new-dialog" onClose={close} canRestoreFocus={entry.isCurrent}><div {...inputHandlers}>{error}<div className="form-new-options"><button disabled={!editable || blocked} onClick={() => void apply(null)}><Plus size={42} /><strong>{t({ key: "formEditor.blank" })}</strong><span>{t({ key: "formEditor.blankHint" })}</span></button><button disabled={blocked} onClick={() => update({ create: "template" })}><FilePenLine size={42} /><strong>{t({ key: "formEditor.template" })}</strong><span>{t({ key: "formEditor.templateHint" })}</span></button></div></div></Dialog>;
  return <Dialog title={preview ? t({ key: "formEditor.previewing", values: { title: preview.title } }) : t({ key: "formEditor.pickTemplate" })} className="form-template-dialog" onClose={close} canRestoreFocus={entry.isCurrent}>
    <div {...inputHandlers}>{error}{invalid ? <div role="alert">{t({ key: "formEditor.invalidTemplate" })}<button onClick={() => update({ template: null, templateTab: null, templateSearch: null, templateType: null, templateIndustry: null, templatePage: null }, true)}>{t({ key: "formEditor.resetTemplate" })}</button></div> : preview ? <><header className="form-preview-toolbar"><button onClick={() => update({ template: null })}>{t({ key: "formEditor.allBack" })}</button><button className="form-primary" disabled={!editable || blocked || !preview.content} onClick={() => void apply(preview.id)}>{mutation.pending ? t({ key: "formEditor.creating" }) : t({ key: "formEditor.useTemplate" })}</button></header>{preview.content ? <FormDocument content={preview.content} previewRequired={preview.previewRequired} /> : <p role="status">{t({ key: "formEditor.templateUnavailable" })}</p>}</> : <div className="form-template-layout"><aside><div className="form-template-tabs" role="tablist" aria-label={t({ key: "formEditor.classification" })} onKeyDown={moveTab}>{["Type", "Industry"].map(name => <button key={name} role="tab" id={`form-tab-${name}`} aria-controls="form-template-filters" data-tab={name} tabIndex={tab === name ? 0 : -1} aria-selected={tab === name} onClick={() => update({ templateTab: name })}>{categoryName(name)}</button>)}</div><nav id="form-template-filters" role="tabpanel" aria-labelledby={`form-tab-${tab}`} aria-label={t({ key: "formEditor.filters" })}><button aria-pressed={!type && !industry} onClick={() => update({ templateType: null, templateIndustry: null, templatePage: null })}>{t({ key: "formEditor.allTemplates" })} <span>{catalog.searched.length}</span></button>{(tab === "Type" ? formTypes : formIndustries).map(name => {
      const count = catalog.searched.filter(row => (tab === "Type" ? row.types : row.industries).includes(name)).length;
      return (!search || count > 0) && <button key={name} aria-pressed={(tab === "Type" ? type : industry) === name} onClick={() => update({ templateType: tab === "Type" ? name : null, templateIndustry: tab === "Industry" ? name : null, templatePage: null })}>{categoryName(name)}<span>{count}</span></button>;
    })}</nav>{industry && tab === "Type" && <p className="form-sample-note">{t({ key: "formEditor.industry" })} {categoryName(industry)}</p>}</aside><div><label className="form-template-search"><Search size={22} /><input aria-label={t({ key: "formEditor.search" })} placeholder={t({ key: "formEditor.searchHint" })} value={creation.searchDraft} maxLength={200} disabled={blocked} onChange={event => creation.changeSearch(event.target.value)} /><button aria-label={t({ key: "formEditor.clearSearch" })} disabled={blocked} onClick={() => update({ templateSearch: null, templatePage: null }, true)}><X size={20} /></button></label><p className="form-sample-note">{t({ key: "formEditor.templateCount", values: { count: catalog.filtered.length } })} </p><div className="form-template-grid"><article className="form-template-card form-blank-card"><FilePenLine size={50} /><h3>{t({ key: "formEditor.blankForm" })}</h3><button className="form-text-action" disabled={!editable || blocked} onClick={() => void apply(null)}>{t({ key: "formEditor.blank" })}</button></article>{catalog.visible.map(row => <FormTemplateCard key={row.id} row={row} pending={blocked} editable={editable} isCurrent={entry.isCurrent} onPreview={() => update({ template: row.id })} onUse={() => void apply(row.id)} />)}</div>{catalog.filtered.length === 0 && <p role="status">{templates.length === 0 ? t({ key: "formEditor.noTemplates" }) : t({ key: "formEditor.noMatches" })}</p>}<nav className="form-template-pages" aria-label={t({ key: "formEditor.pages" })}><button disabled={catalog.page <= 1 || blocked} onClick={() => update({ templatePage: String(catalog.page - 1) })}>{t({ key: "formEditor.previous" })}</button>{Array.from({ length: catalog.pages }, (_, index) => <button key={index} aria-current={catalog.page === index + 1 ? "page" : undefined} disabled={blocked} onClick={() => update({ templatePage: String(index + 1) })}>{index + 1}</button>)}<button disabled={catalog.page >= catalog.pages || blocked} onClick={() => update({ templatePage: String(catalog.page + 1) })}>{t({ key: "formEditor.next" })}</button></nav></div></div>}
    </div></Dialog>;
}
