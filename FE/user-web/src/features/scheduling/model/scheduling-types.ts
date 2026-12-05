import type { Scenario } from "@/features/preview";
export type CalendarConnection = { id: string; workspaceId: string; ownerId: string; provider: "google"; accountId: string; accountLabel: string; calendarId: string; calendars: { id: string; label: string }[]; status: "mock-connected" };
export type SchedulingScenario = Scenario | "callback-error";
export type SchedulingState = { version: number; contextRevision: number; scenario: SchedulingScenario };
export type ConnectionInput = { provider: "google"; accountId: "sample-primary" | "sample-secondary"; consent: boolean };
export type AvailabilityInterval = { id: string; start: string; end: string };
export type AvailabilityDay = { day: number; enabled: boolean; ranges: AvailabilityInterval[]; excluded: AvailabilityInterval[] };
export type EventDraft = { connectionId: string; calendarId: string; name: string; slug: string; duration: string; durationUnit: "minutes" | "hours"; meetingType: "video" | "phone" | "in-person"; location: string; description: string; confirmationEmail: boolean; timezone: string; includedCalendars: "all" | string[]; weekly: AvailabilityDay[]; advanced: EventAdvanced; branding: EventBranding };

export type TimeUnit = "minutes" | "hours" | "days";
export type EventAdvanced = { horizonDays: string; lead: string; leadUnit: TimeUnit; before: { enabled: boolean; value: string; unit: TimeUnit }; after: { enabled: boolean; value: string; unit: TimeUnit }; question: boolean; reminders: { id: string; value: string; unit: TimeUnit }[] };
export type EventBranding = { theme: "Standard" | "Classic" | "Sunrise" | "Sky" | "Coffee" | "Olive" | "Custom Theme"; custom: { background: string; accent: string }; logo: { id: string; name: string; file: File } | null; bonsai: boolean };
export type EventType = { id: string; workspaceId: string; ownerId: string; createdAt: number; revision: number; draft: EventDraft };
export type PublicEventType = { id: string; workspaceId: string; revision: number; companyName: string; slug: string; name: string; description: string; durationMinutes: number; meetingType: EventDraft["meetingType"]; location: string; timezone: string; branding: EventBranding };
