import type { Scenario } from "@/features/preview";
export type CalendarConnection = { id: string; workspaceId: string; ownerId: string; provider: "google"; accountId: string; accountLabel: string; calendarId: string; calendars: { id: string; label: string }[]; status: "mock-connected" };
export type SchedulingScenario = Scenario | "callback-error";
export type SchedulingState = { version: number; scenario: SchedulingScenario };
export type ConnectionInput = { provider: "google"; accountId: "sample-primary" | "sample-secondary"; consent: boolean };
