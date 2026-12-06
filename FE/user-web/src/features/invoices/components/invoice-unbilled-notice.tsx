import { useState } from "react";
import type { PreviewScope } from "@/features/preview";
import type { InvoiceContent } from "../model/invoice-types";
import { useInvoiceTimeOptions } from "../hooks/use-invoice-time";
// 기능 : 실제 미청구 ID 중 현재 초안에 없는 기록이 있을 때만 원본 안내를 표시한다.
export function InvoiceUnbilledNotice({ scope, documentId, content }: { scope: PreviewScope; documentId: string; content: InvoiceContent }) { const query = useInvoiceTimeOptions(scope, documentId); const [dismissed, setDismissed] = useState(false); const included = new Set(content.items.flatMap(item => item.time?.map(entry => entry.id) ?? [])); if (dismissed || !query.isSuccess || query.isFetching || query.isError || !query.data.some(entry => !included.has(entry.id))) return null; return <aside className="invoice-unbilled-notice"><div><strong>Unbilled Hours</strong><p>One or more of your projects have unbilled time that's not currently included in this invoice. Click Add Unbilled Time to add them.</p></div><button type="button" aria-label="Dismiss unbilled hours notice" onClick={() => { if (query.isCurrent()) setDismissed(true); }}>×</button></aside>; }
