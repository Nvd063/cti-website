import {
  Suspense,
  type ReactNode,
} from "react";

import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";

import WebsiteSettingsProvider from "@/components/providers/WebsiteSettingsProvider";

import { getWebsiteSettings } from "@/services/settings.service";

async function WebsiteContent({
  children,
}: {
  children: ReactNode;
}) {
  const settings = await getWebsiteSettings();

  return (
    <WebsiteSettingsProvider settings={settings}>
      <Header />

      {children}

      <Footer />
    </WebsiteSettingsProvider>
  );
}

export default function WebsiteLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <WebsiteContent>
        {children}
      </WebsiteContent>
    </Suspense>
  );
}