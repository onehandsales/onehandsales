import { invoiceDay, validateInvoiceDetails } from './invoice-document';
import { invoiceDecimal, validateInvoiceContent } from './invoice-content';
import type { InvoiceDetails } from './invoice-types';
// 기능 : 기존 문서 검증 정책을 첫 오류 입력의 이름과 연결한다.
export function invoiceDetailErrors(input: InvoiceDetails, id: string, workspaceId: string): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const [index, item] of (input.content?.items ?? []).entries()) {
    const prefix = `item-${index}`;
    if (!item.name.trim() || item.name.length > 200) errors[`${prefix}-name`] = 'Please check the invoice for errors. Enter an item name (up to 200 characters).';
    if (item.description.length > 5000) errors[`${prefix}-description`] = 'Use up to 5000 description characters.';
    if (!item.time) for (const key of ['quantity', 'price'] as const) { try { invoiceDecimal(item[key], key === 'quantity' ? 4 : 2); } catch (reason) { errors[`${prefix}-${key}`] = (reason as Error).message; } }
  }
  if (input.content) for (const key of ['discount', 'tax'] as const) { try { if (invoiceDecimal(input.content[key], 2) > 10000n) throw new Error('Tax and discount must be from 0 to 100 percent.'); } catch (reason) { errors[key] = (reason as Error).message; } }
  for (const key of ['issued', 'due'] as const) { try { invoiceDay(input[key]); } catch (reason) { errors[key] = (reason as Error).message; } }
  if (!errors.issued && !errors.due && input.due < input.issued) errors.due = 'Due date must be on or after the issue date.';
  if (input.taxId.length > 100) errors.taxId = 'Use up to 100 Tax ID characters.';
  if (input.note.length > 5000) errors.note = 'Use up to 5000 note characters.';
  if (!Object.keys(errors).length) { try { validateInvoiceDetails(input); if (input.content) validateInvoiceContent(input.content, id, workspaceId); } catch (reason) { errors.document = (reason as Error).message; } }
  return errors;
}
