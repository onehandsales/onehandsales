import type { PaymentFixture } from "./subscription";

export type CardInput = { name: string; number: string; expiry: string; cvc: string };

// 기능 : 카드 원문을 저장소에 전달하지 않고 입력 오류의 필드와 기존 목 결제 상태를 반환한다.
export function validateCardInput(input: CardInput, now = new Date()): { fixture: PaymentFixture; field?: keyof CardInput } {
  const digits = input.number.replace(/\s/g, "");
  if (!/^\d{13,19}$/.test(digits)) return { fixture: "virtual-invalid", field: "number" };
  let sum = 0;
  for (let index = digits.length - 1; index >= 0; index--) {
    let digit = Number(digits[index]);
    if ((digits.length - index) % 2 === 0) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  if (sum % 10 !== 0) return { fixture: "virtual-invalid", field: "number" };
  if (!input.name.trim()) return { fixture: "virtual-invalid", field: "name" };
  const match = /^(\d{2})\s*\/\s*(\d{2})$/.exec(input.expiry);
  if (!match || Number(match[1]) < 1 || Number(match[1]) > 12) return { fixture: "virtual-invalid", field: "expiry" };
  if (!/^\d{3,4}$/.test(input.cvc)) return { fixture: "virtual-invalid", field: "cvc" };
  if (new Date(2000 + Number(match[2]), Number(match[1]), 1) <= now) return { fixture: "virtual-expired", field: "expiry" };
  return { fixture: "virtual-valid" };
}
