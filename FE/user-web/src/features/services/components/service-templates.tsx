import { useRef, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useServiceStore } from "../data/service-context";
import { serviceTemplates } from "../data/service-seed";
import { useServiceMutation } from "../hooks/use-service-mutation";
import type { Service } from "../model/service-types";
import { servicePrice } from "../model/service-values";

// 기능 : 공용 템플릿을 업종별 탐색하고 독립 복사한 실제 저장 ID를 안내한다.
export function ServiceTemplates({ scope, editable, onClose, onEdit }: { scope: PreviewScope; editable: boolean; onClose(): void; onEdit(row: Service): void }) {
  const { store } = useServiceStore(); const mutation = useServiceMutation(); const [catalog] = useState(serviceTemplates); const [industry, setIndustry] = useState(""); const [search, setSearch] = useState(""); const [saved, setSaved] = useState<Service | null>(null); const [active, setActive] = useState(""); const intents = useRef(new Map<string, string>()); const adding = useRef(false);
  const industries = ["Architecture","Marketing","Accounting & Finance","Legal","Design","Coaching","Consulting","Photography & Videography","Sales","Development","Writing","Web Development","Product","Home Services"];
  const visible = catalog.filter(row => (!industry || row.industry === industry) && `${row.name} ${row.description}`.toLowerCase().includes(search.toLowerCase()));
  // 기능 : 탐색기를 닫으면 진행 중 추가만 취소하고 이미 추가한 서비스는 유지한다.
  function close() { mutation.cancel(); onClose(); }
  // 기능 : 첫 추가 대상을 동기 잠금으로 고정하고 실패 재시도와 성공 뒤 새 추가를 구분한다.
  async function add(id: string) {
    if (adding.current || mutation.pending) return;
    adding.current = true;
    try {
      setActive(id); let submission = intents.current.get(id); if (!submission) { submission = crypto.randomUUID(); intents.current.set(id, submission); }
      const result = await mutation.run(async signal => { const row = await store.copy(scope, id, submission, signal); const found = store.current(scope, row.id); if (!found) throw new Error("Saved service could not be found. Please retry."); return found; });
      if (result) { intents.current.delete(id); setSaved(result); }
    } finally { adding.current = false; }
  }
  return <Dialog className="service-templates" title="Service Templates" onClose={close}>
    <div className="service-template-layout"><aside><p>Build up your library of services with our customizable templates.</p><nav aria-label="Template industries"><button className={!industry ? "selected" : ""} onClick={() => setIndustry("")}>All Templates <span>{catalog.length}</span></button>{industries.map(name => <button key={name} className={industry === name ? "selected" : ""} onClick={() => setIndustry(name)}>{name}<span>{catalog.filter(row => row.industry === name).length}</span></button>)}</nav></aside>
      <div><label className="service-template-search"><Search size={22} /><input aria-label="Search templates" placeholder="Search templates" value={search} onChange={event => setSearch(event.target.value)} /><button aria-label="Clear template search" onClick={() => setSearch("")}><X size={20} /></button></label>
        <p className="service-sample-note">Showing available template samples.</p>
        {mutation.error && <p className="service-error" role="alert">{mutation.error} <button disabled={mutation.pending} onClick={() => void add(active)}>Retry addition</button></p>}
        {visible.length === 0 && <p role="status">No templates match this selection.</p>}
        {visible.map(row => <article key={row.id} className="service-template-row" data-template-id={row.id}><div><strong>{row.name}</strong><p>{row.description}</p></div><strong>{servicePrice(row)}</strong><span className="service-category" style={{ color: row.category.color, background: `${row.category.color}12` }}>{row.category.name}</span><button className="service-add" title="Add to library" aria-label={`Add ${row.name} to library`} disabled={!editable || mutation.pending} onClick={() => void add(row.id)}><Plus size={24} /></button></article>)}
      </div></div>
    {saved && <div className="service-toast" role="status" data-service-id={saved.id}>Service added to your library. <button onClick={() => { mutation.cancel(); onEdit(saved); }}>Click to edit</button><button aria-label="Dismiss success" onClick={() => setSaved(null)}><X size={18} /></button></div>}
  </Dialog>;
}
