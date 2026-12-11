export type ContentFieldType =
  | "text"
  | "textarea"
  | "image"
  | "number"
  | "boolean"
  | "url"
  | "json";

export interface ContentField {
  name: string;
  label: string;
  type: ContentFieldType;
  required?: boolean;
  recommended?: string;
  placeholder?: string;
}

export interface ContentSection {
  key: string;
  label: string;
  description: string;
  table: string;
  titleField: string;
  imageField?: string;
  fields: ContentField[];
}

const orderField: ContentField = {
  name: "sortOrder",
  label: "Display Order",
  type: "number",
};

const visibilityField: ContentField = {
  name: "isVisible",
  label: "Display on Website",
  type: "boolean",
};

export const contentSections: ContentSection[] = [
  {
    key: "hero",
    label: "Hero Slider",
    description: "Manage homepage hero slider images.",
    table: "HeroSlide",
    titleField: "imageAlt",
    imageField: "image",
    fields: [
      {
        name: "image",
        label: "Hero Image",
        type: "image",
        required: true,
        recommended: "1920 × 1200 px — WebP",
      },
      {
        name: "imageAlt",
        label: "Image Alt Text",
        type: "text",
        required: true,
      },
      {
        name: "title",
        label: "Title",
        type: "text",
      },
      {
        name: "subtitle",
        label: "Subtitle",
        type: "text",
      },
      {
        name: "description",
        label: "Description",
        type: "textarea",
      },
      {
        name: "buttonLabel",
        label: "Button Label",
        type: "text",
      },
      {
        name: "buttonHref",
        label: "Button Link",
        type: "url",
      },
      orderField,
      visibilityField,
    ],
  },

  {
    key: "pages",
    label: "Page Content",
    description: "Manage website section headings and descriptions.",
    table: "PageContent",
    titleField: "title",
    fields: [
      {
        name: "page",
        label: "Page",
        type: "text",
        required: true,
        placeholder: "home, about, contact",
      },
      {
        name: "section",
        label: "Section Identifier",
        type: "text",
        required: true,
      },
      {
        name: "title",
        label: "Section Heading",
        type: "text",
      },
      {
        name: "description",
        label: "Section Description",
        type: "textarea",
      },
      {
        name: "content",
        label: "Advanced Section Data",
        type: "json",
      },
      orderField,
      visibilityField,
    ],
  },

  {
    key: "statistics",
    label: "Company Statistics",
    description: "Manage company achievements and statistics.",
    table: "CompanyStat",
    titleField: "label",
    fields: [
      {
        name: "label",
        label: "Statistic Label",
        type: "text",
        required: true,
      },
      {
        name: "value",
        label: "Statistic Value",
        type: "text",
        required: true,
        placeholder: "30+",
      },
      {
        name: "suffix",
        label: "Statistic Suffix",
        type: "text",
        placeholder: "+",
      },
      {
        name: "icon",
        label: "Icon Name",
        type: "text",
      },
      orderField,
      visibilityField,
    ],
  },

  {
    key: "principles",
    label: "Company Principles",
    description: "Manage mission, vision and company values.",
    table: "CompanyPrinciple",
    titleField: "title",
    fields: [
      {
        name: "title",
        label: "Title",
        type: "text",
        required: true,
      },
      {
        name: "description",
        label: "Description",
        type: "textarea",
        required: true,
      },
      {
        name: "icon",
        label: "Icon Name",
        type: "text",
      },
      orderField,
      visibilityField,
    ],
  },

  {
    key: "team",
    label: "Leadership Team",
    description: "Manage leadership and team member profiles.",
    table: "TeamMember",
    titleField: "name",
    imageField: "image",
    fields: [
      {
        name: "image",
        label: "Team Member Photo",
        type: "image",
        required: true,
        recommended: "800 × 600 px — WebP",
      },
      {
        name: "name",
        label: "Full Name",
        type: "text",
        required: true,
      },
      {
        name: "designation",
        label: "Designation",
        type: "text",
      },
      {
        name: "description",
        label: "Biography",
        type: "textarea",
      },
      {
        name: "linkedin",
        label: "LinkedIn Profile",
        type: "url",
      },
      orderField,
      visibilityField,
    ],
  },

  {
    key: "certifications",
    label: "Certifications",
    description: "Manage company certification logos.",
    table: "Certification",
    titleField: "name",
    imageField: "image",
    fields: [
      {
        name: "image",
        label: "Certification Logo",
        type: "image",
        required: true,
        recommended: "600 × 400 px — white background",
      },
      {
        name: "name",
        label: "Certification Name",
        type: "text",
        required: true,
      },
      {
        name: "description",
        label: "Description",
        type: "textarea",
      },
      orderField,
      visibilityField,
    ],
  },

  {
    key: "partners",
    label: "Partner Brands",
    description: "Manage company technology partners.",
    table: "PartnerBrand",
    titleField: "name",
    imageField: "image",
    fields: [
      {
        name: "image",
        label: "Brand Logo",
        type: "image",
        required: true,
        recommended: "600 × 400 px — WebP",
      },
      {
        name: "name",
        label: "Brand Name",
        type: "text",
        required: true,
      },
      {
        name: "website",
        label: "Brand Website",
        type: "url",
      },
      orderField,
      visibilityField,
    ],
  },

  {
    key: "portfolio",
    label: "Portfolio Projects",
    description: "Manage completed company projects.",
    table: "PortfolioProject",
    titleField: "name",
    imageField: "image",
    fields: [
      {
        name: "image",
        label: "Project Image",
        type: "image",
        required: true,
        recommended: "1200 × 800 px — WebP",
      },
      {
        name: "name",
        label: "Project Name",
        type: "text",
        required: true,
      },
      {
        name: "client",
        label: "Client Name",
        type: "text",
      },
      {
        name: "category",
        label: "Project Category",
        type: "text",
      },
      {
        name: "location",
        label: "Project Location",
        type: "text",
      },
      {
        name: "description",
        label: "Project Description",
        type: "textarea",
      },
      {
        name: "featured",
        label: "Featured Project",
        type: "boolean",
      },
      orderField,
      visibilityField,
    ],
  },

  {
    key: "offices",
    label: "Contact Offices",
    description: "Manage company office locations.",
    table: "ContactOffice",
    titleField: "name",
    fields: [
      {
        name: "name",
        label: "Office Name",
        type: "text",
      },
      {
        name: "city",
        label: "City",
        type: "text",
      },
      {
        name: "address",
        label: "Office Address",
        type: "textarea",
      },
      {
        name: "phone",
        label: "Phone Number",
        type: "text",
      },
      {
        name: "email",
        label: "Email Address",
        type: "text",
      },
      {
        name: "mapUrl",
        label: "Google Maps Link",
        type: "url",
      },
      orderField,
      visibilityField,
    ],
  },

  {
    key: "channels",
    label: "Contact Channels",
    description: "Manage phone, email and contact links.",
    table: "ContactChannel",
    titleField: "label",
    fields: [
      {
        name: "label",
        label: "Contact Label",
        type: "text",
      },
      {
        name: "type",
        label: "Contact Type",
        type: "text",
      },
      {
        name: "value",
        label: "Contact Value",
        type: "text",
      },
      {
        name: "href",
        label: "Contact Link",
        type: "url",
      },
      {
        name: "icon",
        label: "Icon Name",
        type: "text",
      },
      orderField,
      visibilityField,
    ],
  },
];

export function getContentSection(key: string) {
  return contentSections.find((section) => section.key === key);
}
