import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useRef, useState } from "react";
import { Image, X } from "lucide-react";
import { Dialog } from "./dialog";
import { useObjectUrl } from "@/lib/use-object-url";

// 기능 : 원본의 아래쪽 구름 아이콘과 파일 이름을 표시하고 로컬 Blob 미리보기 수명을 관리한다.
export function LocalImageCard({ entry, onRemove, isCurrent }: { entry: { name: string; file: Blob }; onRemove?: () => void; isCurrent?: () => boolean }) {
  const { t } = useLocale();
  const url = useObjectUrl(entry.file); const [expanded, setExpanded] = useState(false); const [ready, setReady] = useState(false);
  const mounted = useRef(false); const intent = useRef<object | null>(null); const renderedIntent = intent.current;
  // 기능 : 제거된 카드의 미리보기 이벤트를 거부하고 StrictMode 재설정은 허용한다.
  useEffect(function bindCard() { mounted.current = true; return function cleanup() { mounted.current = false; intent.current = null; }; }, []);
  // 기능 : 현재 카드에서 새 미리보기 의도를 만들며 중복 열기를 막는다.
  function open() { if (!mounted.current || isCurrent && !isCurrent() || intent.current) return; intent.current = {}; setExpanded(true); }
  // 기능 : 현재 열린 미리보기만 닫고 이전 창의 닫기 이벤트는 버린다.
  function close() { if (!mounted.current || isCurrent && !isCurrent() || !renderedIntent || intent.current !== renderedIntent) return; intent.current = null; setExpanded(false); }
  return <div className="template-file-card">
    <button type="button" className="template-file-preview" aria-label={t({ key: "taskTemplate.previewImage", values: { name: entry.name } })} onClick={open}>
      {url && <img src={url} alt={entry.name} onLoad={() => setReady(true)} />}{!ready && <span>{entry.name}</span>}
      <Image size={17} aria-hidden="true" />
    </button>
    {onRemove && <button type="button" className="template-file-remove" aria-label={t({ key: "taskTemplate.removeImage", values: { name: entry.name } })} onClick={onRemove}><X size={14} /></button>}
    {expanded && <Dialog title={entry.name} className="template-image-dialog" onClose={close}><img src={url} alt={entry.name} /><button type="button" onClick={close}>{t({ key: "taskAction.return" })}</button></Dialog>}
  </div>;
}
