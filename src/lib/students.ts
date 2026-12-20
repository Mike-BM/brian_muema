import type { LearnerShowcase } from "./learning-hub-types";

/**
 * Students that may be shown publicly: the admin ticked "agreed to be shown" AND a real photo was uploaded.
 * Every public place that lists students goes through this, so one rule protects them all.
 */
export function visibleStudents(list: LearnerShowcase[]): LearnerShowcase[] {
  return list.filter((l) => l.publishedWithConsent === true && !!l.image && !l.image.includes("placeholder"));
}
