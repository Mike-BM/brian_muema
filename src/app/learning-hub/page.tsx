import type { Metadata } from "next";
import { getLearningHubData, isLearningHubLive } from "@/lib/learning-hub-data";
import { getPublishedCourseSlugs } from "@/lib/learning-hub-db";
import { CoursesCallout } from "@/components/learning-hub/CoursesCallout";
import { LearningHubComingSoon } from "@/components/learning-hub/LearningHubComingSoon";
import { LearningHubHero } from "@/components/learning-hub/LearningHubHero";
import { LearningPathsSection } from "@/components/learning-hub/LearningPathsSection";
import { LearningResourcesSection } from "@/components/learning-hub/LearningResourcesSection";
import { WorkshopsSection } from "@/components/learning-hub/WorkshopsSection";
import { PracticalProjectsSection } from "@/components/learning-hub/PracticalProjectsSection";
import { LearnerShowcaseSection } from "@/components/learning-hub/LearnerShowcaseSection";
import { ExternalKnowledgeSection } from "@/components/learning-hub/ExternalKnowledgeSection";
import { LearningAccessSection } from "@/components/learning-hub/LearningAccessSection";
import { LearningContactSection } from "@/components/learning-hub/LearningContactSection";
import { StudentsGrid } from "@/components/StudentsGrid";
import { visibleStudents } from "@/lib/students";
import { HUB_NAME } from "@/components/learning-hub/hub-brand";

export const metadata: Metadata = {
  title: HUB_NAME,
  description:
    "Coming soon. A space for practical learning in Data Analysis and Data Science. Stay tuned.",
  openGraph: {
    title: `${HUB_NAME} | Learn by Doing. Build with Data.`,
    description:
      "A dedicated space for practical learning, knowledge sharing and skill development in Data Analysis and Data Science.",
    url: "https://brianmuema.com/learning-hub",
    siteName: HUB_NAME,
    type: "website",
  },
  alternates: {
    canonical: "https://brianmuema.com/learning-hub",
  },
};

// Always evaluate on the server per request so the admin switch takes effect immediately.
export const dynamic = "force-dynamic";

export default async function LearningHubPage() {
  // Not live yet: show the "Stay tuned" page and never even load the content.
  const hasCourses = (await getPublishedCourseSlugs()).length > 0;
  const students = visibleStudents((await getLearningHubData()).learnerShowcase);

  if (!(await isLearningHubLive())) {
    return (
      <>
        {hasCourses && <CoursesCallout />}
        <LearningHubComingSoon />
        {students.length > 0 && (
          <section className="pb-16 sm:pb-20 bg-background">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
              <StudentsGrid
                students={students}
                title="Students who learned here"
                subtitle="What they learned, in their own words, shown with their permission."
              />
            </div>
          </section>
        )}
      </>
    );
  }

  const data = await getLearningHubData();

  return (
    <div className="flex flex-col min-h-screen">
      {hasCourses && <CoursesCallout />}
      <LearningHubHero />
      <LearningPathsSection paths={data.paths} />
      <LearningResourcesSection resources={data.resources} />
      <WorkshopsSection workshops={data.workshops} />
      <PracticalProjectsSection projects={data.projects} />
      {students.length > 0 && <LearnerShowcaseSection learners={students} />}
      <ExternalKnowledgeSection sites={data.externalKnowledgeSites} />
      <LearningAccessSection />
      <LearningContactSection />
    </div>
  );
}

