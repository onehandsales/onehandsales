import { LocaleProvider } from "@/lib/i18n/locale-provider";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { bookkeepingSeed } from "../data/bookkeeping-seed";
import { LedgerSummaryChart } from "./ledger-summary-chart";
import { ledgerView } from "../model/bookkeeping-values";
// 기능 : 여러 해 기간의 과거 수입도 그래프와 합계에 포함하되 기간 밖·다른 통화는 제외한다.
it("G63/G67 includes earlier years in the shared chart without including other currencies or dates", () => {
  const data = bookkeepingSeed("studio-a"); const original = data.incomes[0]!; data.incomes.push({ ...original, id: "prior", day: "2023-12-31", amountMinor: 50000 }, { ...original, id: "eur", currency: "EUR", amountMinor: 900000 }, { ...original, id: "outside", day: "2022-12-31", amountMinor: 900000 });
  const period = { from: "2023-12-01", to: "2024-02-06", currency: "USD" as const }; const markup = renderToStaticMarkup(<LocaleProvider storage={{ getItem: () => "en", setItem() {} }}><LedgerSummaryChart data={data} period={period} /></LocaleProvider>);
  expect(ledgerView(data, period).manualMinor).toBe(60000); expect(markup).toContain("$500.00"); expect(markup).not.toContain("$9,000.00"); expect(markup).toContain("Jan 23"); expect(markup).toContain("Jan 24"); expect(data.incomes[0]).toEqual(original);
});
