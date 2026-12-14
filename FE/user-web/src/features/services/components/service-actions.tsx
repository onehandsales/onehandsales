import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useRef } from "react";
import { MoreHorizontal } from "lucide-react";

// 기능 : 서비스 행 메뉴를 키보드·바깥 클릭으로 닫고 선택한 행동만 전달한다.
export function ServiceActions({ name, editable, current, onEdit, onDelete }: { name: string; editable: boolean; current(): boolean; onEdit(): void; onDelete(): void }) {
  const { t } = useLocale();
  const ref = useRef<HTMLDetailsElement>(null);
  // 기능 : 메뉴 밖 포인터는 열린 메뉴만 닫으며 다른 화면의 이벤트를 막지 않는다.
  useEffect(function outsidePointer() {
    // 기능 : 현재 행의 메뉴 밖 클릭만 닫기로 처리한다.
    function close(event: PointerEvent) { if (event.target instanceof Node && ref.current && !ref.current.contains(event.target)) ref.current.open = false; }
    document.addEventListener("pointerdown", close); return function cleanup() { document.removeEventListener("pointerdown", close); };
  }, []);
  // 기능 : 조회 갱신·권한 변경 중 열린 이전 메뉴는 선택 가능한 상태로 남기지 않는다.
  useEffect(function closeUnavailable() { if ((!current() || !editable) && ref.current) ref.current.open = false; }, [current, editable]);
  // 기능 : 현재 행 메뉴의 Escape만 처리하고 외부로 옮긴 초점을 보존한다.
  function keyDown(event: React.KeyboardEvent) { if (current() && event.key === "Escape" && ref.current?.open) { event.stopPropagation(); ref.current.open = false; if (ref.current.contains(document.activeElement) || document.activeElement === document.body) ref.current.querySelector("summary")?.focus(); } }
  // 기능 : 읽기 가능한 최신 행만 편집으로 전달한다.
  function edit() { if (!current() || !editable) return; if (ref.current) ref.current.open = false; onEdit(); }
  // 기능 : 읽기 가능한 최신 행만 삭제 확인으로 전달한다.
  function remove() { if (!current() || !editable) return; if (ref.current) ref.current.open = false; onDelete(); }
  return <details ref={ref} className="service-row-menu" onKeyDown={keyDown}><summary aria-label={t({ key: "service.rowActions", values: { name } })}><MoreHorizontal size={18} aria-hidden="true" /></summary><div><button type="button" disabled={!editable} onClick={edit}>{t({ key: "service.rowEdit" })}</button><button type="button" disabled={!editable} onClick={remove}>{t({ key: "service.rowDelete" })}</button></div></details>;
}
