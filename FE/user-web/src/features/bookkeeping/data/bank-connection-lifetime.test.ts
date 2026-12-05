import { expect, it } from "vitest";
import { bankConnectionCommands } from "./bank-connection-commands";
import type { PreviewScope } from "@/features/preview";

// 기능 : 지연된 이전 정리를 실제 순서대로 완료시켜 같은 키의 새 요청 잠금을 검증한다.
it("G70 keeps the new running request when an older reset request finishes", async () => {
  const waits: { resolve(): void; reject(reason: Error): void }[] = [];
  const bank = bankConnectionCommands({ assertOwner() {}, scenario: () => "normal", wait: () => new Promise<void>((resolve, reject) => waits.push({ resolve, reject })) });
  const scope: PreviewScope = { workspaceId: "studio-a", actorId: "preview-a", revision: 1 }, signal = new AbortController().signal;
  const old = bank.continueBank(scope, "same", signal); const oldResult = expect(old).rejects.toMatchObject({ name: "AbortError" });
  bank.reset(); const next = bank.continueBank(scope, "same", signal);
  waits[0]!.reject(new DOMException("Replaced", "AbortError")); await oldResult;
  const duplicate = bank.continueBank(scope, "same", signal);
  expect(waits).toHaveLength(2); waits[1]!.resolve();
  expect(await duplicate).toEqual(await next);
});
