import { personalInfo } from '../data/personalInfo';
import { skillCategories } from '../data/skills';
import { experienceEntries } from '../data/internships';
import { projects } from '../data/projects';
import type { PortfolioContentPayload } from '../types/portfolio';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function getApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return API_BASE ? `${API_BASE}${normalizedPath}` : normalizedPath;
}

export function getStaticFallbackPortfolio(): PortfolioContentPayload {
  return {
    source: 'fallback',
    versionTag: '2026-v1',
    fetchedAt: new Date().toISOString(),
    profile: {
      id: 'default-profile',
      villageTitle: personalInfo.villageTitle,
      ownerName: personalInfo.ownerName,
      roleBadge: personalInfo.roleBadge,
      professionalSummary: personalInfo.professionalSummary,
      locationLabel: 'Vadodara, Gujarat, India',
      phone: '+91 7016400259',
      email: personalInfo.contact.email,
      linkedinUrl: personalInfo.contact.linkedinUrl,
      githubUrl: personalInfo.contact.githubUrl,
      closingNote: personalInfo.contact.closingNote,
      analyticsBadge: 'Power BI, SQL, Python & Data Transformation',
      focusBadge: 'TechOps, Automation & Data-Driven Decisions',
      homeBaseBadge: `${personalInfo.education.institution.split(',')[0]} · B.Tech CSE (${personalInfo.education.expectedGraduation})`,
      isPublished: true,
    },
    skillCategories: skillCategories.map((cat, idx) => ({
      id: cat.id,
      slug: cat.id,
      name: cat.name,
      resumeLabel: cat.name,
      bedLabel: cat.bedLabel,
      accentColor: cat.accentColor,
      plantKind: cat.plantKind,
      items: [...cat.items],
      displayOrder: idx + 1,
      isPublished: true,
      includeInResume: true,
    })),
    experiences: experienceEntries.map((exp, idx) => ({
      id: exp.id,
      company: exp.company,
      resumeCompany: exp.company.replace(/\s*\(Onsite\)\s*/i, '').trim(),
      role: exp.role,
      period: exp.period,
      resumePeriod: exp.period,
      location: exp.location,
      resumeLocation: exp.location,
      description: exp.highlights[0] ?? '',
      highlights: [...exp.highlights],
      workshopModules: exp.workshopModules.map((m) => ({ ...m })),
      toolsUsed: [...exp.toolsUsed],
      displayOrder: idx + 1,
      isPublished: true,
      includeInResume: true,
    })),
    projects: projects.map((proj, idx) => ({
      id: proj.id,
      slug: proj.id,
      code: proj.code,
      title: proj.title,
      timeline: proj.timeline,
      category: proj.category,
      summary: proj.summary,
      bullets: [...proj.bullets],
      technologies: [...proj.technologies],
      githubUrl: proj.githubUrl,
      liveDemoUrl: proj.liveDemoUrl,
      accentColor: proj.accentColor,
      displayOrder: idx + 1,
      isPublished: true,
      includeInResume: true,
    })),
    education: [
      {
        id: 'gsfc-university',
        institution: personalInfo.education.institution,
        resumeInstitution: personalInfo.education.institution.split(',')[0].trim(),
        degree: personalInfo.education.degree,
        location: 'Vadodara, Gujarat',
        expectedGraduation: personalInfo.education.expectedGraduation,
        cgpa: personalInfo.education.cgpa,
        displayOrder: 1,
        isPublished: true,
        includeInResume: true,
      },
    ],
    certifications: personalInfo.education.certifications.map((title, idx) => ({
      id: `cert-${idx + 1}`,
      title,
      issuer: '',
      displayOrder: idx + 1,
      isPublished: true,
      includeInResume: true,
    })),
    volunteering: [
      {
        id: 'vol-vgrc-2026',
        role: 'Volunteer',
        organization: 'Vibrant Gujarat Research Conference (VGRC)',
        period: '2026',
        location: 'Gujarat, India',
        description: personalInfo.education.volunteering[0] ?? '',
        displayOrder: 1,
        isPublished: true,
        includeInResume: true,
      },
    ],
  };
}

export async function fetchPortfolioContent(fresh = false): Promise<PortfolioContentPayload> {
  const endpoint = getApiUrl(fresh ? '/api/portfolio?fresh=1' : '/api/portfolio');
  const response = await fetch(endpoint, {
    method: 'GET',
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Portfolio API returned status ${response.status}`);
  }

  const data = (await response.json()) as PortfolioContentPayload;
  if (!data || !data.profile || !Array.isArray(data.projects)) {
    throw new Error('Malformed portfolio response payload');
  }
  return data;
}
