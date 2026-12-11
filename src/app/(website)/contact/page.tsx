import type { Metadata } from "next";
import { Suspense } from "react";

import ContactHero from "@/components/contact/ContactHero";
import ContactChannels from "@/components/contact/ContactChannels";
import ContactForm from "@/components/contact/ContactForm";
import ContactOffices from "@/components/contact/ContactOffices";
import ContactCTA from "@/components/contact/ContactCTA";

import { getContactPageData } from "@/services/contact.service";

// Dynamic SEO Metadata

export async function generateMetadata(): Promise<Metadata> {
  const data = await getContactPageData();

  return {
    title: data.seo.title,
    description: data.seo.description,

    openGraph: {
      title: data.seo.title,
      description: data.seo.description,
      type: "website",

      images: [
        {
          url: data.hero.image,
          width: 1920,
          height: 900,
          alt: "CTI System & Solutions Contact",
        },
      ],
    },

    twitter: {
      card: "summary_large_image",
      title: data.seo.title,
      description: data.seo.description,
      images: [data.hero.image],
    },
  };
}

// Dynamic Contact Page Content

async function ContactPageContent() {
  const data = await getContactPageData();

  return (
    <main className="min-h-screen bg-white">
      <ContactHero hero={data.hero} />

      <ContactChannels
        channels={data.channels}
      />

      <ContactForm
        services={data.services}
        whatsapp={data.whatsapp}
      />

      <ContactOffices
        offices={data.offices}
      />

      <ContactCTA
        whatsapp={data.whatsapp}
      />
    </main>
  );
}

// Contact Page Loading State

function ContactPageSkeleton() {
  return (
    <main
      className="min-h-screen bg-white"
      aria-busy="true"
      aria-label="Loading contact page"
    >
      <div className="animate-pulse motion-reduce:animate-none">
        <div className="h-[420px] bg-[#0b162c] sm:h-[480px] lg:h-[540px]" />

        <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8 lg:px-12">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="h-32 rounded-2xl bg-slate-100"
              />
            ))}
          </div>

          <div className="mt-8 h-[400px] rounded-3xl bg-slate-100" />
        </div>
      </div>
    </main>
  );
}

// Main Contact Page

export default function ContactPage() {
  return (
    <Suspense fallback={<ContactPageSkeleton />}>
      <ContactPageContent />
    </Suspense>
  );
}