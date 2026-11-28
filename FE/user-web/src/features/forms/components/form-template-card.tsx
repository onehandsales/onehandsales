import { useState } from "react";
import type { FormTemplate } from "../model/form-types";
const thumbnail = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="390" height="164" viewBox="0 0 390 164"><rect width="390" height="164" fill="#edf2ef"/><path d="M0 0h390v75H0z" fill="#bc9683"/><path d="M0 70Q130-20 390 55V0H0" fill="#d1b4a2"/><rect x="55" y="35" width="280" height="129" fill="white"/><path d="M74 55h170m-170 13h230m-230 23h94m26 0h94m-214 27h214m-214 23h214" stroke="#bdc6c1" stroke-width="3"/></svg>');
// 기능 : 썸네일 로딩·실패를 카드 본문 및 적용 실패와 구분한다.
export function FormTemplateCard({ row, pending, editable, onPreview, onUse }: { row: FormTemplate; pending: boolean; editable: boolean; onPreview(): void; onUse(): void }) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading"); const [attempt, setAttempt] = useState(0);
  return <article className="form-template-card" data-template-id={row.id}>
    <button type="button" className="form-template-preview" onClick={onPreview} aria-label={`Preview ${row.title}`}>
      {status !== "error" && <img key={attempt} src={thumbnail} alt="" onLoad={() => setStatus("ready")} onError={() => setStatus("error")} />}
      {status === "loading" && <span className="form-thumbnail-state" role="status">Loading preview…</span>}
      {status === "error" ? <span>Preview image unavailable</span> : <span className="form-hover-preview">Preview</span>}
    </button>
    {status === "error" && <button type="button" onClick={() => { setStatus("loading"); setAttempt(value => value + 1); }}>Retry image</button>}
    <h3 title={row.title}>{row.title}</h3><button className="form-text-action" type="button" disabled={pending || !editable || !row.content} onClick={onUse} title={row.content ? undefined : "Full template content is not recorded."}>Use Template</button>
  </article>;
}
