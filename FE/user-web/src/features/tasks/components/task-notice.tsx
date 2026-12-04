import { useRef } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useTaskEntry } from "../hooks/use-task-entry";
// 기능 : 한 번 열린 작업 안내의 닫기만 허용하고 이전 방문·재열기의 이벤트를 거부한다.
export function TaskNotice({ title, children, label, onClose }: { title: string; children: React.ReactNode; label: string; onClose: () => void }) {
  const entry = useTaskEntry(); const closed = useRef(false);
  // 기능 : 현재 안내를 한 번 닫고 이전 닫기 이벤트를 즉시 무효화한다.
  function close() { if (!entry.isCurrent() || closed.current) return; closed.current = true; onClose(); }
  return <Dialog title={title} onClose={close}>{children}<button type="button" onClick={close}>{label}</button></Dialog>;
}
