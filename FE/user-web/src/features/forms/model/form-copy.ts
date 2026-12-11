import type { MessageKey } from "@/lib/i18n/messages";
import type { QuestionType } from "./form-types";

export const questionLabel = {
  short: "formEditor.kindShort", long: "formEditor.kindLong", number: "formEditor.kindNumber",
  single: "formEditor.kindSingle", multiple: "formEditor.kindMultiple", date: "formEditor.kindDate",
  content: "formEditor.kindContent", download: "formEditor.kindDownload", upload: "formEditor.kindUpload",
  dropdown: "formEditor.kindDropdown", rating: "formEditor.kindRating", website: "formEditor.kindWebsite",
  phone: "formEditor.kindPhone",
} as const satisfies Record<QuestionType, MessageKey>;

type CategoryLabel = Extract<MessageKey, `formEditor.category${string}` | `formEditor.industry${string}`>;
const categoryLabels: Partial<Record<string, CategoryLabel>> = {
  "Type": "formEditor.categoryType",
  "Industry": "formEditor.categoryIndustry",
  "Client Intake": "formEditor.categoryIntake",
  "Client Request": "formEditor.categoryRequest",
  "Client Onboarding": "formEditor.categoryOnboarding",
  "Registration": "formEditor.categoryRegistration",
  "Contact forms": "formEditor.categoryContact",
  "Research": "formEditor.categoryResearch",
  "Feedback": "formEditor.categoryFeedback",
  "Other": "formEditor.categoryOther",
  "Beauty & Self-Care": "formEditor.industryBeauty",
  "Health": "formEditor.industryHealth",
  "Design": "formEditor.industryDesign",
  "Marketing": "formEditor.industryMarketing",
  "Coaching": "formEditor.industryCoaching",
  "Accounting & Finance": "formEditor.industryAccounting",
  "Photography": "formEditor.industryPhoto",
  "Legal": "formEditor.industryLegal",
  "Consulting": "formEditor.industryConsulting",
  "Architecture": "formEditor.industryArchitecture",
  "Real Estate": "formEditor.industryRealEstate",
  "Development": "formEditor.industryDevelopment",
  "Event Planning": "formEditor.industryEvent",
};

// 기능 : 카탈로그의 고정 분류 키는 유지하고 표시 언어만 변환한다.
export function formCategoryLabel(category: string) {
  return Object.hasOwn(categoryLabels, category) ? categoryLabels[category] : undefined;
}

// 기능 : 기존 목 입력 오류에 대응하는 문구를 화면 언어로 고른다.
export function formErrorLabel(error: string) {
  switch (error) {
    case "Enter a form title of 1–200 characters.": return "formEditor.errorTitle";
    case "Enter each question title (up to 1,000 characters) and keep descriptions within 4,000 characters.": return "formEditor.errorQuestion";
    case "Enter option labels of 1–500 characters.": return "formEditor.errorOption";
    case "Use up to 4,000 description characters and 100 elements at this time.": return "formEditor.errorDescription";
    case "Add 1–50 options to each choice question.": return "formEditor.errorOptionCount";
    case "Choose a file for each Files Download element.": return "formEditor.errorAttachment";
    case "Choose a PDF, text, PNG, JPEG or WebP file.": return "formEditor.errorFileType";
    case "Choose a file up to 2 MB.": return "formEditor.errorFileSize";
    default: return "formEditor.failure";
  }
}

type DeliveryError = Extract<MessageKey, `formDelivery.error${string}` | `formDelivery.retryReceipt${string}`>;

// 기능 : 응답 검증과 재조회에 저장된 기존 문구에서 표시 언어만 결정한다.
export function formDeliveryIssue(error: string): DeliveryError | "formEditor.errorFileType" | "formEditor.errorFileSize" {
  switch (error) {
    case "Enter a name of 1–200 characters.": return "formDelivery.errorName";
    case "Enter a valid email address.": return "formDelivery.errorEmail";
    case "Please answer this required question.": return "formDelivery.errorRequired";
    case "Please enter a number value": return "formDelivery.errorNumber";
    case "Choose a valid attachment.": return "formDelivery.errorAttachment";
    case "Choose valid options for this question.": return "formDelivery.errorOptions";
    case "Enter a text value for this question.": return "formDelivery.errorText";
    case "Use at most 4,000 characters.": return "formDelivery.errorLength";
    case "Enter a valid date from 1900 to 9999 (YYYY-MM-DD).": return "formDelivery.errorDate";
    case "Choose a rating from 1 to 5.": return "formDelivery.errorRating";
    case "Enter a valid phone number.": return "formDelivery.errorPhone";
    case "Enter an http or https website address.": return "formDelivery.errorWebsite";
    case "An answer belongs to a different form version.": return "formDelivery.errorVersion";
    case "Confirm that you are not a robot.": return "formDelivery.errorCaptcha";
    case "Choose a PDF, text, PNG, JPEG or WebP file.": return "formEditor.errorFileType";
    case "Choose a file up to 2 MB.": return "formEditor.errorFileSize";
    case "Use a file name of at most 200 characters.":
    case "Use a file name of 1–200 characters.": return "formDelivery.errorFileName";
    case "This recipient link is unavailable. Use the public link or request a new shared link.": return "formDelivery.errorRecipientLink";
    case "Response is saved. Retry receipt lookup without submitting again.": return "formDelivery.retryReceiptSaved";
    case "Unable to check this visit's receipt. Retry receipt lookup.": return "formDelivery.retryReceiptUnknown";
    default: return "formDelivery.errorSubmit";
  }
}
