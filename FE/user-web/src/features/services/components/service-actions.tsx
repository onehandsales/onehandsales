import { useEffect, useRef } from "react";
import { MoreHorizontal } from "lucide-react";

// 기능 : 서비스 행 메뉴를 키보드·바깥 클릭으로 닫고 선택한 행동만 전달한다.
export function ServiceActions({ name, editable, onEdit, onDelete }: { name: string; editable: boolean; onEdit(): void; onDelete(): void }) {
  const ref = useRef<HTMLDetailsElement>(null);
  // 기능 : 메뉴 밖 포인터는 열린 메뉴만 닫으며 다른 화면의 이벤트를 막지 않는다.
  useEffect(function outsidePointer() {
    // 기능 : 현재 행의 메뉴 밖 클릭만 닫기로 처리한다.
    function close(event: PointerEvent) { if (event.target instanceof Node && ref.current && !ref.current.contains(event.target)) ref.current.open = false; }
    document.addEventListener("pointerdown", close); return function cleanup() { document.removeEventListener("pointerdown", close); };
  }, []);
  return <details ref={ref} className="service-row-menu" onKeyDown={event => { if(event.key === "Escape" && ref.current?.open) { event.stopPropagation(); ref.current.open=false; ref.current.querySelector("summary")?.focus(); } }}><summary aria-label={`Actions for ${name}`}><MoreHorizontal size={18} /></summary><div><button disabled={!editable} onClick={() => { if(ref.current) ref.current.open=false; onEdit(); }}>Edit</button><button disabled={!editable} onClick={() => { if(ref.current) ref.current.open=false; onDelete(); }}>Delete</button></div></details>;
}
