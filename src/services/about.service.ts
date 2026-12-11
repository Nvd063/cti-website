import "server-only";

import { aboutData } from "@/data/about";

import {
  getCompanyStats,
  getCompanyPrinciples,
  getTeamMembers,
} from "@/services/content.service";

import type {
  AboutPageData,
  CompanyStat,
  CompanyPrinciple,
  TeamMember,
} from "@/types/about";

function getStatIcon(value: unknown): CompanyStat["icon"] {
  switch (value) {
    case "projects":
    case "industries":
    case "clients":
    case "cities":
      return value;
    default:
      return "projects";
  }
}

function getPrincipleIcon(
  value: unknown
): CompanyPrinciple["icon"] {
  switch (value) {
    case "target":
    case "lightbulb":
    case "gem":
      return value;
    default:
      return "target";
  }
}

export async function getAboutPageData(): Promise<AboutPageData> {
  const [stats, principles, team] = await Promise.all([
    getCompanyStats(),
    getCompanyPrinciples(),
    getTeamMembers(),
  ]);

  const companyStats: CompanyStat[] = stats.map((item) => ({
    id: String(item.id),
    value: Number(item.value ?? 0),
    suffix: String(item.suffix ?? ""),
    label: String(item.label ?? ""),
    icon: getStatIcon(item.icon),
    sortOrder: Number(item.sortOrder ?? 0),
    isVisible: true,
  }));

  const companyPrinciples: CompanyPrinciple[] =
    principles.map((item) => ({
      id: String(item.id),
      title: String(item.title ?? ""),
      description: String(item.description ?? ""),
      icon: getPrincipleIcon(item.icon),
      sortOrder: Number(item.sortOrder ?? 0),
      isVisible: true,
    }));

  const teamMembers: TeamMember[] = team.map((item) => ({
    id: String(item.id),
    name: String(item.name ?? ""),
    designation: String(item.designation ?? ""),
    image: String(item.image ?? ""),
    sortOrder: Number(item.sortOrder ?? 0),
    isVisible: true,
  }));

  return {
    ...aboutData,

    stats: companyStats,
    principles: companyPrinciples,
    team: teamMembers,

    sections: {
      ...aboutData.sections,
      stats: companyStats.length > 0,
      principles: companyPrinciples.length > 0,
      team: teamMembers.length > 0,
    },
  };
}

export async function getAboutPageSEO() {
  return aboutData.seo;
}