import type { ProjectStore } from "@/features/projects";
import type { PreviewScope } from "@/features/preview";
import type { ClientStore } from "@/features/clients";
import type { InvoicePaymentStore } from "../model/payment-types";
import type { InvoiceDocument } from "../model/invoice-types";
import { copyInvoice } from "../model/invoice-document";
import { copyContent } from "../model/invoice-content";
import { validateDelivery, type InvoiceDeliveryInput } from "../model/invoice-delivery";

type Access = { current(scope: PreviewScope, id: string): InvoiceDocument; documents(scope: PreviewScope): InvoiceDocument[]; wait(scope: PreviewScope, signal: AbortSignal, write?: boolean): Promise<void>; fail(): void; publish(): void; now(): number; generation(): number; projects: ProjectStore; clients: ClientStore; payments?: InvoicePaymentStore };
// 기능 : 발송·예약·취소 요청을 문서 메모리에 원자 반영하고 외부 이메일이나 시간 원본은 변경하지 않는다.
export function invoiceDeliveryAdapter(access: Access) {
  const attempts = new Map<string, { id: string; revision: number; input: InvoiceDeliveryInput; result?: InvoiceDocument }>();
  const cancellations = new Map<string, { id: string; deliveryId: string; result?: InvoiceDocument }>();
  // 기능 : 같은 시도는 최초 문서·수신자·입력을 재사용하며 취소/권한 변경 후에는 쓰지 않는다.
  async function deliver(scope: PreviewScope, id: string, revision: number, input: InvoiceDeliveryInput, intent: string, signal: AbortSignal) {
    const generation = access.generation(); access.current(scope, id); const key = `${scope.workspaceId}:${scope.actorId}:${intent}`;
    let attempt = attempts.get(key); if (!attempt) { attempt = { id, revision, input: { ...input, contactIds: [...input.contactIds], attachmentIds: [...input.attachmentIds] } }; attempts.set(key, attempt); }
    const captured = attempt; await access.wait(scope, signal, true);
    if (captured.result) return copyInvoice(captured.result);
    const row = access.current(scope, captured.id); const clients = await access.clients.read(scope, signal);
    const connection = row.kind === "subscription" ? await access.payments?.read(scope, signal) : null;
    const paymentVersion = access.payments?.getSnapshot().version;
    await access.wait(scope, signal, true);
    if (generation !== access.generation() || paymentVersion !== access.payments?.getSnapshot().version) throw new DOMException("Delivery context changed", "AbortError");
    if (captured.result) return copyInvoice(captured.result);
    if (row.revision !== captured.revision) throw new Error("Invoice changed. Close and reopen the delivery form.");
    const scheduledAt = validateDelivery(row, captured.input, access.now());
    if (row.kind === "subscription" && !connection?.cardPayments) throw new Error("Please enable credit card payments for this invoice.");
    const client = clients.clients.find(value => value.id === row.clientId && value.workspaceId === scope.workspaceId);
    const recipients = captured.input.contactIds.map(contactId => clients.contacts.find(contact => contact.id === contactId && contact.workspaceId === scope.workspaceId && client?.contactIds.includes(contactId)));
    if (access.projects.current(scope, row.projectId)?.clientId !== row.clientId) throw new Error("Invoice project no longer belongs to this client.");
    if (!client || recipients.some(contact => !contact || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email))) throw new Error("Choose an available contact belonging to this invoice client.");
    const ids = new Set(row.content.items.flatMap(item => item.time?.map(time => time.id) ?? []));
    const conflict = access.documents(scope).some(other => other.id !== row.id && other.deliveries.some(delivery => delivery.cancelledAt === null && delivery.snapshot.content.items.some(item => item.time?.some(time => ids.has(time.id)))));
    if (conflict) throw new Error("This time is reserved or sent on another invoice. Cancel that reservation or remove the overlapping time before sending.");
    access.fail();
    row.deliveries.push({ ...captured.input, contactIds: [...captured.input.contactIds], attachmentIds: [...captured.input.attachmentIds], id: `${row.id}:delivery:${crypto.randomUUID()}`, invoiceId: row.id, workspaceId: scope.workspaceId, clientId: row.clientId, projectId: row.projectId, actorId: scope.actorId, recipients: recipients.map(contact => ({ ...contact! })), createdAt: access.now(), scheduledAt, cancelledAt: null, snapshot: { revision: row.revision, issued: row.issued, due: row.due, totalMinor: row.totalMinor, note: row.note, content: copyContent(row.content) } });
    row.status = captured.input.mode === "schedule" ? "Scheduled" : "Sent"; row.revision++; captured.result = copyInvoice(row); access.publish(); return copyInvoice(row);
  }
  // 기능 : 특정 예약 ID만 취소하고 문서·기존 발송·항목·시간·입금은 보존한다.
  async function cancelSchedule(scope: PreviewScope, id: string, deliveryId: string, intent: string, signal: AbortSignal) {
    access.current(scope, id); const key = `${scope.workspaceId}:${scope.actorId}:${intent}`;
    let attempt = cancellations.get(key); if (!attempt) { attempt = { id, deliveryId }; cancellations.set(key, attempt); }
    const captured = attempt; await access.wait(scope, signal, true); if (captured.result) return copyInvoice(captured.result);
    const row = access.current(scope, captured.id); const delivery = row.deliveries.find(value => value.id === captured.deliveryId && value.mode === "schedule");
    if (!delivery) throw new Error("Scheduled delivery unavailable.");
    if (delivery.cancelledAt !== null) return copyInvoice(row);
    access.fail(); delivery.cancelledAt = access.now(); row.status = row.deliveries.some(value => value.mode === "send") ? "Sent" : "Drafted"; row.revision++; captured.result = copyInvoice(row); access.publish(); return copyInvoice(row);
  }
  // 기능 : 앱 Reset에서 발송 요청 영수증을 함께 폐기한다.
  function reset() { attempts.clear(); cancellations.clear(); }
  return { deliver, cancelSchedule, reset };
}
