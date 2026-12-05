import { expect, it } from 'vitest';
import { setupLedger, ledgerScope, signal } from '@/test/bookkeeping';
import { emptyExpenseFilters } from '@/features/bookkeeping/model/expense-filters';
import { ledgerOverview, ledgerMonths } from '@/features/bookkeeping/model/ledger-overview';
import { createInvoicePaymentStore } from './create-invoice-payment-store';

// 기능 : 설정과 가상 결제 변경이 실제 receipt별 투영·준비 CSV·문서 snapshot을 바꾸지 않는지 확인한다.
it('G55/G56 preserves receipts, ledger totals and prepared CSV while new documents copy current defaults', async () => {
  const { runtime, scope, invoices, store, projects, clients } = setupLedger();
  const payments = createInvoicePaymentStore(runtime, () => Date.UTC(2024, 1, 6)); payments.connect();
  const created = await invoices.create(scope, { ...invoices.initialDraft(scope), clientId: 'studio-a:client-doe', projectId: 'studio-a:team-project-2' }, 'invoice', signal());
  const invoice = await invoices.updateDocument(scope, created.id, created.revision, { ...created, content: { ...created.content, items: [{ id: `${created.id}:item:local`, name: 'Work', description: '', quantity: '1', price: '70.04', unit: 'item', service: null }] } }, 'content', signal());
  const input = { amount: '20.00', method: 'cash' as const, day: '2024-02-06', note: '', notify: false, message: '' };
  const partial = await invoices.recordPayment(scope, invoice.id, invoice.revision, input, 'partial', signal());
  await invoices.recordPayment(scope, invoice.id, partial.revision, { ...input, amount: '50.04' }, 'full', signal());
  const original = await invoices.read(scope, signal()); const ledger = await store.read(scope, signal());
  const period = { from: '2024-01-01', to: '2024-02-06', currency: 'USD' as const };
  const view = ledgerOverview(ledger, period); const months = ledgerMonths(ledger, period);
  expect(view.paidMinor).toBe(7004); expect(view.incomes.filter(row => row.receiptId)).toHaveLength(2);
  const prepared = await store.prepareExpenseExport(scope, { ...emptyExpenseFilters, ...period }, 'prepared', signal());
  const bank = await store.readBankStatus(scope, signal()); const originalProjects = await projects.read(scope, signal()); const originalClients = await clients.read(scope, signal());

  const defaults = await invoices.saveDefaults(scope, { ...original.defaults, values: { ...original.defaults.values, taxRate: '5', lateFee: '10', dueDays: '30', note: '한글\n새 문서만' } }, 'defaults', signal());
  await invoices.savePresentation(scope, { ...original.presentation, values: { ...original.presentation.values, layout: 'Foundation', tipping: true, partialPayments: true } }, 'presentation', signal());
  await payments.begin(scope, 'connect', 'stripe-demo-a', signal()); await payments.verify(scope, 'connect', 'bonsai', '123456', signal()); await payments.verify(scope, 'connect', 'stripe', '654321', signal());
  const connection = await payments.complete(scope, 'connect', signal()); await payments.toggle(scope, connection.id, connection.revision, false, 'off', signal());
  await payments.begin(scope, 'reconnect', 'stripe-demo-b', signal()); await payments.verify(scope, 'reconnect', 'bonsai', '123456', signal()); await payments.verify(scope, 'reconnect', 'stripe', '654321', signal());
  const reconnected = await payments.complete(scope, 'reconnect', signal()); expect(reconnected).toMatchObject({ id: connection.id, cardPayments: false, accountId: 'stripe-demo-b' });
  expect((await invoices.read(scope, signal())).documents).toEqual(original.documents);
  const next = await invoices.create(scope, { ...invoices.initialDraft(scope), clientId: created.clientId, projectId: created.projectId }, 'new-copy', signal());
  expect(next.defaults).toMatchObject({ sourceId: defaults.id, sourceRevision: defaults.revision, taxRate: 5, lateFee: 10, dueDays: 30 });
  expect((await invoices.read(scope, signal())).documents.filter(row => row.id !== next.id)).toEqual(original.documents);
  const after = await store.read(scope, signal()); expect(after).toEqual(ledger); expect(ledgerOverview(after, period)).toEqual(view); expect(ledgerMonths(after, period)).toEqual(months);
  expect(await store.readExpenseExport(scope, 'prepared', signal())).toEqual(prepared);
  expect(await store.readBankStatus(scope, signal())).toEqual(bank);
  expect(await projects.read(scope, signal())).toEqual(originalProjects); expect(await clients.read(scope, signal())).toEqual(originalClients);
  runtime.setWorkspace('studio-a-two'); expect(await payments.read(ledgerScope(runtime), signal())).toBeNull();
  runtime.setWorkspace('studio-a'); runtime.setSession(null); runtime.setSession('preview-a'); const restored = ledgerScope(runtime);
  expect(await payments.read(restored, signal())).toEqual(reconnected); await expect(store.readExpenseExport(restored, 'prepared', signal())).rejects.toThrow('unavailable');
  const renewed = await store.prepareExpenseExport(restored, { ...emptyExpenseFilters, ...period }, 'after-session', signal()); expect(renewed.rows).toEqual(prepared.rows); expect(renewed.csv).toBe(prepared.csv);
  expect(ledgerOverview(await store.read(restored, signal()), period)).toEqual(view);
});
