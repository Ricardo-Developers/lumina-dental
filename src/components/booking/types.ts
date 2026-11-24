import type { BookableDentist, BookableService } from "@/lib/booking/catalog";
import type { SitePages } from "@/lib/content/page-types";
import type { LocationSummary, ServiceCategory, SiteSettings } from "@/lib/content/types";

export type BookingContent = SitePages["reservar"];
export type Units = { durationUnit: string; hoursUnit: string; fromLabel: string };

export type WizardData = {
  content: BookingContent;
  settings: Pick<SiteSettings, "labels" | "contact" | "locale" | "currency" | "timezone">;
  categories: ServiceCategory[];
  services: BookableService[];
  locations: Pick<LocationSummary, "slug" | "name" | "address" | "reference" | "district" | "imagePath" | "hours" | "closures">[];
  dentists: BookableDentist[];
  units: Units;
  maxAdvanceDays: number;
};

export type PickedSlot = { start: string; time: string; date: string };

export const STEP_KEYS = ["service", "location", "dentist", "time", "details"] as const;
export type StepKey = (typeof STEP_KEYS)[number];
