"use client";

import {
  createContext,
  useContext,
  useCallback,
  type ReactNode,
} from "react";

import type {
  SettingsData,
} from "@/lib/validations/settings";

import type {
  ContactConfig,
} from "@/config/contact";

import {
  generateWhatsAppLink,
  type WhatsAppInquiry,
} from "@/lib/whatsapp";

interface WebsiteSettingsContextValue {
  settings: SettingsData;
  contact: ContactConfig;
}

const WebsiteSettingsContext =
  createContext<WebsiteSettingsContextValue | null>(
    null
  );

export default function WebsiteSettingsProvider({
  children,
  settings,
}: {
  children: ReactNode;
  settings: SettingsData;
}) {
  const company = settings["company.info"];
  const contact = settings["company.contact"];

  const config: ContactConfig = {
    companyName: company.name,
    phone: contact.hotline,
    phoneLink: contact.hotlineHref.replace(/^tel:/, ""),
    whatsapp: contact.whatsapp,
    whatsappBaseUrl: "https://wa.me/",
  };

  return (
    <WebsiteSettingsContext.Provider
      value={{
        settings,
        contact: config,
      }}
    >
      {children}
    </WebsiteSettingsContext.Provider>
  );
}

export function useWebsiteSettings() {
  const context = useContext(
    WebsiteSettingsContext
  );

  if (!context) {
    throw new Error(
      "WebsiteSettingsProvider is missing."
    );
  }

  return context.settings;
}

export function useContactConfig() {
  const context = useContext(
    WebsiteSettingsContext
  );

  if (!context) {
    throw new Error(
      "WebsiteSettingsProvider is missing."
    );
  }

  return context.contact;
}

export function useWhatsAppLink() {
  const config = useContactConfig();

  return useCallback(
    (inquiry: WhatsAppInquiry) =>
      generateWhatsAppLink(inquiry, config),
    [config]
  );
}