import { useContext, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { Search, LoaderCircle } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { usePreviewEnvironment } from "@/features/preview";
import { SearchContext } from "../data/search-context";
import { normalizeSearch, searchIdentity, type SearchItem } from "../model/search-types";
import "./global-search.css";

// 기능 : 상단 진입과 충돌 없는 단축키를 같은 모달 수명에 연결한다.
export function GlobalSearch() {
  const [open, setOpen] = useState(false); const location = useLocation(); const { state } = usePreviewEnvironment();
  useEffect(function closePreviousContext() { setOpen(false); }, [location.key, state.revision]);
  useEffect(function bindShortcut() {
    // 기능 : 입력·다른 모달·IME에서 단축키를 가로채지 않는다.
    function key(event: KeyboardEvent) { if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k" || event.isComposing || event.keyCode === 229 || event.repeat || document.querySelector("dialog[open]") || (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable="true"]'))) return; event.preventDefault(); setOpen(true); }
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  }, []);
  return <><button className="app-search global-search-trigger" onClick={() => setOpen(true)} aria-haspopup="dialog"><Search size={22} aria-hidden="true"/><span>Search</span></button>{open && <SearchDialog onClose={() => setOpen(false)}/>}</>;
}

// 기능 : 입력 초안·조회 중·확정 결과와 키보드 선택을 분리하고 오래된 결과의 이동을 막는다.
function SearchDialog({ onClose }: { onClose: () => void }) {
  const store = useContext(SearchContext); if (!store) throw new Error("Search provider required");
  const version = useSyncExternalStore(store.subscribe, store.getSnapshot); const { state } = usePreviewEnvironment();
  const location = useLocation(); const navigate = useNavigate(); const listId = useId(); const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(""); const [committed, setCommitted] = useState(""); const [composing, setComposing] = useState(false); const [selected, setSelected] = useState(0);
  const scope = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision };
  useEffect(function focusSearch() { const id = requestAnimationFrame(() => input.current?.focus()); return () => cancelAnimationFrame(id); }, []);
  useEffect(function delayInput() { if (composing) return; const id = setTimeout(() => { setCommitted(normalizeSearch(draft)); setSelected(0); }, 200); return () => clearTimeout(id); }, [draft, composing]);
  const query = useQuery({ queryKey: ["mock-global-search", scope.actorId, scope.workspaceId, scope.revision, version, committed], queryFn: ({ signal }) => store.read(scope, committed, signal), gcTime: 0, retry: false });
  const busy = composing || normalizeSearch(draft) !== committed || query.isFetching;
  const rows = query.data ?? []; const navigation = !!committed && "contracts".includes(committed) && !query.isError;
  const count = rows.length + (navigation ? 1 : 0); const active = Math.min(selected, Math.max(0, count - 1));
  // 기능 : 확인된 최신 종류/ID만 상세로 전달하며 복귀 URL 전체를 별도 문맥에 보존한다.
  function choose(row?: SearchItem) { if (busy || query.isError || !query.data || store!.getSnapshot() !== version) return; const path = row?.path ?? "/app/contracts"; onClose(); void navigate(path, { state: { searchReturn: { actorId: scope.actorId, workspaceId: scope.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state }, ...(row?.kind === "Task" ? { taskPanelEntry: true } : {}) } }); }
  return <Dialog title="Search Bonsai" className="global-search-dialog" onClose={onClose} footer={<><kbd>⌘</kbd> <kbd>K</kbd> to open <kbd>ESC</kbd> to close</>}>
    <div className="global-search-input"><Search aria-hidden="true"/><input ref={input} aria-label="Search Bonsai" placeholder="Search…" value={draft} maxLength={500} role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls={listId} aria-activedescendant={!busy && !query.isError && count ? `${listId}-${active}` : undefined} onChange={event => { setDraft(event.target.value); setSelected(0); }} onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)} onKeyDown={event => { if (event.nativeEvent.isComposing || composing || event.keyCode === 229) return; if (["ArrowDown", "ArrowUp"].includes(event.key) && !busy && count) { event.preventDefault(); setSelected((active + (event.key === "ArrowDown" ? 1 : count - 1)) % count); } else if (event.key === "Enter") { event.preventDefault(); if (count && !busy) choose(navigation && active === 0 ? undefined : rows[active - (navigation ? 1 : 0)]); } }}/>{busy && <LoaderCircle aria-hidden="true" className="search-spinner"/>}</div>
    {!draft.trim() && <h3>Recently Viewed</h3>}
    {busy && <p role="status" className="search-status">Searching… Results are not selectable yet.</p>}
    {query.isError && !busy && <div role="alert" className="search-status">{query.error.message}<button onClick={() => void query.refetch()}>Retry search</button></div>}
    <div id={listId} role="listbox" aria-label={committed ? "Search results" : "Recently Viewed"} aria-busy={busy} className="global-search-results">
      {navigation && <button id={`${listId}-0`} role="option" aria-selected={active === 0} disabled={busy || query.isError} onFocus={() => setSelected(0)} onMouseEnter={() => setSelected(0)} onClick={() => choose()}><span className="search-kind">Go To →</span><strong>Contracts</strong></button>}
      {!query.isError && rows.map((row, index) => { const position = index + (navigation ? 1 : 0); return <button key={searchIdentity(row)} id={`${listId}-${position}`} role="option" aria-selected={active === position} disabled={busy} onFocus={() => setSelected(position)} onMouseEnter={() => setSelected(position)} onClick={() => choose(row)} data-search-kind={row.kind} data-search-id={row.id}><span><strong>{row.title}</strong><small>{row.relation}</small></span><span className="search-row-meta"><b className="search-kind">{row.kind}</b><small>{row.detail}</small></span></button>; })}
    </div>
    {!busy && !query.isError && !count && <p role="status" className="search-status">{committed ? "No results found." : "No recently viewed items yet."}</p>}
  </Dialog>;
}

// 기능 : 대시보드 별칭을 표준화하고 검색 상세 이동 전의 query·hash·state를 같은 사용자·작업공간에 복원한다.
export function SearchReturn() {
  const location = useLocation(); const navigate = useNavigate(); const { state } = usePreviewEnvironment(); const origin = location.state?.searchReturn;
  const pathname = typeof origin?.pathname === "string" && /^\/app\/*$/i.test(origin.pathname) ? "/app" : origin?.pathname;
  if (!origin || origin.workspaceId !== state.workspaceId || origin.actorId !== state.session?.id || typeof pathname !== "string" || (pathname !== "/app" && !pathname.startsWith("/app/")) || typeof origin.search !== "string" || typeof origin.hash !== "string") return null;
  return <button className="search-return" onClick={() => void navigate({ pathname, search: origin.search, hash: origin.hash }, { state: origin.state })}>Back to search origin</button>;
}
