import 'server-only';
import { getDb, isDatabaseConfigured } from '@/db';
import * as q from './learning-hub-queries';

/** Server-side Learning Hub data access, bound to the real database. */
export const getLearningHubSettings = () => q.getSettings(getDb());

export const listPublishedPathways = () => q.listPathwaysWithCourses(getDb(), { publishedOnly: true });
export const listAllPathways = () => q.listPathwaysWithCourses(getDb(), { publishedOnly: false });

export const getPublishedCourse = (slug: string) => q.getCourseBySlug(getDb(), slug, { publishedOnly: true });
export const getCourseForAdmin = (slug: string) => q.getCourseBySlug(getDb(), slug, { publishedOnly: false });

/** Slugs of published courses, or an empty list if the database is missing or unreachable. Used by links and the sitemap. */
export async function getPublishedCourseSlugs(): Promise<string[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    return (await listPublishedPathways()).flatMap((p) => p.courses.map((c) => c.slug));
  } catch (e) {
    console.error('could not list published courses', e);
    return [];
  }
}

export const joinCourseWaitlist = (slug: string, input: q.WaitlistInput) => q.joinWaitlist(getDb(), slug, input);

export { effectiveFees, validateWaitlist } from './learning-hub-queries';
export type { LearningHubSettings, PathwayWithCourses } from './learning-hub-queries';
