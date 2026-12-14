import { teamEn } from "@/lib/i18n/team-messages";
import type { Message } from "@/lib/i18n/translate";
import type { TeamRow } from "./team-types";

type TeamErrorKey = Extract<keyof typeof teamEn, `team.err${string}`>;
const errorEntries = Object.entries(teamEn) as [keyof typeof teamEn, string][];
const teamErrors = new Map(errorEntries.flatMap(([key, message]) =>
  key.startsWith("team.err") ? [[message, key as TeamErrorKey]] : [],
));
const roleKeys = { Owner: "team.owner", Collaborator: "team.collaborator", Partner: "team.partner" } as const;

// 기능 : 기존 팀·인증 오류를 현재 언어로 표시하고 알 수 없는 오류에는 화면의 복구 안내를 사용한다.
export function teamErrorCopy(error: string, fallback: Message, t: (message: Message) => string) {
  const key = teamErrors.get(error);
  return t(key ? { key } : fallback);
}

// 기능 : 저장된 역할 값을 유지하면서 세 언어의 표시 이름을 제공한다.
export function teamRoleCopy(role: TeamRow["role"], t: (message: Message) => string) {
  return t({ key: roleKeys[role] });
}
