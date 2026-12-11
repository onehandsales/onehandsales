import { useLocale } from "@/lib/i18n/use-locale";
import { useState } from "react";
import type { PreviewScope } from "@/features/preview";
import type { InvoiceContent } from "../model/invoice-types";
import { useInvoiceTimeOptions } from "../hooks/use-invoice-time";
// 기능 : 실제 미청구 ID 중 현재 초안에 없는 기록이 있을 때만 원본 안내를 표시한다.
export function InvoiceUnbilledNotice({ scope, documentId, content }: { scope: PreviewScope; documentId: string; content: InvoiceContent }) {
  const { t } = useLocale(); const query = useInvoiceTimeOptions(scope, documentId); const [dismissed, setDismissed] = useState(false); const included = new Set(content.items.flatMap(item => item.time?.map(entry => entry.id) ?? [])); if (dismissed || !query.isSuccess || query.isFetching || query.isError || !query.data.some(entry => !included.has(entry.id))) return null; return <aside className="invoice-unbilled-notice"><div><strong>{t({ key: "invoice.unbilled" })}</strong><p>{t({ key: "invoice.unbilledHint" })}</p></div><button type="button" aria-label={t({ key: "invoice.dismissTime" })} onClick={() => { if (query.isCurrent()) setDismissed(true); }}>×</button></aside>; }
