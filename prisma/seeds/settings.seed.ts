
import type { Prisma } from "../../src/generated/prisma/client";

export async function seedSettings(
  db: Prisma.TransactionClient
) {
  console.log("Seeding global website settings...");

  const settings: Array<{
    key: string;
    group: string;
    description: string;
    value: Prisma.InputJsonValue;
  }> = [
    // ========================================
    // COMPANY INFORMATION
    // ========================================

    {
      key: "company.info",
      group: "general",
      description: "Global company information",
      value: {
        name: "CTI System & Solutions",
        shortName: "CTI",
        website: "https://ctit.com.pk",
        logo: "/images/logo/cti-logo.jpg",
        logoAlt: "CTI System & Solutions",
        description:
          "Integrated fire safety, security, building automation and technology solutions for commercial, industrial and residential environments.",
        tagline: "Serving Across Pakistan",
      },
    },

    // ========================================
    // CONTACT INFORMATION
    // ========================================

    {
      key: "company.contact",
      group: "contact",
      description: "Global contact information",
      value: {
        hotline: "+92 300 8443454",
        hotlineHref: "tel:+923008443454",
        whatsapp: "923008443454",
        whatsappBaseUrl: "https://wa.me/",
        emails: [
          "info@ctit.com.pk",
          "support@ctit.com.pk",
          "aali.ashrraf@ctit.com.pk",
        ],
        phones: [
          {
            label: "+92 51 2756435",
            href: "tel:+92512756435",
          },
          {
            label: "+92 51 2756436",
            href: "tel:+92512756436",
          },
        ],
        fax: "+92 51 2756436",
        workingDays: "Monday – Saturday",
        workingHours: "9:00 AM – 6:00 PM",
        closedDays: "Sunday: Closed",
      },
    },

    // ========================================
    // HEADER NAVIGATION
    // ========================================

    {
      key: "header.navigation",
      group: "header",
      description: "Main website navigation",
      value: [
        {
          id: "home",
          name: "Home",
          href: "/",
          sortOrder: 1,
          isVisible: true,
        },
        {
          id: "store",
          name: "Store",
          href: "/store",
          sortOrder: 2,
          isVisible: true,
        },
        {
          id: "about",
          name: "About Us",
          href: "/about",
          sortOrder: 3,
          isVisible: true,
        },
        {
          id: "services",
          name: "Services",
          href: "/services",
          sortOrder: 4,
          isVisible: true,
        },
        {
          id: "blog",
          name: "Blog",
          href: "/blog",
          sortOrder: 5,
          isVisible: true,
        },
      ],
    },
    {
      key: "header.settings",
      group: "header",
      description: "Header display settings",
      value: {
        showHotline: true,
        showContactButton: true,
        contactButtonLabel: "Contact Our Team",
        mobileContactButtonLabel: "Contact",
        contactButtonHref: "/contact",
        mobileMenuLabel: "Explore CTI",
      },
    },

    // ========================================
    // FOOTER QUICK LINKS
    // ========================================

    {
      key: "footer.quick-links",
      group: "footer",
      description: "Footer navigation links",
      value: [
        { name: "Home", href: "/", sortOrder: 1, isVisible: true },
        { name: "About Us", href: "/about", sortOrder: 2, isVisible: true },
        { name: "Services", href: "/services", sortOrder: 3, isVisible: true },
        { name: "Store", href: "/store", sortOrder: 4, isVisible: true },
        { name: "Blog", href: "/blog", sortOrder: 5, isVisible: true },
        { name: "Contact Us", href: "/contact", sortOrder: 6, isVisible: true },
      ],
    },

    // ========================================
    // FOOTER SETTINGS
    // ========================================

    {
      key: "footer.settings",
      group: "footer",
      description: "Footer content and display settings",
      value: {
        eyebrow: "Work With CTI",
        title: "Let's build a",
        highlightedTitle: "safer future.",
        description:
          "Safety. Security. Integrated Technology.",
        buttonLabel: "Contact Our Team",
        buttonHref: "/contact",
        showServices: true,
        showQuickLinks: true,
        showOffices: true,
        showContactInformation: true,
        servicesHeading: "Our Services",
        quickLinksHeading: "Quick Links",
        contactHeading: "Get in Touch",
        officesHeading: "Our Office Network",
        copyright:
          "CTI System & Solutions. All rights reserved.",
      },
    },

    // ========================================
    // LEGAL LINKS
    // ========================================

    {
      key: "footer.legal-links",
      group: "footer",
      description: "Footer legal page links",
      value: [
        {
          name: "Privacy Policy",
          href: "/privacy-policy",
          sortOrder: 1,
          isVisible: true,
        },
        {
          name: "Terms & Conditions",
          href: "/terms-and-conditions",
          sortOrder: 2,
          isVisible: true,
        },
        {
          name: "Cookie Policy",
          href: "/cookie-policy",
          sortOrder: 3,
          isVisible: true,
        },
      ],
    },
  ];

  for (const setting of settings) {
    await db.siteSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }

  console.log("Global website settings seeded successfully.");
}
