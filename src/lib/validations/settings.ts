import { z } from "zod";

const text = z.string().trim().max(2000);

const href = z.string().trim().max(500).refine(
  (value) =>
    /^\/(?!\/)[^\\\s]*$/.test(value) ||
    /^https:\/\/[^\s\\]+$/.test(value),
  "Enter a valid website link."
);

const image = z.string().refine(
  (value) =>
    /^\/images\/[^\\]+$/.test(value) ||
    /^\/api\/media\/[a-zA-Z0-9-]+$/.test(value),
  "Invalid image path."
);

const navigation = z.array(
  z.object({
    id: z.string().optional(),
    name: z.string().trim().min(1).max(80),
    href,
    sortOrder: z.number().int().min(1),
    isVisible: z.boolean(),
  }).passthrough()
).max(30);

export const settingsSchemas = {
  "company.info": z.object({
    name: text.min(2),
    shortName: text.min(1),
    website: href,
    logo: image,
    logoAlt: text,
    description: text,
    tagline: text,
  }).passthrough(),

  "company.contact": z.object({
    hotline: z.string().regex(/^\+?[\d\s()-]{7,25}$/),
    hotlineHref: z.string().regex(/^tel:\+?\d{7,15}$/),
    whatsapp: z.string().regex(/^[1-9]\d{7,14}$/),
    whatsappBaseUrl: z.literal("https://wa.me/"),
    emails: z.array(z.string().email()).max(15),
    phones: z.array(
      z.object({
        label: text,
        href: z.string().regex(/^tel:\+?\d{7,15}$/),
      }).passthrough()
    ).max(15),
    fax: text,
    workingDays: text,
    workingHours: text,
    closedDays: text,
  }).passthrough(),

  "header.navigation": navigation.max(6),

  "header.settings": z.object({
    showHotline: z.boolean(),
    showContactButton: z.boolean(),
    contactButtonLabel: text.max(30),
    mobileContactButtonLabel: text.max(15),
    contactButtonHref: href,
    mobileMenuLabel: text,
  }).passthrough(),

  "footer.quick-links": navigation,

  "footer.legal-links": navigation,

  "footer.settings": z.object({
    eyebrow: text,
    title: text,
    highlightedTitle: text,
    description: text,
    buttonLabel: text,
    buttonHref: href,
    showServices: z.boolean(),
    showQuickLinks: z.boolean(),
    showOffices: z.boolean(),
    showContactInformation: z.boolean(),
    servicesHeading: text,
    quickLinksHeading: text,
    contactHeading: text,
    officesHeading: text,
    copyright: text,
  }).passthrough(),

  "seo.settings": z.object({
    title: text.max(160),
    description: text.max(500),
    ogImage: image.or(z.literal("")),
  }).passthrough(),
};

export type SettingKey = keyof typeof settingsSchemas;

export type SettingsData = {
  [K in SettingKey]: z.infer<(typeof settingsSchemas)[K]>;
};

export const settingKeys = Object.keys(
  settingsSchemas
) as SettingKey[];

export function isSettingKey(
  value: unknown
): value is SettingKey {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(
      settingsSchemas,
      value
    )
  );
}