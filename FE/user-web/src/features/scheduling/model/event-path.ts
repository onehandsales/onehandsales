import type { EventType } from "./scheduling-types";
// 기능 : 잘린 원본 URL 대신 작업공간·유형 ID·현재 slug가 명시된 로컬 경로를 만든다.
export function eventTypePath(row: Pick<EventType, "workspaceId" | "id"> & { draft: { slug: string } }) { return `/book/${encodeURIComponent(row.workspaceId)}/${encodeURIComponent(row.id)}/${encodeURIComponent(row.draft.slug)}`; }
