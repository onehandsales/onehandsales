import { describe, expect, it } from "vitest";
import { cardInputResult } from "./card-input";
describe("card input boundary", () => {
  const card = { name: "Alex", number: "4242 4242 4242 4242", expiry: "12 / 30", cvc: "123" };
  const now = new Date("2026-12-10T00:00:00Z");
  it("accepts complete input and returns only the mock result", () => { expect(cardInputResult(card, now)).toBe("virtual-valid"); });
  it("rejects incomplete, invalid and expired input", () => { for (const patch of [{ name: "" }, { number: "4242424242424241" }, { expiry: "13/30" }, { cvc: "a12" }]) expect(cardInputResult({ ...card, ...patch }, now)).toBe("virtual-invalid"); expect(cardInputResult({ ...card, expiry: "11/26" }, now)).toBe("virtual-expired"); });
});
