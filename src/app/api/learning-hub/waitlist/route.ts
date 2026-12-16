import { jsonNoCache } from '@/lib/github';
import { isDatabaseConfigured } from '@/db';
import { clientIp, rateLimit } from '@/lib/rate-limit';
import { joinCourseWaitlist, validateWaitlist } from '@/lib/learning-hub-db';

export const dynamic = 'force-dynamic';

/** Public: a visitor asks to be told when enrolment opens for a published course. */
export async function POST(request: Request) {
  if (!rateLimit(`waitlist:${clientIp(request)}`, 8, 10 * 60 * 1000)) {
    return jsonNoCache({ error: 'Too many attempts. Please try again in a few minutes.' }, 429);
  }

  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    body = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return jsonNoCache({ error: 'Please check your details and try again.' }, 400);
  }

  // Bots fill the hidden field; pretend it worked so they move on.
  if (typeof body.website === 'string' && body.website) return jsonNoCache({ ok: true, status: 'joined' });

  const checked = validateWaitlist(body);
  if (!checked.ok) return jsonNoCache({ error: checked.error }, 400);

  const slug = typeof body.courseSlug === 'string' ? body.courseSlug.slice(0, 120) : '';
  if (!slug) return jsonNoCache({ error: 'Please choose a course.' }, 400);

  if (!isDatabaseConfigured()) {
    return jsonNoCache({ error: 'The waitlist is not available yet. Please use the contact form instead.' }, 503);
  }

  try {
    const result = await joinCourseWaitlist(slug, checked.value);
    if (result === 'not_found') return jsonNoCache({ error: 'This course is not available.' }, 404);
    return jsonNoCache({ ok: true, status: result });
  } catch (e) {
    console.error('waitlist error', e);
    return jsonNoCache({ error: 'Something went wrong. Please try again.' }, 500);
  }
}
