import type { Scenario } from "@/features/preview";
export type CalendarConnection = { id: string; workspaceId: string; ownerId: string; provider: "google"; accountId: string; accountLabel: string; calendarId: string; calendars: { id: string; label: string }[]; status: "mock-connected" };
export type SchedulingScenario = Scenario | "callback-error";
export type SchedulingState = { version: number; scenario: SchedulingScenario };
export type ConnectionInput = { provider: "google"; accountId: "sample-primary" | "sample-secondary"; consent: boolean };
export type AvailabilityInterval = { id: string; start: string; end: string };
export type AvailabilityDay = { day: number; enabled: boolean; ranges: AvailabilityInterval[]; excluded: AvailabilityInterval[] };
export type EventDraft = { connectionId: string; calendarId: string; name: string; slug: string; duration: string; durationUnit: "minutes" | "hours"; meetingType: "video" | "phone" | "in-person"; location: string; description: string; confirmationEmail: boolean; timezone: string; includedCalendars: "all" | string[]; weekly: AvailabilityDay[] };
