import type { FormContent, FormQuestion, FormTemplate, QuestionType } from "../model/form-types";

// 기능 : 관찰된 질문의 원본 ID·선택지 ID를 만들며 복사본 ID와 구분한다.
function question(id: string, title: string, type: QuestionType, required = false, labels: string[] = []): FormQuestion {
  return { id: `template:graphic:${id}`, title, description: "", type, required, options: labels.map((label, index) => ({ id: `template:graphic:${id}:option-${index + 1}`, label })), attachment: null };
}
// 기능 : 지정 원본에서 확인한 Graphic Design Brief 구성을 반환한다.
export function graphicContent(): FormContent {
  return { title: "Graphic Design Brief", description: "Fill out this brief to tell us more about your project. We'll follow up with a call to discuss details and ask further questions.", questions: [
    question("url", "What is the URL (address) for your business website, if available?", "long"),
    question("business", "What is the official or legal name of your business, if applicable?", "long"),
    question("producing", "What are you producing?", "long"),
    question("medium", "What medium do you need?", "multiple", false, ["Logo", "Illustrations/Infographics", "1 or 2-pager", "Multi-page booklet", "Map", "Printed ad", "Postcard", "Powerpoint", "E-newsletter", "Poster", "Other"]),
    question("format", "What kind of file do you want?", "multiple", true, [".ppt", "PDF", ".png", "Word doc", ".eps", ".jpg", ".gif"]),
    question("brand", "Will you be wanting this graphic design work for:", "single", false, ["A rework or reimagining of an existing brand ethos and palette?"]),
    question("file", "If applicable, do you have any existing design elements that you wish incorporated in the design work we do for you? If so, please share relevant files and screenshots.", "upload"),
    question("budget", "Do you have a specific or maximum budget in mind for what we offer? (In USD)", "number", true),
    question("payment", "Please stipulate your preferred method of payment:", "single", true, ["Cash/Cheque", "Credit card", "Debit card", "Bank transfer", "Paypal/Stripe", "Other"]),
  ] };
}
const firstPage = ["Acupuncture Intake Form", "Architect Client Questionnaire", "Body Contouring Intake Form", "Brand Questionnaire", "Business Intake", "Business Partnership Questionnaire", "Business Questionnaire", "Chair Massage Intake Form", "Chiropractic Intake Form", "Client Application", "Client Attestation"];
const secondPage = ["Client Billing Form", "Client Booking Form", "Client Brief", "Client Complaint", "Client Confidentiality", "Client Consultation", "Client Enrolment", "Client Feedback", "Client Info", "Client Intake", "Client Onboarding"];
const design = ["Creative Intake Form", "Design Client Questionnaire", "Graphic Design Brief", "Graphic Design Client Questionnaire", "Graphic Design intake form", "Interior Design Client Questionnaire", "Logo Design Brief", "Logo Questionnaire", "Web Design Client Questionnaire", "Website Design Form"];
// 기능 : 확인한 32개 제목만 카탈로그로 제공하고 미수록 본문을 가짜 질문으로 채우지 않는다.
export function formTemplates(): FormTemplate[] {
  return [...firstPage, ...secondPage, ...design].map((title, index) => ({
    id: title === "Graphic Design Brief" ? "form-template:graphic" : `form-template:catalog-${index + 1}`,
    title, types: title === "Client Application" ? ["Client Onboarding", "Client Intake"] : title.includes("Feedback") ? ["Feedback"] : ["Client Intake"],
    industries: design.includes(title) ? ["Design"] : title.includes("Acupuncture") || title.includes("Chiropractic") || title.includes("Massage") ? ["Health"] : title.includes("Architect") ? ["Architecture"] : ["Other"],
    content: title === "Graphic Design Brief" ? graphicContent() : null,
    previewRequired: title === "Graphic Design Brief" ? ["template:graphic:url", "template:graphic:business", "template:graphic:producing"] : [],
  }));
}
