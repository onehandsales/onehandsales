import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { Link, useLocation } from "react-router-dom";
import { Plus, Users, Folder, MailOpen, Send, FileText, FilePenLine, Receipt } from "lucide-react";
// 기능 : 현재 실행 범위의 신규 메뉴를 키보드·복귀 문맥과 기존 생성 경로에 연결한다.
export function CreateMenu() {
  const { state } = usePreviewEnvironment();
  const location = useLocation(); const [open, setOpen] = useState(false); const root = useRef<HTMLDivElement>(null); const trigger = useRef<HTMLButtonElement>(null); const menu = useRef<HTMLDivElement>(null);
  const params = new URLSearchParams(location.search); params.set("create", "client");
  const expenseParams = new URLSearchParams(location.search); expenseParams.set("create", "expense");
  // 기능 : 실제 경로·사용자·작업공간·시나리오 변경에서 이전 메뉴를 폐기한다.
  useEffect(function closeRoute() { setOpen(false); }, [location.key, state.revision]);
  // 기능 : 열린 메뉴의 초점과 바깥 클릭 구독을 해당 수명에 연결한다.
  useEffect(function followOpen() { if (!open) return; menu.current?.querySelector<HTMLAnchorElement>("a")?.focus();
    // 기능 : 메뉴 밖 클릭 시 포커스를 강제로 이동하지 않고 메뉴만 닫는다.
    function outside(event: PointerEvent) { if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false); }
    document.addEventListener("pointerdown", outside); return function cleanup() { document.removeEventListener("pointerdown", outside); };
  }, [open]);
  // 기능 : 조합 입력을 소비하지 않고 메뉴의 방향 이동·Space 실행·Escape 복귀를 처리한다.
  function navigateMenu(event: KeyboardEvent<HTMLDivElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      if (["Enter", " "].includes(event.key)) event.preventDefault();
      return;
    }
    if (!open) {
      if (event.key === "ArrowDown" && event.target === trigger.current) { event.preventDefault(); setOpen(true); }
      return;
    }
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setOpen(false); trigger.current?.focus(); return; }
    if (event.key === " " && event.target instanceof HTMLAnchorElement && menu.current?.contains(event.target)) {
      event.preventDefault(); if (!event.repeat) event.target.click(); return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const links = Array.from(menu.current?.querySelectorAll<HTMLAnchorElement>("a") ?? []);
    const index = links.findIndex(link => link === document.activeElement);
    links[event.key === "Home" ? 0 : event.key === "End" ? links.length - 1 : (index + (event.key === "ArrowUp" ? -1 : 1) + links.length) % links.length]?.focus();
  }
  return <div className="app-create-menu" ref={root} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }} onKeyDown={navigateMenu}><button type="button" ref={trigger} className="app-new" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(value => !value)}><Plus size={21} aria-hidden="true" /><span>New</span></button>{open && <div ref={menu} role="menu" aria-label="Create new"><Link role="menuitem" to={{ pathname: location.pathname, search: params.toString(), hash: location.hash }} state={location.state} preventScrollReset onClick={() => trigger.current?.focus()}><Users size={21} />Client</Link>{[{ name: "Project", path: "projects", Icon: Folder }, { name: "Invoice", path: "invoices", Icon: MailOpen }, { name: "Proposal", path: "proposals", Icon: Send }, { name: "Contract", path: "contracts", Icon: FileText }, { name: "Form", path: "forms", Icon: FilePenLine }, { name: "Expense", path: "expenses", Icon: Receipt }].map(({ name, path, Icon }) => <Link key={name} role="menuitem" state={path === "expenses" ? location.state : undefined} onClick={path === "expenses" ? () => trigger.current?.focus() : undefined} to={path === "expenses" ? { pathname: location.pathname, search: expenseParams.toString(), hash: location.hash } : path === "invoices" ? "/app/invoices?create=invoice" : path === "projects" ? "/app/projects?create=project" : path === "proposals" ? "/app/proposals?create=proposal" : path === "contracts" ? "/app/contracts?create=contract" : path === "forms" ? "/app/forms?create=form" : `/app/pending/${path}`}><Icon size={21} />{name}</Link>)}</div>}</div>;
}
