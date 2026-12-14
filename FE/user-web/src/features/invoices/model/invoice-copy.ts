// 기능 : 기존 목 입력 검증을 로케일별 필드 안내로 연결한다.
export function invoiceIssueLabel(error: string) {
  switch (error) {
    case "Enter a valid date from 1900 to 9998 (YYYY-MM-DD).":
    case "Enter a valid calendar date.":
      return "invoice.dateError";
    case "Due date must be on or after the issue date.":
      return "invoice.dueOrder";
    case "Repeat until must be on or after the issue date.":
      return "invoice.repeatOrder";
    case "Choose an available client.":
      return "invoice.chooseClientError";
    case "Choose a project belonging to the selected client.":
      return "invoice.chooseProjectError";
    default:
      return "invoice.formError";
  }
}
