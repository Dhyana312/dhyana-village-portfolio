import { createHash } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  CertificationRecord,
  EducationRecord,
  ExperienceRecord,
  PortfolioContentPayload,
  ProfileSettingsRecord,
  ProjectRecord,
  SkillCategoryRecord,
  SkillObjectKind,
  VolunteeringRecord,
  WorkshopModuleRecord,
} from '../../src/types/portfolio.ts';
import { DEFAULT_PORTFOLIO_CONTENT } from './defaultPortfolioData.ts';

const CACHE_TTL_MS = 15 * 1000;

let cachedPayload: { data: PortfolioContentPayload; expiresAt: number } | null = null;

export function clearPortfolioCache(): void {
  cachedPayload = null;
}

const VALID_PLANT_KINDS = new Set<SkillObjectKind>([
  'sunflower',
  'blossom',
  'lavender',
  'fern',
  'crystal',
  'sprout',
  'gear',
]);

function normalizeStringArray(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => String(item ?? '').trim())
      .filter((item) => item.length > 0);
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed) as unknown;
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item ?? '').trim()).filter(Boolean);
        }
      } catch {
        // Fall through to comma split
      }
    }
    return trimmed
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeWorkshopModules(
  raw: unknown,
  fallbackTools: string[],
  fallbackDescription: string
): WorkshopModuleRecord[] {
  if (Array.isArray(raw) && raw.length > 0) {
    return raw
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const mod = item as Record<string, unknown>;
        const title = String(mod.title ?? '').trim();
        const detail = String(mod.detail ?? '').trim();
        const color = String(mod.color ?? '#55B9D5').trim() || '#55B9D5';
        return title ? { title, detail, color } : null;
      })
      .filter((item): item is WorkshopModuleRecord => item !== null);
  }

  // Helpful automatic workshop stations when adding new experience rows via Supabase Table Editor
  const colors = ['#55B9D5', '#F4C542', '#36A852'];
  if (fallbackTools.length > 0) {
    return fallbackTools.slice(0, 3).map((tool, index) => ({
      title: tool,
      detail: fallbackDescription || `Applied ${tool} in production tasks and reporting.`,
      color: colors[index % colors.length],
    }));
  }
  return [];
}

function normalizeProfileRow(row: Record<string, unknown>): ProfileSettingsRecord {
  const d = DEFAULT_PORTFOLIO_CONTENT.profile;
  return {
    id: String(row.id ?? d.id),
    villageTitle: String(row.village_title ?? d.villageTitle),
    ownerName: String(row.owner_name ?? d.ownerName),
    roleBadge: String(row.role_badge ?? d.roleBadge),
    professionalSummary: String(row.professional_summary ?? d.professionalSummary),
    locationLabel: String(row.location_label ?? d.locationLabel),
    phone: String(row.phone ?? d.phone),
    email: String(row.email ?? d.email),
    linkedinUrl: String(row.linkedin_url ?? d.linkedinUrl),
    githubUrl: String(row.github_url ?? d.githubUrl),
    closingNote: String(row.closing_note ?? d.closingNote),
    analyticsBadge: String(row.analytics_badge ?? d.analyticsBadge),
    focusBadge: String(row.focus_badge ?? d.focusBadge),
    homeBaseBadge: String(row.home_base_badge ?? d.homeBaseBadge),
    isPublished: Boolean(row.is_published ?? true),
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
  };
}

function normalizeSkillCategoryRow(
  row: Record<string, unknown>,
  index: number
): SkillCategoryRecord {
  const rawKind = String(row.plant_kind ?? 'sunflower') as SkillObjectKind;
  const plantKind: SkillObjectKind = VALID_PLANT_KINDS.has(rawKind) ? rawKind : 'sunflower';
  const title = String(row.title ?? 'Skills').trim() || 'Skills';
  return {
    id: String(row.id ?? row.slug ?? `skill-${index + 1}`),
    slug: String(row.slug ?? row.id ?? `skill-${index + 1}`),
    name: title,
    resumeLabel: String(row.resume_label ?? '').trim() || title,
    bedLabel: String(row.bed_label ?? '').trim() || 'Garden Bed',
    accentColor: String(row.accent_color ?? '').trim() || '#F4C542',
    plantKind,
    items: normalizeStringArray(row.items),
    displayOrder: Number(row.display_order ?? index + 1),
    isPublished: Boolean(row.is_published ?? true),
    includeInResume: Boolean(row.include_in_resume ?? true),
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
  };
}

function normalizeExperienceRow(
  row: Record<string, unknown>,
  index: number
): ExperienceRecord {
  const toolsUsed = normalizeStringArray(row.tools_used);
  const description = String(row.description ?? '').trim();
  const highlights = normalizeStringArray(row.highlights);
  return {
    id: String(row.id ?? `exp-${index + 1}`),
    company: String(row.company ?? '').trim(),
    resumeCompany:
      typeof row.resume_company === 'string' && row.resume_company.trim()
        ? row.resume_company.trim()
        : null,
    role: String(row.title ?? '').trim(),
    period: String(row.timeline ?? '').trim(),
    resumePeriod:
      typeof row.resume_timeline === 'string' && row.resume_timeline.trim()
        ? row.resume_timeline.trim()
        : null,
    location: String(row.location ?? '').trim(),
    resumeLocation:
      typeof row.resume_location === 'string' && row.resume_location.trim()
        ? row.resume_location.trim()
        : null,
    description,
    highlights: highlights.length > 0 ? highlights : description ? [description] : [],
    workshopModules: normalizeWorkshopModules(row.workshop_modules, toolsUsed, description),
    toolsUsed,
    displayOrder: Number(row.display_order ?? index + 1),
    isPublished: Boolean(row.is_published ?? true),
    includeInResume: Boolean(row.include_in_resume ?? true),
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
  };
}

function normalizeProjectRow(row: Record<string, unknown>, index: number): ProjectRecord {
  const accents = ['#F4C542', '#55B9D5', '#E96B9A', '#36A852', '#9463C7'];
  const summary = String(row.description ?? '').trim();
  const bullets = normalizeStringArray(row.highlights);
  const codeLetter = String.fromCharCode(65 + (index % 26));
  const rawCode = String(row.code ?? '').trim();
  return {
    id: String(row.id ?? row.slug ?? `project-${index + 1}`),
    slug: String(row.slug ?? row.id ?? `project-${index + 1}`),
    code: rawCode && rawCode !== 'PROJECT' ? rawCode : `PROJECT ${codeLetter}`,
    title: String(row.title ?? '').trim(),
    timeline: String(row.timeline ?? '').trim(),
    category: String(row.category ?? '').trim() || 'Project',
    summary,
    bullets: bullets.length > 0 ? bullets : summary ? [summary] : [],
    technologies: normalizeStringArray(row.technologies),
    githubUrl: String(row.github_url ?? '').trim(),
    liveDemoUrl: String(row.live_demo_url ?? '').trim() || undefined,
    accentColor: String(row.accent_color ?? '').trim() || accents[index % accents.length],
    displayOrder: Number(row.display_order ?? index + 1),
    isPublished: Boolean(row.is_published ?? true),
    includeInResume: Boolean(row.include_in_resume ?? true),
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
  };
}

function normalizeEducationRow(row: Record<string, unknown>, index: number): EducationRecord {
  return {
    id: String(row.id ?? `edu-${index + 1}`),
    institution: String(row.institution ?? '').trim(),
    resumeInstitution:
      typeof row.resume_institution === 'string' && row.resume_institution.trim()
        ? row.resume_institution.trim()
        : null,
    degree: String(row.degree ?? '').trim(),
    location: String(row.location ?? '').trim(),
    expectedGraduation: String(row.expected_graduation ?? '').trim(),
    cgpa: String(row.cgpa ?? '').trim(),
    displayOrder: Number(row.display_order ?? index + 1),
    isPublished: Boolean(row.is_published ?? true),
    includeInResume: Boolean(row.include_in_resume ?? true),
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
  };
}

function normalizeCertificationRow(
  row: Record<string, unknown>,
  index: number
): CertificationRecord {
  return {
    id: String(row.id ?? `cert-${index + 1}`),
    title: String(row.title ?? '').trim(),
    issuer: String(row.issuer ?? '').trim(),
    credentialUrl: String(row.credential_url ?? '').trim() || undefined,
    displayOrder: Number(row.display_order ?? index + 1),
    isPublished: Boolean(row.is_published ?? true),
    includeInResume: Boolean(row.include_in_resume ?? true),
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
  };
}

function normalizeVolunteeringRow(
  row: Record<string, unknown>,
  index: number
): VolunteeringRecord {
  return {
    id: String(row.id ?? `vol-${index + 1}`),
    role: String(row.role ?? 'Volunteer').trim(),
    organization: String(row.organization ?? '').trim(),
    period: String(row.period ?? '').trim(),
    location: String(row.location ?? '').trim(),
    description: String(row.description ?? '').trim(),
    displayOrder: Number(row.display_order ?? index + 1),
    isPublished: Boolean(row.is_published ?? true),
    includeInResume: Boolean(row.include_in_resume ?? true),
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
  };
}

function computeVersionTag(payload: Omit<PortfolioContentPayload, 'versionTag' | 'fetchedAt'>): string {
  const hash = createHash('sha256').update(JSON.stringify(payload)).digest('hex');
  return `dyn-${hash.slice(0, 12)}`;
}

export interface FetchPortfolioOptions {
  forResume?: boolean;
  bypassCache?: boolean;
}

export function filterResumePortfolio(payload: PortfolioContentPayload): PortfolioContentPayload {
  const filteredBase = {
    source: payload.source,
    profile: payload.profile,
    skillCategories: payload.skillCategories.filter((c) => c.isPublished && c.includeInResume),
    experiences: payload.experiences.filter((e) => e.isPublished && e.includeInResume),
    projects: payload.projects.filter((p) => p.isPublished && p.includeInResume),
    education: payload.education.filter((e) => e.isPublished && e.includeInResume),
    certifications: payload.certifications.filter((c) => c.isPublished && c.includeInResume),
    volunteering: payload.volunteering.filter((v) => v.isPublished && v.includeInResume),
  };

  return {
    ...filteredBase,
    versionTag: computeVersionTag(filteredBase),
    fetchedAt: payload.fetchedAt,
  };
}

export async function fetchDynamicPortfolio(
  supabase: SupabaseClient | null,
  options: FetchPortfolioOptions = {}
): Promise<PortfolioContentPayload> {
  const shouldUseCache = !options.bypassCache && !options.forResume;
  if (shouldUseCache && cachedPayload && cachedPayload.expiresAt > Date.now()) {
    return cachedPayload.data;
  }

  if (!supabase) {
    const fallback = {
      ...DEFAULT_PORTFOLIO_CONTENT,
      fetchedAt: new Date().toISOString(),
    };
    return options.forResume ? filterResumePortfolio(fallback) : fallback;
  }

  try {
    const [
      profileRes,
      skillsRes,
      expRes,
      projectsRes,
      eduRes,
      certsRes,
      volRes,
    ] = await Promise.all([
      supabase
        .from('profile_settings')
        .select('*')
        .eq('is_published', true)
        .order('updated_at', { ascending: false })
        .limit(1),
      supabase
        .from('skill_categories')
        .select('*')
        .eq('is_published', true)
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase
        .from('experiences')
        .select('*')
        .eq('is_published', true)
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase
        .from('projects')
        .select('*')
        .eq('is_published', true)
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase
        .from('education_entries')
        .select('*')
        .eq('is_published', true)
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase
        .from('certifications')
        .select('*')
        .eq('is_published', true)
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase
        .from('volunteering_entries')
        .select('*')
        .eq('is_published', true)
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true }),
    ]);

    const firstError = [
      profileRes.error,
      skillsRes.error,
      expRes.error,
      projectsRes.error,
      eduRes.error,
      certsRes.error,
      volRes.error,
    ].find(Boolean);

    if (firstError) {
      console.warn(
        'Dynamic Supabase portfolio tables unavailable, using static defaults:',
        firstError.message || firstError.code
      );
      const fallback = {
        ...DEFAULT_PORTFOLIO_CONTENT,
        fetchedAt: new Date().toISOString(),
      };
      return options.forResume ? filterResumePortfolio(fallback) : fallback;
    }

    const profileRows = (profileRes.data ?? []) as Record<string, unknown>[];
    const profile =
      profileRows.length > 0
        ? normalizeProfileRow(profileRows[0])
        : DEFAULT_PORTFOLIO_CONTENT.profile;

    const basePayload = {
      source: 'supabase' as const,
      profile,
      skillCategories: ((skillsRes.data ?? []) as Record<string, unknown>[]).map(
        normalizeSkillCategoryRow
      ),
      experiences: ((expRes.data ?? []) as Record<string, unknown>[]).map(normalizeExperienceRow),
      projects: ((projectsRes.data ?? []) as Record<string, unknown>[]).map(normalizeProjectRow),
      education: ((eduRes.data ?? []) as Record<string, unknown>[]).map(normalizeEducationRow),
      certifications: ((certsRes.data ?? []) as Record<string, unknown>[]).map(
        normalizeCertificationRow
      ),
      volunteering: ((volRes.data ?? []) as Record<string, unknown>[]).map(
        normalizeVolunteeringRow
      ),
    };

    const fullPayload: PortfolioContentPayload = {
      ...basePayload,
      versionTag: computeVersionTag(basePayload),
      fetchedAt: new Date().toISOString(),
    };

    if (!options.forResume) {
      cachedPayload = {
        data: fullPayload,
        expiresAt: Date.now() + CACHE_TTL_MS,
      };
    }

    return options.forResume ? filterResumePortfolio(fullPayload) : fullPayload;
  } catch (err) {
    console.warn('Error fetching dynamic portfolio from Supabase:', err);
    const fallback = {
      ...DEFAULT_PORTFOLIO_CONTENT,
      fetchedAt: new Date().toISOString(),
    };
    return options.forResume ? filterResumePortfolio(fallback) : fallback;
  }
}
