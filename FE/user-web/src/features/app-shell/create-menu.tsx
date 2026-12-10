import { Menu } from "@/components/ui/menu";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { Link, useLocation } from "react-router-dom";
import { Plus, Users, Folder, MailOpen, Send, FileText, FilePenLine, Receipt } from "lucide-react";
// 기능 : 현재 실행 범위의 신규 메뉴를 키보드·복귀 문맥과 기존 생성 경로에 연결한다.
export function CreateMenu({ getEntryKey }: { getEntryKey: () => string }) {
  const { runtime, state } = usePreviewEnvironment();
  const { t } = useLocale();
  const location = useLocation(); const [open, setOpen] = useState(false); const root = useRef<HTMLDivElement>(null); const trigger = useRef<HTMLButtonElement>(null); const menu = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);
  // 기능 : 정리된 메뉴의 이벤트가 새 방문을 변경하지 못하게 한다.
  useLayoutEffect(function ownMenu() { mounted.current = true; return function releaseMenu() { mounted.current = false; }; }, []);
  // 기능 : 렌더 정리 전에도 실제 방문과 실행 범위가 같은 메뉴만 허용한다.
  function isCurrent() { return mounted.current && getEntryKey() === location.key && runtime.getSnapshot().revision === state.revision; }
  // 기능 : 이전 메뉴 링크와 열기 버튼의 기본 이동·초점 부작용을 함께 차단한다.
  function guardClick(event: MouseEvent<HTMLDivElement>) { if (!isCurrent()) { event.preventDefault(); event.stopPropagation(); } }
  // 기능 : 현재 링크의 주 버튼 입력이 WebKit에서 본문으로 초점을 빼앗아 클릭 전에 메뉴를 닫지 않게 한다.
  function focusPointerLink(event: MouseEvent<HTMLDivElement>) {
    if (!isCurrent()) { event.preventDefault(); event.stopPropagation(); return; }
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[role="menuitem"]') : null;
    if (event.button !== 0 || !link || !menu.current?.contains(link)) return;
    event.preventDefault(); link.focus();
  }
  // 기능 : 공통 메뉴가 키를 소비하기 전에 오래된 방문의 키보드 행동을 차단한다.
  function guardKey(event: KeyboardEvent<HTMLDivElement>) { if (!isCurrent()) { event.preventDefault(); event.stopPropagation(); } }
  const params = new URLSearchParams(location.search); params.set("create", "client");
  const expenseParams = new URLSearchParams(location.search); expenseParams.set("create", "expense");
  // 기능 : 실제 경로·사용자·작업공간·시나리오 변경에서 이전 메뉴를 폐기한다.
  useEffect(function closeRoute() { setOpen(false); }, [location.key, state.revision]);
  // 기능 : 공통 메뉴의 닫기 요청을 현재 방문에만 적용한다.
  function closeMenu() { if (isCurrent()) setOpen(false); }
  // 기능 : 정리 전 이벤트는 차단하고 닫힌 메뉴의 방향키 진입만 소유한다.
  function navigateMenu(event: KeyboardEvent<HTMLDivElement>) {
    if (!isCurrent()) { event.preventDefault(); event.stopPropagation(); return; }
    if (!open && event.key === "ArrowDown" && event.target === trigger.current && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.preventDefault(); setOpen(true); }
  }
  return <div className="app-create-menu" ref={root} onKeyDownCapture={guardKey} onMouseDownCapture={focusPointerLink} onClickCapture={guardClick} onBlur={event => { if (isCurrent() && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }} onKeyDown={navigateMenu}><Button variant="secondary" ref={trigger} className="app-new" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(value => !value)}><Plus size={20} strokeWidth={1.75} className="ui-icon" aria-hidden="true" /><span>{t({ key: "create.new" })}</span></Button>{open && <Menu anchorRef={trigger} surfaceRef={menu} label={t({ key: "create.menu" })} onClose={closeMenu}><Link tabIndex={-1} role="menuitem" to={{ pathname: location.pathname, search: params.toString(), hash: location.hash }} state={location.state} preventScrollReset onClick={() => trigger.current?.focus()}><Users size={20} strokeWidth={1.75} className="ui-icon" aria-hidden="true" />{t({ key: "create.client" })}</Link>{([{ name: "project", path: "projects", Icon: Folder }, { name: "invoice", path: "invoices", Icon: MailOpen }, { name: "proposal", path: "proposals", Icon: Send }, { name: "contract", path: "contracts", Icon: FileText }, { name: "form", path: "forms", Icon: FilePenLine }, { name: "expense", path: "expenses", Icon: Receipt }] as const).map(({ name, path, Icon }) => <Link key={name} tabIndex={-1} role="menuitem" state={path === "expenses" ? location.state : undefined} onClick={path === "expenses" ? () => trigger.current?.focus() : undefined} to={path === "expenses" ? { pathname: location.pathname, search: expenseParams.toString(), hash: location.hash } : path === "invoices" ? "/app/invoices?create=invoice" : path === "projects" ? "/app/projects?create=project" : path === "proposals" ? "/app/proposals?create=proposal" : path === "contracts" ? "/app/contracts?create=contract" : path === "forms" ? "/app/forms?create=form" : `/app/pending/${path}`}><Icon size={20} strokeWidth={1.75} className="ui-icon" aria-hidden="true" />{t({ key: `create.${name}` })}</Link>)}</Menu>}</div>;
}
