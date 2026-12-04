import { useContext, useEffect, useId, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Search, LoaderCircle } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { usePreviewEnvironment } from "@/features/preview";
import { SearchContext } from "../data/search-context";
import { searchIdentity } from "../model/search-types";
import { searchOrigin } from "../model/search-return";
import { useSearchEntry } from "../hooks/use-search-entry";
import { useSearchDialog } from "../hooks/use-search-dialog";
import "./global-search.css";

// 기능 : 검색 버튼·단축키와 각 열기의 취소 신호를 실제 방문 수명에 연결한다.
export function GlobalSearch() {
  const entry = useSearchEntry();
  const [opening, setOpening] = useState<{ key: string; controller: AbortController } | null>(null);
  const opened = useRef<typeof opening>(null);
  useEffect(function closePreviousVisit() {
    if (opened.current?.key !== entry.key) { opened.current?.controller.abort(); opened.current = null; setOpening(null); }
    // 기능 : 셸 이탈이나 StrictMode 정리에서 열려 있던 검색 조회를 중단한다.
    return function dispose() { opened.current?.controller.abort(); opened.current = null; };
  }, [entry.key]);
  // 기능 : 현재 방문에 다른 모달이 없을 때만 새 검색을 연다.
  function open() {
    if (!entry.isCurrent() || opened.current || document.querySelector("dialog[open]")) return;
    const next = { key: entry.key, controller: new AbortController() }; opened.current = next; setOpening(next);
  }
  // 기능 : 닫기를 즉시 확정하여 이전 결과·닫기 이벤트가 재열린 검색에 작용하지 못하게 한다.
  function close() {
    if (!entry.isCurrent() || !opening || opened.current !== opening || opening.controller.signal.aborted) return false;
    opening.controller.abort(); opened.current = null; setOpening(null); return true;
  }
  useEffect(function bindShortcut() {
    // 기능 : 입력·다른 모달·IME·반복 키에서는 검색 단축키를 가로채지 않는다.
    function key(event: KeyboardEvent) { if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k" || event.isComposing || event.keyCode === 229 || event.repeat || (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))) return; if (entry.isCurrent() && !opened.current && !document.querySelector("dialog[open]")) { event.preventDefault(); const next = { key: entry.key, controller: new AbortController() }; opened.current = next; setOpening(next); } }
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  }, [entry]);
  return <><button type="button" className="app-search global-search-trigger" onClick={open} aria-haspopup="dialog"><Search size={22} aria-hidden="true"/><span>Search</span></button>{opening && opening.key === entry.key && <SearchDialog controller={opening.controller} onClose={close}/>}</>;
}

// 기능 : 검색 상태와 확정 결과를 표시하고 입력·결과의 접근 가능한 선택을 연결한다.
function SearchDialog({ controller, onClose }: { controller: AbortController; onClose: () => boolean }) {
  const search = useSearchDialog(controller, onClose); const listId = useId();
  const { rows, navigation, active, busy, count, query } = search;
  return <Dialog title="Search Bonsai" className="global-search-dialog" onClose={onClose} footer={<><kbd>⌘</kbd> <kbd>K</kbd> to open <kbd>ESC</kbd> to close</>}>
    <div onKeyDown={search.keyDown}>
      <div className="global-search-input"><Search aria-hidden="true"/><input ref={search.input} aria-label="Search Bonsai" placeholder="Search…" value={search.draft} maxLength={500} role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls={listId} aria-activedescendant={!busy && !query.isError && count ? `${listId}-${active}` : undefined} onChange={search.change} onCompositionStart={search.startComposition} onCompositionEnd={search.endComposition}/>{busy && <LoaderCircle aria-hidden="true" className="search-spinner"/>}</div>
      {!search.draft.trim() && <h3>Recently Viewed</h3>}
      {busy && <p role="status" className="search-status">Searching… Results are not selectable yet.</p>}
      {query.isError && !busy && <div role="alert" className="search-status">{query.error.message}<button type="button" onClick={search.retry}>Retry search</button></div>}
      <div id={listId} role="listbox" aria-label={search.committed ? "Search results" : "Recently Viewed"} aria-busy={busy} className="global-search-results">
        {navigation && <button type="button" className="search-navigation" id={`${listId}-0`} role="option" aria-selected={active === 0} disabled={busy || query.isError} onFocus={() => search.select(0)} onMouseEnter={() => search.select(0)} onClick={() => search.choose()}><span className="search-kind">Go To →</span><strong>Contracts</strong></button>}
        {!query.isError && rows.map((row, index) => { const position = index + (navigation ? 1 : 0); return <button type="button" key={searchIdentity(row)} id={`${listId}-${position}`} role="option" aria-selected={active === position} disabled={busy} onFocus={() => search.select(position)} onMouseEnter={() => search.select(position)} onClick={() => search.choose(row)} data-search-kind={row.kind} data-search-id={row.id}><span><strong>{row.title}</strong><small>{row.relation}</small></span><span className="search-row-meta"><b className="search-kind">{row.kind}</b><small>{row.detail}</small></span></button>; })}
      </div>
      {!busy && !query.isError && !count && <p role="status" className="search-status">{search.committed ? "No results found." : "No recently viewed items yet."}</p>}
    </div>
  </Dialog>;
}

// 기능 : 현재 문서·사용자·방문의 안전한 검색 출발 정보만 한 번 복원한다.
export function SearchReturn() {
  const location = useLocation(); const navigate = useNavigate(); const { state } = usePreviewEnvironment(); const store = useContext(SearchContext);
  const entry = useSearchEntry(); const used = useRef<typeof entry.lifetime | null>(null);
  const origin = searchOrigin(location.state?.searchReturn, state, store?.documentId ?? "");
  // 기능 : 이동 직후 이전 복귀 버튼과 연속 클릭이 새 방문을 바꾸지 못하게 한다.
  function back() { if (!origin || !entry.isCurrent() || used.current === entry.lifetime) return; used.current = entry.lifetime; void navigate({ pathname: origin.pathname, search: origin.search, hash: origin.hash }, { state: origin.state }); }
  return origin ? <button type="button" className="search-return" onClick={back}>Back to search origin</button> : null;
}
