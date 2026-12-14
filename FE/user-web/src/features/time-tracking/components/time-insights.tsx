import { BriefcaseBusiness } from "lucide-react";
import { useLocale } from "@/lib/i18n/use-locale";
import { formatDateOnly } from "@/lib/i18n/formatters";
import { projectDate, projectDuration, projectMoney } from "@/features/projects/data-access";
import { timeBars, timeBilling, timeTotals, type TimeRow, type TimeFilters } from "../model/time-report";
import { TimeProjectLink, TimeTaskName } from "./time-entries";

// 기능 : 같은 기간 행에서 그래프·청구 상태별 지표·프로젝트별 보고서를 계산한다.
export function TimeInsights({ rows, filters }: { rows: TimeRow[]; filters: TimeFilters }) {
  const { t, locale } = useLocale();
  const unbilled = timeTotals(rows.filter(row => timeBilling(row) === "unbilled"));
  const billed = timeTotals(rows.filter(row => timeBilling(row) === "billed"));
  const nonbillable = timeTotals(rows.filter(row => timeBilling(row) === "nonbillable"));
  const bars = timeBars(rows, filters.from, filters.to);
  const maximum = Math.max(1, ...bars.map(bar => bar.seconds));
  const projectIds = [...new Set(rows.map(row => row.projectId))];
  const metrics = [
    ["time.unbilledHours", projectDuration(unbilled.seconds)],
    ["time.unbilledAmount", projectMoney(unbilled.amountMinor, "USD", locale)],
    ["time.billedHours", projectDuration(billed.seconds)],
    ["time.billedAmount", projectMoney(billed.amountMinor, "USD", locale)],
  ] as const;
  const columns = ["time.description", "time.member", "time.value", "time.timeDate"] as const;
  const period = filters.from || filters.to
    ? [filters.from, filters.to].map(day => day ? projectDate(day, locale) : "…").join(" – ")
    : t({ key: "time.allDates" });
  const unpriced = unbilled.unpriced + billed.unpriced;

  return <section className="time-insights">
    <header className="time-report-heading">
      <h2>{t({ key: "time.insightTitle" })}</h2>
      <p className="time-report-period">{period}</p>
    </header>
    <dl className="time-metrics">{metrics.map(([key, value]) => <div key={key}><dt>{t({ key })}</dt><dd>{value}</dd></div>)}</dl>
    <div className="time-chart" role="img" aria-label={t({ key: "time.chart", values: { duration: projectDuration(timeTotals(rows).seconds) } })}>
      <div className="time-bars">{bars.map(bar => <div key={bar.day} title={projectDate(bar.day, locale) + " · " + projectDuration(bar.seconds)}>
        <span style={{ height: `${bar.seconds / maximum * 89}%` }} />
      </div>)}</div>
      <div className="time-chart-labels">
        {bars.filter((_, index) => index % Math.max(1, Math.ceil(bars.length / 8)) === 0 || index === bars.length - 1).map(bar =>
          <span key={bar.day}>{formatDateOnly(locale, bar.day, { month: "short", day: "numeric" })}</span>)}
      </div>
    </div>
    <section className="time-report">
      <h2>{t({ key: "time.report" })}</h2>
      {unpriced > 0 && <p>{t({ key: "time.noRateSummary", values: { count: unpriced } })}</p>}
      {nonbillable.seconds > 0 && <p>{t({ key: "time.nonbillableSummary", values: { duration: projectDuration(nonbillable.seconds) } })}</p>}
      {projectIds.map(id => {
        const entries = rows.filter(row => row.projectId === id);
        const project = entries[0]!;
        const total = timeTotals(entries);
        return <section className="time-project-report" key={id}>
          <header>
            <h3><TimeProjectLink id={id}><BriefcaseBusiness size={16} aria-hidden="true" />{project.projectName}</TimeProjectLink></h3>
            <p>{t({ key: "time.projectClient", values: { name: project.clientName } })}</p>
          </header>
          <div className="time-table-scroll" tabIndex={0} role="region" aria-label={project.projectName}>
            <table>
              <thead><tr>{columns.map(key => <th scope="col" key={key}>{t({ key })}</th>)}</tr></thead>
              <tbody>{[...entries].sort((a, b) => a.day.localeCompare(b.day) || b.seconds - a.seconds || a.id.localeCompare(b.id)).map(row =>
                <tr key={row.id} data-time-entry-id={row.id} data-task-id={row.taskId}>
                  <td><TimeTaskName row={row} /></td><td>{row.memberName}</td>
                  <td>{row.rateMissing ? "—" : projectMoney(row.amountMinor, "USD", locale)}</td>
                  <td>{projectDuration(row.seconds)}<small>{projectDate(row.day, locale)}</small></td>
                </tr>)}</tbody>
              <tfoot><tr><th scope="row" colSpan={2}>{t({ key: "time.total" })}</th>
                <td>{t({ key: "time.totalAmount" })} <strong>{projectMoney(total.amountMinor, "USD", locale)}</strong></td>
                <td>{t({ key: "time.totalHours" })} <strong>{projectDuration(total.seconds)}</strong></td>
              </tr></tfoot>
            </table>
          </div>
        </section>;
      })}
    </section>
  </section>;
}
