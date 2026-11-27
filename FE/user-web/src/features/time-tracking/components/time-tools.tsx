import type { Scenario } from "@/features/preview";
import { useTimeStore } from "../data/time-context";
// 기능 : 검증 도구에서만 시간 저장 실패·지연·권한 경계를 선택한다.
export function TimeTools() { const { store, state } = useTimeStore(); return <details className="preview-tools"><summary>Time verification</summary><label>Time scenario <select value={state.scenario} onChange={event => store.setScenario(event.target.value as Scenario)}>{["normal", "slow", "write-error", "denied"].map(value => <option key={value}>{value}</option>)}</select></label><p>Timer drafts last in this workspace session. Saved entries last until reset or reload.</p></details>; }
