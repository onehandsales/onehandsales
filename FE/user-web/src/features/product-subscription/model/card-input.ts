import type { PaymentFixture } from "./subscription";
export type CardInput = { name: string; number: string; expiry: string; cvc: string };
// 기능 : 카드 원문을 저장소에 전달하지 않고 입력 유효성만 기존 목 결제 상태로 변환한다.
export function cardInputResult(input: CardInput, now = new Date()): PaymentFixture {
  const digits = input.number.replace(/\s/g, "");
  if (!input.name.trim() || !/^\d{13,19}$/.test(digits) || !/^\d{3,4}$/.test(input.cvc)) return "virtual-invalid";
  let sum = 0;
  for (let index = digits.length - 1; index >= 0; index--) { let digit = Number(digits[index]); if ((digits.length - index) % 2 === 0) { digit *= 2; if (digit > 9) digit -= 9; } sum += digit; }
  if (sum % 10 !== 0) return "virtual-invalid";
  const match = /^(\d{2})\s*\/\s*(\d{2})$/.exec(input.expiry);
  if (!match || Number(match[1]) < 1 || Number(match[1]) > 12) return "virtual-invalid";
  return new Date(2000 + Number(match[2]), Number(match[1]), 1) <= now ? "virtual-expired" : "virtual-valid";
}
