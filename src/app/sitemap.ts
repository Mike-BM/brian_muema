import { MetadataRoute } from 'next';
import { isLearningHubLive } from '@/lib/learning-hub-data';
import { getPublishedCourseSlugs } from '@/lib/learning-hub-db';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const learningHubLive = await isLearningHubLive();
  const courseSlugs = await getPublishedCourseSlugs();
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://brianmuema.com';

  return [
    {
      url: `${baseUrl}`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${baseUrl}/learning-hub`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    ...(learningHubLive
      ? [
          { url: `${baseUrl}/learning-hub/data-analysis`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.8 },
          { url: `${baseUrl}/learning-hub/data-science`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.8 },
        ]
      : []),
    ...(courseSlugs.length > 0
      ? [
          { url: `${baseUrl}/learning-hub/courses`, lastModified: new Date(), changeFrequency: 'weekly' as const, priority: 0.8 },
          ...courseSlugs.map((slug) => ({
            url: `${baseUrl}/learning-hub/courses/${slug}`,
            lastModified: new Date(),
            changeFrequency: 'monthly' as const,
            priority: 0.7,
          })),
        ]
      : []),
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
  ];
}
