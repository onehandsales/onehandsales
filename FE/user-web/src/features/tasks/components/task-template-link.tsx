import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ListPlus } from "lucide-react";
import { useTaskEntry } from "../hooks/use-task-entry";
// 기능 : 템플릿 적용 진입을 한 이력으로 남기고 프로젝트·수정키 링크 동작을 유지한다.
export function TaskTemplateLink({ projectId, children }: { projectId?: string; children?: ReactNode }) {
  const { t } = useLocale();
  const location = useLocation(); const entering = useRef(false); const params = new URLSearchParams(location.search);
  const entry = useTaskEntry(); const frame = useRef<number | null>(null);
  // 기능 : 방문이 끝나면 중복 진입 잠금·단축 안내·예약 처리를 정리한다.
  useEffect(function bindEntry() { entering.current = false; setHint(false); return function cleanup() { if (frame.current !== null) cancelAnimationFrame(frame.current); }; }, [entry.key]);
  const [hint, setHint] = useState(false); const hintId = useId();
  for (const key of ["task", "create", "taskProject", "taskStatus", "templateProject"]) params.delete(key);
  params.set("applyTemplate", "new"); if (projectId) params.set("templateProject", projectId);
  return <Link className={children ? "client-text-action" : "task-template-link"} aria-label={children ? undefined : t({ key: "taskWork.templateAdd" })} aria-describedby={hint && !children ? hintId : undefined} onMouseEnter={() => { if (entry.isCurrent()) setHint(true); }} onMouseLeave={() => setHint(false)} onFocus={() => { if (entry.isCurrent()) setHint(true); }} onBlur={() => setHint(false)} onKeyDown={event => { if (event.key === "Escape" && hint) { event.preventDefault(); setHint(false); } }} to={{ pathname: location.pathname, search: params.toString(), hash: location.hash }} state={{ ...location.state, templateApplyEntry: true }} preventScrollReset onClick={event => { if (!entry.isCurrent()) { event.preventDefault(); return; } if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return; if (event.detail > 1 || entering.current || new URLSearchParams(location.search).has("applyTemplate")) { event.preventDefault(); return; } entering.current = true; frame.current = requestAnimationFrame(() => { frame.current = null; if (entry.isCurrent()) entering.current = false; }); }}>{children ?? <ListPlus size={23} />}{hint && !children && <span id={hintId} role="tooltip" className="task-template-hint">{t({ key: "projectDetail.applyTemplate" })}</span>}</Link>;
}
