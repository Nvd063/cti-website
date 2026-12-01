
import fs from "node:fs";
import path from "node:path";

import type { Prisma } from "../../src/generated/prisma/client";

// ========================================
// IMAGE RESOLVER
// ========================================

function resolveImage(folder: string, filename: string): string {
  const directory = path.join(
    process.cwd(),
    "public",
    "images",
    folder
  );

  if (!fs.existsSync(directory)) {
    throw new Error(`Image directory missing: ${directory}`);
  }

  const files = fs.readdirSync(directory);

  const match = files.find(
    (file) =>
      path.parse(file).name.toLowerCase() ===
        filename.toLowerCase() &&
      /\.(webp|png|jpe?g|jfif|svg|avif)$/i.test(file)
  );

  if (!match) {
    throw new Error(`Image missing: ${folder}/${filename}`);
  }

  return `/images/${folder}/${match}`;
}

// ========================================
// HOMEPAGE SEED
// ========================================

export async function seedHome(
  db: Prisma.TransactionClient
) {
  console.log("Seeding homepage content...");

  // ========================================
  // HERO SLIDES
  // ========================================

  const slides = [
    {
      id: "hero-01",
      image: "/images/hero/1.png",
      title: "Professional Security Solutions",
      imageAlt:
        "CTI professional security and surveillance solutions",
    },
    {
      id: "hero-02",
      image: "/images/hero/2.png",
      title: "Integrated Facility Security",
      imageAlt:
        "Integrated facility security and access control systems",
    },
    {
      id: "hero-03",
      image: "/images/hero/3.png",
      title: "Fire & Safety Solutions",
      imageAlt:
        "CTI fire protection and safety equipment",
    },
    {
      id: "hero-04",
      image: "/images/hero/4.png",
      title: "Intelligent Management Systems",
      imageAlt:
        "Hotel, guest room and nurse call management systems",
    },
  ];

  for (const [index, slide] of slides.entries()) {
    await db.heroSlide.upsert({
      where: { id: slide.id },
      update: {},
      create: {
        ...slide,
        sortOrder: index + 1,
        isVisible: true,
      },
    });
  }

  // ========================================
  // CERTIFICATIONS
  // ========================================

  const certifications = [
    { name: "LPCB", file: "LPCB1.jpg" },
    { name: "CE", file: "CE.jfif" },
    { name: "UL", file: "UL.jpg" },
    { name: "ISO 9001", file: "iso.png" },
    { name: "NFPA", file: "NFPA.webp" },
    { name: "UKAS", file: "ukas.jpg" },
    { name: "FM Approved", file: "fm.png" },
  ];

  for (const [index, item] of certifications.entries()) {
    const id = `cert-${index + 1}`;

    await db.certification.upsert({
      where: { id },
      update: {},
      create: {
        id,
        name: item.name,
        image: `/images/certifications/${item.file}`,
        sortOrder: index + 1,
        isVisible: true,
      },
    });
  }

  // ========================================
  // PARTNER BRANDS
  // ========================================

  const brands = [
    { name: "Bosch", file: "bosch" },
    { name: "Dahua", file: "dahua" },
    { name: "Hikvision", file: "hikvision" },
    { name: "Orbita", file: "orbita" },
    { name: "Soyal", file: "soyal" },
    { name: "Teknim", file: "teknim" },
    { name: "Teledata One", file: "teledata-one" },
    { name: "Tiandy", file: "tiandy" },
    { name: "Yarward", file: "yarward" },
    { name: "ZKTeco", file: "zkteco" },
  ];

  for (const [index, brand] of brands.entries()) {
    const id = `brand-${brand.file}`;

    const existing = await db.partnerBrand.findUnique({
      where: { id },
    });

    if (existing) continue;

    await db.partnerBrand.create({
      data: {
        id,
        name: brand.name,
        image: resolveImage("partners", brand.file),
        sortOrder: index + 1,
        isVisible: true,
      },
    });
  }

  // ========================================
  // PORTFOLIO
  // ========================================

  const projects = [
    { name: "Park One Project", slug: "park-one-project" },
    { name: "Park Avenue Islamabad", slug: "park-avenue-islamabad" },
    { name: "Park Lane Faizabad", slug: "park-lane-faizabad" },
    { name: "Crown Plaza", slug: "crown-plaza" },
    { name: "Earth Link Developments", slug: "earth-link-developments" },
    { name: "Premier Choice", slug: "premier-choice" },
    { name: "AAA Associates", slug: "aaa-associates" },
    { name: "Pepsi", slug: "pepsi" },
    { name: "Bank of Punjab", slug: "bank-of-punjab" },
    { name: "Allied School", slug: "allied-school" },
    { name: "Tycoon Estate & Builders", slug: "tycoon-estate-builders" },
    { name: "Askari Bank", slug: "askari-bank" },
  ];

  for (const [index, project] of projects.entries()) {
    const existing = await db.portfolioProject.findUnique({
      where: { slug: project.slug },
    });

    if (existing) continue;

    await db.portfolioProject.create({
      data: {
        id: `project-${project.slug}`,
        name: project.name,
        slug: project.slug,
        image: resolveImage("portfolio", project.slug),
        sortOrder: index + 1,
        featured: false,
        isVisible: true,
      },
    });
  }

  // ========================================
  // HOMEPAGE SECTION CONTENT
  // ========================================

  const sections = [
    {
      section: "hero",
      title: "CTI Solutions",
      sortOrder: 1,
      content: {
        autoplay: true,
        slideDuration: 6000,
        transitionDuration: 700,
        showControls: true,
        showProgress: true,
      },
    },
    {
      section: "core-services",
      title: "Intelligent Solutions.",
      description:
        "Integrated technology solutions for modern infrastructure.",
      sortOrder: 2,
      content: {
        eyebrow: "Our Expertise",
        highlightedTitle: "Safer Environments.",
      },
    },
    {
      section: "industries",
      title: "Industries We Serve",
      sortOrder: 3,
      content: {
        items: [
          {
            id: "hotel",
            name: "Hotel",
            icon: "hotel",
            sortOrder: 1,
            isVisible: true,
          },
          {
            id: "commercial",
            name: "Commercial",
            icon: "building-2",
            sortOrder: 2,
            isVisible: true,
          },
          {
            id: "hospital",
            name: "Hospital",
            icon: "hospital",
            sortOrder: 3,
            isVisible: true,
          },
          {
            id: "bank",
            name: "Bank",
            icon: "landmark",
            sortOrder: 4,
            isVisible: true,
          },
          {
            id: "corporate",
            name: "Corporate",
            icon: "building",
            sortOrder: 5,
            isVisible: true,
          },
          {
            id: "residential",
            name: "Residential",
            icon: "house",
            sortOrder: 6,
            isVisible: true,
          },
        ],
      },
    },
    {
      section: "certifications",
      title: "Certifications & Standards",
      sortOrder: 4,
      content: {},
    },
    {
      section: "nationwide-coverage",
      title: "Connecting Pakistan.",
      description:
        "Delivering integrated safety, security and automation solutions across Pakistan, serving businesses, institutions and residential developments.",
      sortOrder: 5,
      content: {
        eyebrow: "Our National Presence",
        highlightedTitle: "Delivering Solutions.",
        image: "/images/coverage/pakistan-map.webp",
        imageAlt:
          "CTI System and Solutions nationwide service coverage across Pakistan",
        cities: [
          "Rawalpindi",
          "Islamabad",
          "Lahore",
          "Karachi",
          "Peshawar",
          "Multan",
          "Faisalabad",
        ],
        primaryButton: {
          label: "Company Profile",
          href: "/documents/company-profile.pdf",
        },
        secondaryButton: {
          label: "Contact Our Team",
          href: "/contact",
        },
      },
    },
    {
      section: "customer-reviews",
      title: "Trusted by Our",
      description:
        "Discover what our customers say about our security, safety and integrated technology solutions.",
      sortOrder: 6,
      content: {
        eyebrow: "Customer Satisfaction",
        highlightedTitle: "Customers.",
        provider: "trustindex",
        widgetId: "da75bd7860885007669618331f3",
        buttonLabel: "Find Us on Google",
        buttonHref:
          "https://www.google.com/maps/search/?api=1&query=CTI+System+and+Solutions+Fire+Safety+Company+Pakistan",
      },
    },
    {
      section: "portfolio",
      title: "Built on Trust.",
      description:
        "Explore our portfolio of projects and clients across commercial, hospitality, banking, education and corporate sectors.",
      sortOrder: 7,
      content: {
        eyebrow: "Our Portfolio",
        highlightedTitle: "Backed by Experience.",
        counterLabel: "Projects & Clients",
        bottomLabel: "CTI System & Solutions",
      },
    },
    {
      section: "partner-brands",
      title: "Global Brands.",
      description:
        "Technology partners behind our integrated safety and security solutions.",
      sortOrder: 8,
      content: {
        eyebrow: "Technology Partners",
        highlightedTitle: "Trusted Technology.",
        counterLabel: "Partner Brands",
        bottomLabel: "Our Technology Network",
        animationDuration: 35,
      },
    },
  ] satisfies Array<{
    section: string;
    title: string;
    description?: string;
    sortOrder: number;
    content: Prisma.InputJsonObject;
  }>;

  for (const section of sections) {
    await db.pageContent.upsert({
      where: {
        page_section: {
          page: "home",
          section: section.section,
        },
      },
      update: {},
      create: {
        page: "home",
        ...section,
        isVisible: true,
      },
    });
  }

  console.log("Homepage content seeded successfully.");
}
