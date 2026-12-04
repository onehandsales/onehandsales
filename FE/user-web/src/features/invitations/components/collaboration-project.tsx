import type { ReactNode } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useProjectMembers } from "@/features/projects";
import type { ProjectView } from "@/features/projects";
// 기능 : 초대 협업자의 제한된 프로젝트 탐색에 동일 작업·시간 원본의 화면을 주입한다.
export function CollaborationProject({ project, taskBoard, taskSummary, timePanel, unbilled, billed, activity }: { project: ProjectView; taskBoard: ReactNode; taskSummary: ReactNode; timePanel: ReactNode; unbilled: string; billed: string; activity: ReactNode }) {
  const [search] = useSearchParams(); const location = useLocation(); const navigate = useNavigate(); const tab = search.get("tab") ?? "Overview";
  const members = useProjectMembers(project).sort((first, second) => Number(first.role === "Owner") - Number(second.role === "Owner"));
  // 기능 : 협업자 탭 이동은 출발 문맥을 보존하고 이미 표시한 일회성 수락 안내만 소비한다.
  function selectTab(value: string) {
    const next = new URLSearchParams(search); next.set("tab", value);
    const nextState = location.state ? { ...location.state } : location.state;
    if (nextState) delete nextState.invitationAccepted;
    void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: nextState });
  }
  return <><header className="collaboration-heading"><h1>{project.name}</h1><div className="collaboration-client"><span className="collaboration-initials">JS</span>{project.clientName ?? "Client not recorded"}<div className="collaboration-people" aria-label="Project members">{members.map(member => <span key={member.id} title={member.name} aria-label={member.name}>{member.name.replace(/\(preview\)/g, "").trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase()}</span>)}</div></div><nav aria-label="Project sections">{["Overview", "Tasks", "Time Tracking", "Team"].map(name => <button key={name} type="button" aria-current={tab === name ? "page" : undefined} onClick={() => selectTab(name)}>{name}</button>)}</nav></header>{tab === "Tasks" ? taskBoard : tab === "Time Tracking" ? timePanel : tab === "Team" ? <section className="collaboration-body"><h2>Project Team</h2><p>Only assigned project access is available. Full team management is unavailable for this local invitation role.</p></section> : tab === "Overview" ? <section className="collaboration-body"><div className="collaboration-overview"><div>{taskSummary}</div><div className="collaboration-time"><h3>Time Tracking</h3><button type="button" aria-label="Open project time tracking" onClick={() => selectTab("Time Tracking")}>+</button><div><p><span>Unbilled Hours</span><strong>{unbilled}</strong></p><p><span>Billed Hours</span><strong>{billed}</strong></p></div></div></div><h2 className="collaboration-activity-heading">Recent Activity</h2>{activity}</section> : <section className="collaboration-body"><h2>Project section restricted</h2><p>This local invitation does not provide settings or financial access.</p><button onClick={() => selectTab("Overview")}>Return to overview</button></section>}</>;
}
