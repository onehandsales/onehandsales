import { useLocale } from "@/lib/i18n/use-locale";
import type { ProjectView } from "@/features/projects";
import { useProjectMembers } from "@/features/projects";
import type { ReactNode } from "react";
import { useLocation,useNavigate,useSearchParams } from "react-router-dom";
// 기능 : 초대 협업자의 제한된 프로젝트 탐색에 동일 작업·시간 원본의 화면을 주입한다.
export function CollaborationProject({ project, taskBoard, taskSummary, timePanel, unbilled, billed, activity }: { project: ProjectView; taskBoard: ReactNode; taskSummary: ReactNode; timePanel: ReactNode; unbilled: string; billed: string; activity: ReactNode }) {
  const { t } = useLocale();
  const [search] = useSearchParams(); const location = useLocation(); const navigate = useNavigate(); const tab = search.get("tab") ?? "Overview";
  const tabs = { Overview: "team.overview", Tasks: "team.tasks", "Time Tracking": "team.time", Team: "team.title" } as const;
  const members = useProjectMembers(project).sort((first, second) => Number(first.role === "Owner") - Number(second.role === "Owner"));
  // 기능 : 협업자 탭 이동은 출발 문맥을 보존하고 이미 표시한 일회성 수락 안내만 소비한다.
  function selectTab(value: string) {
    const next = new URLSearchParams(search); next.set("tab", value);
    const nextState = location.state ? { ...location.state } : location.state;
    if (nextState) { delete nextState.invitationAccepted; delete nextState.invitationRegistration; }
    void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: nextState });
  }
  return <><header className="collaboration-heading"><h1>{project.name}</h1><div className="collaboration-client">{project.clientName ?? t({ key: "team.noClient" })}<div className="collaboration-people" aria-label={t({ key: "team.projectMembers" })}>{members.map(member => <span key={member.id} title={member.name} aria-label={member.name}>{member.name.replace(/\(preview\)/g, "").trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase()}</span>)}</div></div><nav aria-label={t({ key: "team.projectSections" })}>{(Object.keys(tabs) as Array<keyof typeof tabs>).map(name => <button key={name} type="button" aria-current={tab === name ? "page" : undefined} onClick={() => selectTab(name)}>{t({ key: tabs[name] })}</button>)}</nav></header>{tab === "Tasks" ? taskBoard : tab === "Time Tracking" ? timePanel : tab === "Team" ? <section className="collaboration-body"><h2>{t({ key: "team.projectTeam" })}</h2><p>{t({ key: "team.projectTeamHint" })}</p></section> : tab === "Overview" ? <section className="collaboration-body"><div className="collaboration-overview"><div>{taskSummary}</div><div className="collaboration-time"><h3>{t({ key: "team.time" })}</h3><button type="button" aria-label={t({ key: "team.openTime" })} onClick={() => selectTab("Time Tracking")}>+</button><div><p><span>{t({ key: "team.unbilled" })}</span><strong>{unbilled}</strong></p><p><span>{t({ key: "team.billed" })}</span><strong>{billed}</strong></p></div></div></div><h2 className="collaboration-activity-heading">{t({ key: "team.activity" })}</h2>{activity}</section> : <section className="collaboration-body"><h2>{t({ key: "team.restricted" })}</h2><p>{t({ key: "team.restrictedHint" })}</p><button type="button" onClick={() => selectTab("Overview")}>{t({ key: "team.returnOverview" })}</button></section>}</>;
}
