import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import type { InvoiceLine, InvoiceIssue } from "../model/invoice-draft";
import { formatInvoiceAmount } from "../model/invoice-draft";

type InvoiceItemsProps = {
  items: readonly InvoiceLine[];
  totals: { id: string; cents: bigint | null }[];
  issues: InvoiceIssue[];
  onChange: (id: string, field: keyof Omit<InvoiceLine, "id">, value: string) => void;
  onRemove: (id: string) => void;
};
const itemFields = ["description", "quantity", "unitPrice"] as const;

// 기능 : 항목의 ID와 계산 값을 유지하고 좁은 화면에서도 각 열의 이름을 표시한다.
export function InvoiceItems({ items, totals, issues, onChange, onRemove }: InvoiceItemsProps) {
  const { t } = useLocale();
  return <>
    <thead><tr>
      {itemFields.map(field => <th key={field} scope="col">{t({ key: `publicInvoice.${field}` })}</th>)}
      <th scope="col">{t({ key: "publicInvoice.total" })}</th>
      <th scope="col"><span className="sr-only">{t({ key: "publicInvoice.actions" })}</span></th>
    </tr></thead>
    <tbody>{items.map((line, index) => {
      const cents = totals[index]?.cents;
      return <tr key={line.id} data-line-id={line.id}>
        {itemFields.map(field => {
          const id = `${line.id}-${field}`;
          const label = t({ key: `publicInvoice.${field}` });
          const invalid = issues.some(issue => issue.field === id);
          const numeric = field !== "description";
          const description = invalid ? `invoice-error-${id}`
            : index === 0 && field === "description" && issues.some(issue => issue.field === "items") ? "invoice-error-items" : undefined;
          return <td key={field} data-label={label}>
            <label className="sr-only" htmlFor={id}>{t({ key: "publicInvoice.lineLabel", values: { index: index + 1, field: label } })}</label>
            <input id={id} type={numeric ? "number" : "text"}
              min={numeric ? "0" : undefined} max={numeric ? "1000000" : undefined}
              step={field === "quantity" ? "0.001" : numeric ? "0.01" : undefined}
              maxLength={numeric ? undefined : 300}
              value={line[field]} onChange={event => onChange(line.id, field, event.currentTarget.value)}
              aria-invalid={invalid} aria-describedby={description} />
          </td>;
        })}
        <td className="invoice-line-total" data-label={t({ key: "publicInvoice.total" })}>{cents != null ? formatInvoiceAmount(cents) : ""}</td>
        <td><Button variant="quiet" className="invoice-remove-item"
          aria-label={t({ key: "publicInvoice.removeLabel", values: { index: index + 1 } })}
          onClick={() => onRemove(line.id)}>{t({ key: "publicInvoice.remove" })}</Button></td>
      </tr>;
    })}</tbody>
  </>;
}
