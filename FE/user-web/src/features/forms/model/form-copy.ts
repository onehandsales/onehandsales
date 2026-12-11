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
