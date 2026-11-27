import { useState } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
// 기능 : 실제 저장 완료 이동에서만 수동 입력 성공을 표시하고 과거 이력에서는 반복하지 않는다.
export function TimeFeedback() { const location = useLocation(); const navigation = useNavigationType(); const [dismissed, setDismissed] = useState(""); const id = location.state?.timeEntryCreated as string | undefined; if (!id || dismissed === id || navigation === "POP") return null; return <div className="time-feedback" role="status">Your time entry has been created.<button aria-label="Dismiss time entry notification" onClick={() => setDismissed(id)}>×</button></div>; }
