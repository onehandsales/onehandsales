import { translate } from "@/lib/i18n/translate";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { bookkeepingSeed } from "../data/bookkeeping-seed";
import { LedgerIncomes } from "./ledger-incomes";

// 기능 : 열린 수입 메뉴에도 재조회·읽기 전용 전환을 적용하고 허용 이후 같은 ID로 삭제를 요청한다.
it("G67 blocks an already-open delete action while rows are read-only", async () => {
  const container = document.createElement("div"); document.body.append(container); const root = createRoot(container);
  const rows = bookkeepingSeed("studio-a").incomes; const onDelete = vi.fn();
  const deleteLabel = translate("ko", { key: "ledger.deleteIncome" });
  // 기능 : 같은 행과 컴포넌트를 유지한 채 부모의 재조회 접근 상태만 변경한다.
  async function render(editable: boolean) { await act(async () => root.render(<MemoryRouter><LedgerIncomes canDelete={() => true} rows={rows} editable={editable} onOpen={() => {}} onDelete={onDelete} /></MemoryRouter>)); }
  try {
    await render(true); await act(async () => container.querySelector<HTMLButtonElement>("[data-income-menu]")!.click());
    const remove = Array.from(container.querySelectorAll<HTMLButtonElement>("button")).find(row => row.textContent === deleteLabel)!;
    const old = (remove as unknown as Record<string, { onClick(): void }>)[Object.keys(remove).find(key => key.startsWith("__reactProps$"))!]!.onClick;
    await render(false); await act(async () => old()); expect(onDelete).not.toHaveBeenCalled();
    await render(true); await act(async () => old()); expect(onDelete).not.toHaveBeenCalled();
    await act(async () => container.querySelector<HTMLButtonElement>("[data-income-menu]")!.click());
    await act(async () => Array.from(container.querySelectorAll<HTMLButtonElement>("button")).find(row => row.textContent === deleteLabel)!.click()); expect(onDelete).toHaveBeenCalledOnce(); expect(onDelete.mock.calls[0]![0].id).toBe(rows[0]!.id);
  } finally { await act(async () => root.unmount()); container.remove(); }
});
