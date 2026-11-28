import type { EventAdvanced, EventBranding, EventDraft } from "./scheduling-types";
export const eventThemes = { Standard: ["#e6ebec", "#d8dfe0"], Classic: ["#084c3b", "#5c7b61"], Sunrise: ["#ffa52f", "#ffd235"], Sky: ["#c2e6e3", "#9dcfd0"], Coffee: ["#242b27", "#9b735d"], Olive: ["#737b72", "#90968c"], "Custom Theme": ["#e6ebec", "#d8dfe0"] } as const;
export const additionalQuestion = "Please share anything that will help prepare for our meeting.";
// 기능 : 관찰된 고급 설정 기본값을 서로 독립된 작성 초안으로 만든다.
export function defaultAdvanced(): EventAdvanced { return { horizonDays: "30", lead: "8", leadUnit: "hours", before: { enabled: false, value: "15", unit: "minutes" }, after: { enabled: false, value: "15", unit: "minutes" }, question: false, reminders: [{ id: crypto.randomUUID(), value: "1", unit: "hours" }] }; }
// 기능 : 회사 정보와 독립된 유형별 기본 브랜딩을 제공한다.
export function defaultBranding(): EventBranding { return { theme: "Standard", custom: { background: "#e6ebec", accent: "#d8dfe0" }, logo: null, bonsai: false }; }
// 기능 : 빈 값과 실제 0을 구분해 명시된 목 시간 단위의 정수 분을 계산한다.
export function settingMinutes(value: string, unit: string) { const factor = { minutes: 1, hours: 60, days: 1440 }[unit]; const result = Number(value) * (factor ?? NaN); return /^\d+(?:\.\d+)?$/.test(value) && Number.isInteger(result) ? result : NaN; }
// 기능 : 기간·리드타임·활성 버퍼·알림을 각각 검증하고 숨겨진 버퍼 입력은 보존한다.
export function advancedIssue(value: EventAdvanced) {
  if (!/^\d+$/.test(value.horizonDays) || Number(value.horizonDays) > 365) return "Enter a booking window of 0–365 days.";
  const lead = settingMinutes(value.lead, value.leadUnit); if (!Number.isFinite(lead) || lead < 0 || lead > 525600) return "Enter a valid lead time of 0–365 days.";
  for (const [label, buffer] of [["Before", value.before], ["After", value.after]] as const) { if (!buffer.enabled) continue; const minutes = settingMinutes(buffer.value, buffer.unit); if (!Number.isFinite(minutes) || minutes < 0 || minutes > 1440) return `${label} buffer must be 0–1,440 whole minutes.`; }
  if (value.reminders.length > 5 || new Set(value.reminders.map(row => row.id)).size !== value.reminders.length) return "Use up to five independent reminders.";
  if (value.reminders.some(row => !row.id || !Number.isFinite(settingMinutes(row.value, row.unit)) || settingMinutes(row.value, row.unit) < 0 || settingMinutes(row.value, row.unit) > 525600)) return "Enter a valid reminder interval of 0–365 days.";
  return "";
}
// 기능 : 로컬 이미지의 형식·크기만 검사하고 외부 업로드 성공을 만들지 않는다.
export function eventImageIssue(file: File) { return !["image/png", "image/jpeg", "image/webp"].includes(file.type) ? "Choose a PNG, JPEG or WebP image." : file.size === 0 || file.size > 5 * 1024 * 1024 ? "Choose a non-empty image up to 5 MB." : ""; }
// 기능 : 사용자 지정 색의 형식과 저장 이미지의 목 지원 범위를 검증한다.
export function brandingIssue(value: EventBranding) { if (!(value.theme in eventThemes)) return "Select a supported theme."; if (value.theme === "Custom Theme" && !Object.values(value.custom).every(color => /^#[\da-f]{6}$/i.test(color))) return "Enter six-digit hex colors such as #A1B2C3."; return value.logo ? eventImageIssue(value.logo.file) : ""; }
// 기능 : 사용자 지정 테마에서만 직접 색을 적용하고 다른 테마의 기본색과 로고를 분리한다.
export function eventColors(value: EventBranding): readonly [string, string] { return value.theme === "Custom Theme" ? [value.custom.background, value.custom.accent] : eventThemes[value.theme]; }
// 기능 : 파일 ID·메타데이터를 포함해 재시도가 같은 저장 초안을 가리키는지 식별한다.
export function eventDraftFingerprint(draft: EventDraft) { return JSON.stringify({ ...draft, branding: { ...draft.branding, logo: draft.branding.logo ? { id: draft.branding.logo.id, name: draft.branding.logo.name, size: draft.branding.logo.file.size, type: draft.branding.logo.file.type, modified: draft.branding.logo.file.lastModified } : null } }); }

// 기능 : 어두운 테마·직접 지정 색에서도 공개 제목과 선택 날짜의 읽을 수 있는 대비를 유지한다.
export function eventTextColor(hex: string) { const channels = [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16) / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4); const luminance = channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722; return luminance > 0.179 ? "#0b1713" : "#ffffff"; }
