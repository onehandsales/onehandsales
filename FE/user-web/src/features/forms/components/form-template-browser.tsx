import { useRef, type KeyboardEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { FilePenLine, Plus, Search, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import type { FormTemplate } from "../model/form-types";
import { formCatalog, formIndustries, formTypes } from "../model/form-catalog";
import { useFormStore } from "../data/form-context";
import { useFormMutation } from "../hooks/use-form-mutation";
import { FormDocument } from "./form-document";
import { FormTemplateCard } from "./form-template-card";

// 기능 : URL의 탐색 조건과 미리보기를 실제 폼 생성 의도에서 분리한다.
export function FormTemplateBrowser({ templates, scope, editable, onClose }: { templates: FormTemplate[]; scope: PreviewScope; editable: boolean; onClose(): void }) {
  const [params] = useSearchParams(); const location = useLocation(); const navigate = useNavigate(); const { store } = useFormStore(); const mutation = useFormMutation();
  const locked = useRef(false);
  const active = useRef<{ id: string | null; intent: string } | null>(null);
  const search = params.get("templateSearch") ?? ""; const type = params.get("templateType") ?? ""; const industry = params.get("templateIndustry") ?? "";
  const tab = params.get("templateTab") ?? "Type"; const mode = params.get("create"); const previewId = params.get("template"); const preview = templates.find(row => row.id === previewId);
  const pageText = params.get("templatePage") ?? "1"; const page = Number(pageText); const catalog = formCatalog(templates, search, type, industry, Number.isInteger(page) ? page : 1);
  const invalid = !["Type", "Industry"].includes(tab) || (!!type && !formTypes.includes(type)) || (!!industry && !formIndustries.includes(industry)) || !/^[1-9]\d*$/.test(pageText) || page > catalog.pages || (!!previewId && !preview);
  // 기능 : 폼 탐색 query만 바꾸고 외부 query·hash·이력 문맥은 보존한다.
  function update(values: Record<string, string | null>, replace = false) { const next = new URLSearchParams(params); Object.entries(values).forEach(([key, value]) => { if (value) next.set(key, value); else next.delete(key); }); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace, state: location.state }); }
  // 기능 : 분류 탭을 방향키·Home·End로 선택하고 현재 버튼에 초점을 유지한다.
  function moveTab(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key) || event.nativeEvent.isComposing) return;
    event.preventDefault(); const name = event.key === "Home" ? "Type" : event.key === "End" ? "Industry" : tab === "Type" ? "Industry" : "Type";
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-tab="${name}"]`)?.focus(); update({ templateTab: name });
  }
  // 기능 : 닫기에서 진행 중 생성을 취소하고 저장 전 선택을 폐기한다.
  function close() { mutation.cancel(); onClose(); }
  // 기능 : 첫 생성 대상과 의도를 고정하고 원본 재조회 후 같은 ID 상세로 이동한다.
  async function apply(id: string | null, retry = false) {
    if (locked.current || mutation.pending || !editable) return;
    locked.current = true;
    try {
    if (!active.current || (!retry && active.current.id !== id)) active.current = { id, intent: crypto.randomUUID() };
    const selection = active.current;
    const result = await mutation.run(async function create(signal) {
      const saved = await store.create(scope, selection.id, selection.intent, signal);
      const found = store.current(scope, saved.id); if (!found) throw new Error("Saved form could not be found. Retry the original selection."); return found;
    });
    if (result) { const next = new URLSearchParams(params); for (const key of ["create", "template", "templateTab", "templateSearch", "templateType", "templateIndustry", "templatePage"]) next.delete(key); void navigate({ pathname: `/app/forms/${encodeURIComponent(result.id)}`, search: next.toString(), hash: location.hash }, { state: location.state }); }
    } finally { locked.current = false; }
  }
  const error = mutation.error && <p className="form-error" role="alert">{mutation.error}<button type="button" disabled={mutation.pending} onClick={() => void apply(active.current?.id ?? null, true)}>Retry creation</button></p>;
  if (mode === "form") return <Dialog title="New Form" className="form-new-dialog" onClose={close}>{error}<div className="form-new-options"><button disabled={!editable || mutation.pending} onClick={() => void apply(null)}><Plus size={42} /><strong>Start from scratch</strong><span>Dive in and create your own with our builder</span></button><button disabled={mutation.pending} onClick={() => update({ create: "template" })}><FilePenLine size={42} /><strong>Use a template</strong><span>Get inspired with one of our pre-made forms</span></button></div></Dialog>;
  return <Dialog title={preview ? `Previewing: ${preview.title}` : "Select a Template"} className="form-template-dialog" onClose={close}>
    {error}{invalid ? <div role="alert">Invalid template view.<button onClick={() => update({ template: null, templateTab: null, templateSearch: null, templateType: null, templateIndustry: null, templatePage: null }, true)}>Reset template view</button></div> : preview ? <><header className="form-preview-toolbar"><button onClick={() => update({ template: null })}>‹ All Templates</button><button className="form-primary" disabled={!editable || mutation.pending || !preview.content} onClick={() => void apply(preview.id)}>{mutation.pending ? "Creating…" : "Use Template"}</button></header>{preview.content ? <FormDocument content={preview.content} previewRequired={preview.previewRequired} /> : <p role="status">The full content of this template is not included in the recorded sample. No form has been created.</p>}</> : <div className="form-template-layout"><aside><p>Get a headstart with one of our customizable templates.</p><div className="form-template-tabs" role="tablist" aria-label="Template classification" onKeyDown={moveTab}>{["Type", "Industry"].map(name => <button key={name} role="tab" id={`form-tab-${name}`} aria-controls="form-template-filters" data-tab={name} tabIndex={tab === name ? 0 : -1} aria-selected={tab === name} onClick={() => update({ templateTab: name })}>{name}</button>)}</div><nav id="form-template-filters" role="tabpanel" aria-labelledby={`form-tab-${tab}`} aria-label="Template filters"><button aria-pressed={!type && !industry} onClick={() => update({ templateType: null, templateIndustry: null, templatePage: null })}>All Templates <span>{catalog.searched.length}</span></button>{(tab === "Type" ? formTypes : formIndustries).map(name => {
      const count = catalog.searched.filter(row => (tab === "Type" ? row.types : row.industries).includes(name)).length;
      return (!search || count > 0) && <button key={name} aria-pressed={(tab === "Type" ? type : industry) === name} onClick={() => update({ templateType: tab === "Type" ? name : null, templateIndustry: tab === "Industry" ? name : null, templatePage: null })}>{name}<span>{count}</span></button>;
    })}</nav>{industry && tab === "Type" && <p className="form-sample-note">Industry filter: {industry}</p>}</aside><div><label className="form-template-search"><Search size={22} /><input aria-label="Search form templates" placeholder="Search templates" value={search} maxLength={200} disabled={mutation.pending} onChange={event => update({ templateSearch: event.target.value, templateType: null, templateIndustry: null, templatePage: null }, true)} /><button aria-label="Clear template search" disabled={mutation.pending} onClick={() => update({ templateSearch: null, templatePage: null }, true)}><X size={20} /></button></label><p className="form-sample-note">Available catalog samples · {catalog.filtered.length} templates. Recorded questions are available for Graphic Design Brief.</p><div className="form-template-grid"><article className="form-template-card form-blank-card"><FilePenLine size={50} /><h3>Blank Form</h3><button className="form-text-action" disabled={!editable || mutation.pending} onClick={() => void apply(null)}>Start from scratch</button></article>{catalog.visible.map(row => <FormTemplateCard key={row.id} row={row} pending={mutation.pending} editable={editable} onPreview={() => update({ template: row.id })} onUse={() => void apply(row.id)} />)}</div>{catalog.filtered.length === 0 && <p role="status">{templates.length === 0 ? "No template samples are available." : "No templates match your search."}</p>}<nav className="form-template-pages" aria-label="Template pages"><button disabled={catalog.page <= 1 || mutation.pending} onClick={() => update({ templatePage: String(catalog.page - 1) })}>Previous</button>{Array.from({ length: catalog.pages }, (_, index) => <button key={index} aria-current={catalog.page === index + 1 ? "page" : undefined} disabled={mutation.pending} onClick={() => update({ templatePage: String(index + 1) })}>{index + 1}</button>)}<button disabled={catalog.page >= catalog.pages || mutation.pending} onClick={() => update({ templatePage: String(catalog.page + 1) })}>Next</button></nav></div></div>}
  </Dialog>;
}
