import { useLocale } from "@/lib/i18n/use-locale";
import { useRef, useState } from "react";
import { CircleCheck } from "lucide-react";
import { useLocation, useNavigationType } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { useTimeEntry } from "../hooks/use-time-entry";
// 기능 : 실제 저장 완료 이동에서만 수동 입력 성공을 표시하고 과거 이력에서는 반복하지 않는다.
export function TimeFeedback() {
  const { t } = useLocale(); const location = useLocation(); const navigation = useNavigationType(); const { state } = usePreviewEnvironment(); const entry = useTimeEntry(); const [dismissed, setDismissed] = useState(""); const id = location.state?.timeEntryCreated as string | undefined; const firstVisit = useRef<{ id: string; key: string } | null>(null); if (id && firstVisit.current?.id !== id && navigation !== "POP") firstVisit.current = { id, key: location.key }; if (!id || firstVisit.current?.key !== location.key || location.state?.timeEntryRevision !== state.revision || dismissed === id || navigation === "POP") return null; return <div className="time-feedback" role="status"><CircleCheck size={18} aria-hidden="true" />{t({ key: "taskDetail.savedTime" })}<button type="button" aria-label={t({ key: "taskDetail.dismissTime" })} onClick={() => { if (entry.isCurrent()) setDismissed(id); }}>×</button></div>; }
