import type { Metadata } from "next";
import { Suspense } from "react";

import AboutHero from "@/components/about/AboutHero";
import CompanyStats from "@/components/about/CompanyStats";
import CEOMessage from "@/components/about/CEOMessage";
import MissionVisionValues from "@/components/about/MissionVisionValues";
import LeadershipTeam from "@/components/about/LeadershipTeam";
import AboutCTA from "@/components/about/AboutCTA";

import {
  getAboutPageData,
  getAboutPageSEO,
} from "@/services/about.service";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getAboutPageSEO();

  return {
    title: seo.title,
    description: seo.description,

    openGraph: {
      title: seo.title,
      description: seo.description,
      type: "website",
    },

    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
    },
  };
}

async function AboutPageContent() {
  const data = await getAboutPageData();

  return (
    <main className="min-h-screen bg-white">
      {data.sections.hero && (
        <AboutHero data={data.hero} />
      )}

      {data.sections.stats && (
        <CompanyStats
          stats={data.stats}
          overlapHero={data.sections.hero}
        />
      )}

      {data.sections.ceo && (
        <CEOMessage data={data.ceo} />
      )}

      {data.sections.principles && (
        <MissionVisionValues
          principles={data.principles}
        />
      )}

      {data.sections.team && (
        <LeadershipTeam team={data.team} />
      )}

      {data.sections.cta && (
        <AboutCTA data={data.cta} />
      )}
    </main>
  );
}

function AboutPageSkeleton() {
  return (
    <main
      className="min-h-screen bg-white"
      aria-busy="true"
      aria-label="Loading about page"
    >
      <div className="animate-pulse motion-reduce:animate-none">
        <div className="h-[420px] bg-[#0b162c] sm:h-[500px] lg:h-[600px]" />

        <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8 lg:px-12">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-28 rounded-2xl bg-slate-100"
              />
            ))}
          </div>

          <div className="mt-10 h-[400px] rounded-3xl bg-slate-100" />
        </div>
      </div>
    </main>
  );
}

export default function AboutPage() {
  return (
    <Suspense fallback={<AboutPageSkeleton />}>
      <AboutPageContent />
    </Suspense>
  );
}