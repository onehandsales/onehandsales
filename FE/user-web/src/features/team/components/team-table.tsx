import { Link } from "react-router-dom";
import { useLocale } from "@/lib/i18n/use-locale";
import { formatDateOnly } from "@/lib/i18n/formatters";
import type { Locale } from "@/lib/i18n/locale";
import { invitationPath } from "../model/team-invitation-path";
import { teamRoleCopy } from "../model/team-copy";
import type { TeamRow } from "../model/team-types";
import { TeamRowMenu } from "./team-row-menu";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// 기능 : 기존 목 가입일의 날짜를 바꾸지 않고 현재 언어의 달력 표기로 변환한다.
function joinedDate(value: string, locale: Locale) {
  if (locale === "en") return value;
  const [month, day, year] = value.replace(",", "").split(" ");
  const index = month ? months.indexOf(month) : -1;
  return index < 0 || !day || !year ? value :
    formatDateOnly(locale, `${year}-${String(index + 1).padStart(2, "0")}-${day.padStart(2, "0")}`);
}

// 기능 : 가입 상태·역할·프로젝트 범위를 비교하고 대기 중인 같은 초대 링크를 현재 문서에서 연다.
export function TeamTable({ rows, canEdit, onRemove, onUnavailable }: {
  rows: TeamRow[];
  canEdit: boolean;
  onRemove: (row: TeamRow) => void;
  onUnavailable: (title: "team.resend") => void;
}) {
  const { t, locale } = useLocale();
  return (
    <div className="team-table-scroll" role="region" aria-label={t({ key: "team.teamMembers" })} tabIndex={0}>
      <table className="team-table">
        <caption className="sr-only">{t({ key: "team.workspaceTeam" })}</caption>
        <thead><tr>
          <th scope="col">{t({ key: "team.name" })}</th><th scope="col">{t({ key: "team.email" })}</th>
          <th scope="col">{t({ key: "team.role" })}</th><th scope="col">{t({ key: "team.projects" })}</th>
          <th scope="col">{t({ key: "team.joined" })}</th><th scope="col"><span className="sr-only">{t({ key: "team.actions" })}</span></th>
        </tr></thead>
        <tbody>{rows.map(row => <tr key={row.id} data-team-id={row.id}>
          <td><div className="team-name"><span className="team-avatar" aria-hidden="true">{row.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]?.toUpperCase()).join("")}</span><span>{row.name}</span></div></td>
          <td>{row.email}</td>
          <td><span className={"team-badge team-badge-" + row.role.toLowerCase()}>{teamRoleCopy(row.role, t)}</span></td>
          <td>{row.allProjects ? t({ key: "team.all" }) : row.projectIds.length === 1 ? t({ key: "team.projectOne" }) :
            row.projectIds.length ? t({ key: "team.projectCount", values: { count: row.projectIds.length } }) : "—"}</td>
          <td><span className={row.status === "joined" ? undefined : "team-invite-state"}>{row.status === "joined" ? joinedDate(row.joinedOn, locale) :
            t({ key: row.status === "expired" ? "team.expired" : "team.pending" })}</span>
            {canEdit && row.status === "pending" && <Link className="team-invitation-link" to={invitationPath(row.workspaceId, row.id)}>{t({ key: "team.openInvite" })}</Link>}
          </td>
          <td>{canEdit && row.role !== "Owner" && <TeamRowMenu row={row} onRemove={onRemove} onUnavailable={onUnavailable} />}</td>
        </tr>)}</tbody>
      </table>
    </div>
  );
}
