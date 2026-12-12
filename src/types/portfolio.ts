export type SkillObjectKind =
  | 'sunflower'
  | 'blossom'
  | 'lavender'
  | 'fern'
  | 'crystal'
  | 'sprout'
  | 'gear';

export interface ProfileSettingsRecord {
  id: string;
  villageTitle: string;
  ownerName: string;
  roleBadge: string;
  professionalSummary: string;
  locationLabel: string;
  phone: string;
  email: string;
  linkedinUrl: string;
  githubUrl: string;
  closingNote: string;
  analyticsBadge: string;
  focusBadge: string;
  homeBaseBadge: string;
  isPublished: boolean;
  updatedAt?: string;
}

export interface SkillCategoryRecord {
  id: string;
  slug: string;
  name: string;
  resumeLabel: string;
  bedLabel: string;
  accentColor: string;
  plantKind: SkillObjectKind;
  items: string[];
  displayOrder: number;
  isPublished: boolean;
  includeInResume: boolean;
  updatedAt?: string;
}

export interface WorkshopModuleRecord {
  title: string;
  detail: string;
  color: string;
}

export interface ExperienceRecord {
  id: string;
  company: string;
  resumeCompany?: string | null;
  role: string;
  period: string;
  resumePeriod?: string | null;
  location: string;
  resumeLocation?: string | null;
  description: string;
  highlights: string[];
  workshopModules: WorkshopModuleRecord[];
  toolsUsed: string[];
  displayOrder: number;
  isPublished: boolean;
  includeInResume: boolean;
  updatedAt?: string;
}

export interface ProjectRecord {
  id: string;
  slug: string;
  code: string;
  title: string;
  timeline: string;
  category: string;
  summary: string;
  bullets: string[];
  technologies: string[];
  githubUrl: string;
  liveDemoUrl?: string;
  accentColor: string;
  displayOrder: number;
  isPublished: boolean;
  includeInResume: boolean;
  updatedAt?: string;
}

export interface EducationRecord {
  id: string;
  institution: string;
  resumeInstitution?: string | null;
  degree: string;
  location: string;
  expectedGraduation: string;
  cgpa: string;
  displayOrder: number;
  isPublished: boolean;
  includeInResume: boolean;
  updatedAt?: string;
}

export interface CertificationRecord {
  id: string;
  title: string;
  issuer: string;
  credentialUrl?: string;
  displayOrder: number;
  isPublished: boolean;
  includeInResume: boolean;
  updatedAt?: string;
}

export interface VolunteeringRecord {
  id: string;
  role: string;
  organization: string;
  period: string;
  location: string;
  description: string;
  displayOrder: number;
  isPublished: boolean;
  includeInResume: boolean;
  updatedAt?: string;
}

export interface PortfolioContentPayload {
  source: 'supabase' | 'fallback';
  versionTag: string;
  fetchedAt: string;
  profile: ProfileSettingsRecord;
  skillCategories: SkillCategoryRecord[];
  experiences: ExperienceRecord[];
  projects: ProjectRecord[];
  education: EducationRecord[];
  certifications: CertificationRecord[];
  volunteering: VolunteeringRecord[];
}
