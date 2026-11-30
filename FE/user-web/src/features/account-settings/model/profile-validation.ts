import type { ProfileDraft } from "./profile-types";
// 기능 : 개인 표시용 입력만 검증하고 실제 인증 이메일·파일 업로드와 분리한다.
export function profileErrors(draft: ProfileDraft) {
  const errors: Partial<Record<keyof ProfileDraft, string>> = {};
  if (!draft.firstName.trim() || draft.firstName.trim().length > 120) errors.firstName = "Enter a first name (1–120 characters).";
  if (draft.lastName.trim().length > 120) errors.lastName = "Use at most 120 characters.";
  if (draft.title.trim().length > 160) errors.title = "Use at most 160 characters.";
  if (draft.email.length > 254 || !/^[^\s@]+@[^\s@]+\.(test|invalid)$/i.test(draft.email.trim())) errors.email = "Use a fictional .test or .invalid email. Login credentials are unchanged.";
  if (draft.photo && (!(draft.photo instanceof File) || !["image/png", "image/jpeg", "image/webp"].includes(draft.photo.type) || !draft.photo.size || draft.photo.size > 2 * 1024 * 1024)) errors.photo = "Choose a PNG, JPEG or WebP image up to 2 MB.";
  return errors;
}
