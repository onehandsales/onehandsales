import { useLocale } from "@/lib/i18n/use-locale";
import { csvFields, csvValue, type CsvField, type CsvIssue, type CsvMapping, type CsvSelection } from "../model/expense-csv";

const labels = { Name: "ledger.name", Amount: "ledger.amount", Date: "ledger.date", Billable: "ledger.billable", Currency: "ledger.currency" } as const;

type Props = {
  selection: CsvSelection;
  mapping: CsvMapping;
  issues?: CsvIssue[];
  issuesId?: string;
  onChange(field: CsvField, id: string): void;
};

// 기능 : 표시 이름과 파일의 원본 열 값을 분리하고 행 검증 결과를 문제 열에 연결한다.
export function ExpenseImportMapping({ selection, mapping, issues, issuesId, onChange }: Props) {
  const { t } = useLocale();
  return <>
    <div className="expense-csv-mapping">
      {csvFields.map((field, index) => {
        const label = t({ key: labels[field] });
        const invalid = issues?.some(issue => issue.field === field);
        return <label key={field}>
          {label}{index < 3 && <span aria-hidden="true"> *</span>}
          <select aria-label={t({ key: "ledger.mapField", values: { field: label } })}
            aria-required={index < 3} aria-invalid={invalid || undefined} aria-describedby={invalid ? issuesId : undefined}
            value={mapping[field]} onChange={event => onChange(field, event.target.value)}>
            <option value="">{t({ key: "ledger.select" })}</option>
            {selection.parsed.columns.map((column, index) => {
              const name = column.name || t({ key: "ledger.unnamedColumn" });
              const duplicate = selection.parsed.columns.some(other => other.id !== column.id && other.name === column.name);
              return <option key={column.id} value={column.id}>
                {!column.name || duplicate ? t({ key: "ledger.columnNumber", values: { name, column: index + 1 } }) : name}
              </option>;
            })}
          </select>
        </label>;
      })}
    </div>
    {Object.values(mapping).some(Boolean) && <section className="expense-csv-sample" aria-label={t({ key: "ledger.importSample" })}>
      <div className="expense-csv-mapping">
        {csvFields.map(field => <div key={field}><strong>{t({ key: labels[field] })}</strong>
          {selection.parsed.records.slice(0, 2).map(row => <p key={row.id}>{csvValue(selection.parsed, row, mapping, field) || " "}</p>)}
        </div>)}
      </div>
      <footer>{t({ key: "ledger.importSampleFooter" })}</footer>
    </section>}
  </>;
}
