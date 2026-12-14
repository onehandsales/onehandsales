import { FUTURE_INVOICE_ERROR } from "./invoice-delivery";

// 기능 : 발송 오류에서 먼저 수정해야 할 조건을 현재 언어로 표시한다.
export function billingDeliveryError(error: string) {
  switch (error) {
    case FUTURE_INVOICE_ERROR: return "billing.futureSchedule";
    case "Save or cancel your invoice changes before sending or scheduling.": return "billing.saveBeforeSend";
    case "Choose an available recipient.": return "billing.chooseRecipientError";
    case "Save at least one item with a positive invoice total before sending.": return "billing.positiveTotal";
    default: return "billing.deliveryFailed";
  }
}

// 기능 : 입금 오류에서 잔액·금액 단위·입금일에 맞는 안내를 선택한다.
export function billingReceiptError(error: string) {
  switch (error) {
    case "Payment must be greater than zero and no more than the outstanding balance.": return "billing.amountRange";
    case "Enter a positive USD amount with at most two decimal places.": return "billing.amountPrecision";
    case "Date paid cannot be in the future here.": return "billing.futureReceipt";
    case "Enter a valid calendar date.":
    case "Enter a valid date from 1900 to 9998 (YYYY-MM-DD).": return "invoice.dateError";
    default: return "billing.paymentError";
  }
}
