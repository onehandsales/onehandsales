import type { PreviewScope } from "@/features/preview";
export type DeletionIntent = Readonly<{ requestId: string; accountId: string; scope: PreviewScope }>;
export type DeletionReceipt = DeletionIntent & { result: "local-confirmation"; sessionRevision: number };
export type AccountDeletion = {
  begin(scope: PreviewScope): DeletionIntent;
  confirm(scope: PreviewScope, input: DeletionIntent, confirmed: boolean, signal: AbortSignal): Promise<DeletionReceipt>;
  cancel(requestId: string): void;
  read(scope: PreviewScope): DeletionReceipt | null;
  invalidate(reset: boolean): void;
};
