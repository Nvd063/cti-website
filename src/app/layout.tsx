import type { Metadata } from "next";

import { getWebsiteSettings } from "@/services/settings.service";

import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://ctit.com.pk";

const isStaging =
  process.env.APP_ENV === "staging";

export async function generateMetadata():
  Promise<Metadata> {
  const settings = await getWebsiteSettings();

  const company = settings["company.info"];
  const seo = settings["seo.settings"];

  return {
    metadataBase: new URL(siteUrl),

    title: seo.title,

    description: seo.description,

    applicationName: company.name,

    robots: {
      index: !isStaging,
      follow: !isStaging,
    },

    openGraph: {
      type: "website",
      locale: "en_PK",
      siteName: company.name,
      title: seo.title,
      description: seo.description,

      ...(seo.ogImage
        ? { images: [seo.ogImage] }
        : {}),
    },

    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,

      ...(seo.ogImage
        ? { images: [seo.ogImage] }
        : {}),
    },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}