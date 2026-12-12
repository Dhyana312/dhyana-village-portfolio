-- ============================================================================
-- Dhyana's Village Trail — Dynamic Portfolio & Resume Schema + Seed Data
-- Run this migration in your Supabase SQL Editor (Dashboard -> SQL Editor -> Run)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- Fix service_role table privileges for 001 tables (resolves 42501 permission denied)
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.contact_messages TO service_role;
GRANT ALL ON TABLE public.anonymous_sessions TO service_role;
GRANT ALL ON TABLE public.analytics_events TO service_role;
GRANT ALL ON TABLE public.api_rate_limits TO service_role;

-- ----------------------------------------------------------------------------
-- Table 1: profile_settings (About Me, Contact & Resume Header)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profile_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  village_title TEXT NOT NULL DEFAULT 'Dhyana''s Village Trail',
  owner_name TEXT NOT NULL DEFAULT 'Dhyana Dave',
  role_badge TEXT NOT NULL DEFAULT 'CS Student · Data Analytics & TechOps Explorer',
  professional_summary TEXT NOT NULL,
  location_label TEXT NOT NULL DEFAULT 'Vadodara, Gujarat, India',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL,
  linkedin_url TEXT NOT NULL DEFAULT '',
  github_url TEXT NOT NULL DEFAULT '',
  closing_note TEXT NOT NULL DEFAULT '',
  analytics_badge TEXT NOT NULL DEFAULT 'Power BI, SQL, Python & Data Transformation',
  focus_badge TEXT NOT NULL DEFAULT 'TechOps, Automation & Data-Driven Decisions',
  home_base_badge TEXT NOT NULL DEFAULT 'GSFC University · B.Tech CSE (2027)',
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_profile_settings_updated_at ON public.profile_settings;
CREATE TRIGGER trg_profile_settings_updated_at
  BEFORE UPDATE ON public.profile_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table 2: skill_categories
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.skill_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  resume_label TEXT NOT NULL DEFAULT '',
  bed_label TEXT NOT NULL DEFAULT 'Garden Bed',
  accent_color TEXT NOT NULL DEFAULT '#F4C542',
  plant_kind TEXT NOT NULL DEFAULT 'sunflower'
    CHECK (plant_kind IN ('sunflower', 'blossom', 'lavender', 'fern', 'crystal', 'sprout', 'gear')),
  items TEXT[] NOT NULL DEFAULT '{}',
  display_order INTEGER NOT NULL DEFAULT 1,
  is_published BOOLEAN NOT NULL DEFAULT true,
  include_in_resume BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skill_categories_order
  ON public.skill_categories (display_order ASC, created_at ASC);

DROP TRIGGER IF EXISTS trg_skill_categories_updated_at ON public.skill_categories;
CREATE TRIGGER trg_skill_categories_updated_at
  BEFORE UPDATE ON public.skill_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table 3: experiences
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.experiences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  resume_company TEXT,
  start_date DATE,
  end_date DATE,
  timeline TEXT NOT NULL,
  resume_timeline TEXT,
  location TEXT NOT NULL DEFAULT '',
  resume_location TEXT,
  description TEXT NOT NULL DEFAULT '',
  highlights TEXT[] NOT NULL DEFAULT '{}',
  tools_used TEXT[] NOT NULL DEFAULT '{}',
  workshop_modules JSONB NOT NULL DEFAULT '[]'::jsonb,
  display_order INTEGER NOT NULL DEFAULT 1,
  is_published BOOLEAN NOT NULL DEFAULT true,
  include_in_resume BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_experiences_order
  ON public.experiences (display_order ASC, created_at DESC);

DROP TRIGGER IF EXISTS trg_experiences_updated_at ON public.experiences;
CREATE TRIGGER trg_experiences_updated_at
  BEFORE UPDATE ON public.experiences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table 4: projects
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE,
  code TEXT NOT NULL DEFAULT 'PROJECT',
  title TEXT NOT NULL,
  start_date DATE,
  end_date DATE,
  timeline TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Software & Analytics',
  description TEXT NOT NULL,
  highlights TEXT[] NOT NULL DEFAULT '{}',
  technologies TEXT[] NOT NULL DEFAULT '{}',
  github_url TEXT NOT NULL DEFAULT '',
  live_demo_url TEXT NOT NULL DEFAULT '',
  accent_color TEXT NOT NULL DEFAULT '#F4C542',
  display_order INTEGER NOT NULL DEFAULT 1,
  is_published BOOLEAN NOT NULL DEFAULT true,
  include_in_resume BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_order
  ON public.projects (display_order ASC, created_at DESC);

DROP TRIGGER IF EXISTS trg_projects_updated_at ON public.projects;
CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table 5: education_entries
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.education_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution TEXT NOT NULL,
  resume_institution TEXT,
  degree TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT 'Vadodara, Gujarat',
  expected_graduation TEXT NOT NULL DEFAULT '2027',
  cgpa TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 1,
  is_published BOOLEAN NOT NULL DEFAULT true,
  include_in_resume BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_education_entries_order
  ON public.education_entries (display_order ASC, created_at DESC);

DROP TRIGGER IF EXISTS trg_education_entries_updated_at ON public.education_entries;
CREATE TRIGGER trg_education_entries_updated_at
  BEFORE UPDATE ON public.education_entries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table 6: certifications
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  issuer TEXT NOT NULL DEFAULT '',
  credential_url TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 1,
  is_published BOOLEAN NOT NULL DEFAULT true,
  include_in_resume BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_certifications_order
  ON public.certifications (display_order ASC, created_at ASC);

DROP TRIGGER IF EXISTS trg_certifications_updated_at ON public.certifications;
CREATE TRIGGER trg_certifications_updated_at
  BEFORE UPDATE ON public.certifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Table 7: volunteering_entries
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.volunteering_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role TEXT NOT NULL,
  organization TEXT NOT NULL,
  period TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 1,
  is_published BOOLEAN NOT NULL DEFAULT true,
  include_in_resume BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_volunteering_entries_order
  ON public.volunteering_entries (display_order ASC, created_at ASC);

DROP TRIGGER IF EXISTS trg_volunteering_entries_updated_at ON public.volunteering_entries;
CREATE TRIGGER trg_volunteering_entries_updated_at
  BEFORE UPDATE ON public.volunteering_entries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Row Level Security (Public reads published rows only; mutations admin/server only)
-- ----------------------------------------------------------------------------
ALTER TABLE public.profile_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.volunteering_entries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.profile_settings FROM anon, authenticated;
REVOKE ALL ON TABLE public.skill_categories FROM anon, authenticated;
REVOKE ALL ON TABLE public.experiences FROM anon, authenticated;
REVOKE ALL ON TABLE public.projects FROM anon, authenticated;
REVOKE ALL ON TABLE public.education_entries FROM anon, authenticated;
REVOKE ALL ON TABLE public.certifications FROM anon, authenticated;
REVOKE ALL ON TABLE public.volunteering_entries FROM anon, authenticated;

GRANT SELECT ON TABLE public.profile_settings TO anon, authenticated;
GRANT SELECT ON TABLE public.skill_categories TO anon, authenticated;
GRANT SELECT ON TABLE public.experiences TO anon, authenticated;
GRANT SELECT ON TABLE public.projects TO anon, authenticated;
GRANT SELECT ON TABLE public.education_entries TO anon, authenticated;
GRANT SELECT ON TABLE public.certifications TO anon, authenticated;
GRANT SELECT ON TABLE public.volunteering_entries TO anon, authenticated;

GRANT ALL ON TABLE public.profile_settings TO service_role;
GRANT ALL ON TABLE public.skill_categories TO service_role;
GRANT ALL ON TABLE public.experiences TO service_role;
GRANT ALL ON TABLE public.projects TO service_role;
GRANT ALL ON TABLE public.education_entries TO service_role;
GRANT ALL ON TABLE public.certifications TO service_role;
GRANT ALL ON TABLE public.volunteering_entries TO service_role;

DROP POLICY IF EXISTS "public_read_published_profile_settings" ON public.profile_settings;
CREATE POLICY "public_read_published_profile_settings"
  ON public.profile_settings FOR SELECT TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "public_read_published_skill_categories" ON public.skill_categories;
CREATE POLICY "public_read_published_skill_categories"
  ON public.skill_categories FOR SELECT TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "public_read_published_experiences" ON public.experiences;
CREATE POLICY "public_read_published_experiences"
  ON public.experiences FOR SELECT TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "public_read_published_projects" ON public.projects;
CREATE POLICY "public_read_published_projects"
  ON public.projects FOR SELECT TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "public_read_published_education_entries" ON public.education_entries;
CREATE POLICY "public_read_published_education_entries"
  ON public.education_entries FOR SELECT TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "public_read_published_certifications" ON public.certifications;
CREATE POLICY "public_read_published_certifications"
  ON public.certifications FOR SELECT TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "public_read_published_volunteering_entries" ON public.volunteering_entries;
CREATE POLICY "public_read_published_volunteering_entries"
  ON public.volunteering_entries FOR SELECT TO anon, authenticated
  USING (is_published = true);

-- ----------------------------------------------------------------------------
-- Seed Initial Portfolio & Resume Data (Idempotent)
-- ----------------------------------------------------------------------------
INSERT INTO public.profile_settings (
  village_title,
  owner_name,
  role_badge,
  professional_summary,
  location_label,
  phone,
  email,
  linkedin_url,
  github_url,
  closing_note,
  analytics_badge,
  focus_badge,
  home_base_badge,
  is_published
)
SELECT
  'Dhyana''s Village Trail',
  'Dhyana Dave',
  'CS Student · Data Analytics & TechOps Explorer',
  'Computer Science and Engineering student with hands-on experience in Power BI, SQL, Python, and data analytics. Skilled in data transformation, dashboard development, and extracting insights from business data. Interested in applying analytical and problem-solving skills to TechOps, automation, and data-driven decision-making.',
  'Vadodara, Gujarat, India',
  '+91 7016400259',
  'dhyanadave312@gmail.com',
  'https://www.linkedin.com/in/dhyana-dave-ba3871320/',
  'https://github.com/Dhyana312',
  'Thanks for walking through my village trail! Drop a note in the station mailbox or email me directly — I''d love to connect about data analytics, automation, or engineering roles.',
  'Power BI, SQL, Python & Data Transformation',
  'TechOps, Automation & Data-Driven Decisions',
  'GSFC University · B.Tech CSE (2027)',
  true
WHERE NOT EXISTS (SELECT 1 FROM public.profile_settings);

INSERT INTO public.skill_categories (slug, title, resume_label, bed_label, accent_color, plant_kind, items, display_order, is_published, include_in_resume)
VALUES
  ('programming', 'Programming', 'Programming Languages', 'Sunlit Seedbed', '#F4C542', 'sunflower', ARRAY['Java', 'Python', 'C', 'C++', 'JavaScript', 'SQL'], 1, true, true),
  ('backend', 'Backend', 'Backend Development', 'Timber Planter', '#F47745', 'sprout', ARRAY['Node.js', 'Express.js', 'Flask', 'REST APIs', 'JWT', 'Socket.IO'], 2, true, true),
  ('frontend', 'Frontend', 'Frontend Development', 'Blossom Row', '#E96B9A', 'blossom', ARRAY['React.js', 'Vite', 'HTML', 'CSS', 'Bootstrap', 'Tailwind CSS'], 3, true, true),
  ('databases', 'Databases', 'Databases', 'Sky Pond Bed', '#55B9D5', 'crystal', ARRAY['PostgreSQL', 'MongoDB', 'MongoDB Atlas'], 4, true, true),
  ('data-analytics', 'Data Analytics', 'Data Analytics', 'Insight Garden', '#F4C542', 'sunflower', ARRAY['Power BI', 'DAX', 'Power Query', 'Data Transformation', 'Dashboard Development', 'Exploratory Data Analysis'], 5, true, true),
  ('ml-cv', 'Machine Learning & Computer Vision', 'Machine Learning & Computer Vision', 'Lavender Terrace', '#9463C7', 'lavender', ARRAY['YOLOv8', 'OpenCV', 'MediaPipe', 'TensorFlow Lite', 'Scikit-learn', 'NumPy', 'Pandas'], 6, true, true),
  ('tools', 'Tools', 'Tools & Platforms', 'Craftsman Shed', '#36A852', 'gear', ARRAY['Git', 'GitHub', 'Docker', 'Vercel', 'Render', 'Netlify'], 7, true, true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.experiences (
  title, company, resume_company, start_date, end_date, timeline, resume_timeline,
  location, resume_location, description, highlights, tools_used, workshop_modules,
  display_order, is_published, include_in_resume
)
SELECT
  'Power BI Intern',
  'Borosil Renewables Limited (Onsite)',
  'Borosil Renewables',
  DATE '2026-06-01',
  DATE '2026-07-31',
  'June 2026 - July 2026',
  'June 2026',
  'Ankleshwar, Gujarat, India',
  'India',
  'Developed interactive Power BI dashboards, Power Query transformations, and DAX KPI reporting.',
  ARRAY[
    'Developed interactive Power BI dashboards to support data analysis and business reporting.',
    'Performed data cleaning, transformation, and preparation using Power Query for dashboard development.',
    'Used DAX measures and Power BI visualizations to analyze data and present meaningful business insights.',
    'Gained practical exposure to industrial business processes, data analysis, and data-driven reporting.'
  ],
  ARRAY['Power BI', 'Power Query', 'DAX', 'Data Transformation', 'Business Reporting'],
  '[
    {"title":"Power Query Prep Bench","detail":"Cleaned, shaped & transformed operational datasets for reporting.","color":"#55B9D5"},
    {"title":"DAX Measure Forge","detail":"Built calculated KPIs & measures for business trend evaluation.","color":"#F4C542"},
    {"title":"Interactive BI Display","detail":"Visualized insights supporting industrial reporting decisions.","color":"#36A852"}
  ]'::jsonb,
  1,
  true,
  true
WHERE NOT EXISTS (SELECT 1 FROM public.experiences WHERE title = 'Power BI Intern');

INSERT INTO public.projects (
  slug, code, title, start_date, end_date, timeline, category, description,
  highlights, technologies, github_url, live_demo_url, accent_color,
  display_order, is_published, include_in_resume
)
VALUES
  (
    'streamindia-ott-analytics',
    'PROJECT A',
    'StreamIndia – OTT Churn & User Engagement Analytics',
    DATE '2026-07-01',
    DATE '2026-08-31',
    'July 2026 – August 2026',
    'Data Analytics & BI',
    'Analyzed 15K+ OTT subscribers using Python, SQL, and a 3-page Power BI dashboard with DAX KPIs to uncover churn drivers and recommend retention strategies.',
    ARRAY[
      'Analyzed 15K+ OTT subscribers using Python and SQL to identify churn, engagement, payment, and customer support patterns.',
      'Performed data cleaning and exploratory data analysis using Python and Pandas to prepare the dataset for analysis.',
      'Built a 3-page Power BI dashboard with DAX KPIs to analyze customer behavior, engagement, revenue, and churn trends.',
      'Identified customer behavior patterns associated with churn and developed data-driven customer retention recommendations.'
    ],
    ARRAY['Python', 'Pandas', 'SQL', 'Power BI', 'DAX', 'Exploratory Data Analysis'],
    'https://github.com/Dhyana312/StreamIndia-Churn-Analytics',
    'https://github.com/Dhyana312/StreamIndia-Churn-Analytics/blob/main/StreamIndia_Report.pdf',
    '#F4C542',
    1,
    true,
    true
  ),
  (
    'gatherly-social-platform',
    'PROJECT B',
    'Gatherly – Social Media & Chat Platform',
    DATE '2025-03-01',
    DATE '2025-11-30',
    'March 2025 – November 2025',
    'Full-Stack Web & Real-Time Chat',
    'Full-stack social networking and real-time messaging platform built with React.js, Tailwind CSS, Node.js, Express.js, PostgreSQL, JWT, and Socket.IO.',
    ARRAY[
      'Developed a full-stack social media platform featuring authentication, profile management, posts, likes, comments, followers, notifications, and real-time chat.',
      'Built the frontend using React.js and Tailwind CSS, with Node.js and Express.js for backend development.',
      'Integrated PostgreSQL for database management and implemented JWT-based authentication and Socket.IO for real-time communication.'
    ],
    ARRAY['React.js', 'Tailwind CSS', 'Node.js', 'Express.js', 'PostgreSQL', 'JWT', 'Socket.IO'],
    'https://github.com/Dhyana312/Gatherly',
    'https://gatherly-lemon.vercel.app/',
    '#55B9D5',
    2,
    true,
    true
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.education_entries (
  institution, resume_institution, degree, location, expected_graduation, cgpa,
  display_order, is_published, include_in_resume
)
SELECT
  'GSFC University, Vadodara, Gujarat',
  'GSFC University',
  'B.Tech in Computer Science and Engineering',
  'Vadodara, Gujarat',
  '2027',
  '7.29',
  1,
  true,
  true
WHERE NOT EXISTS (SELECT 1 FROM public.education_entries);

INSERT INTO public.certifications (title, issuer, display_order, is_published, include_in_resume)
SELECT title, issuer, display_order, true, true
FROM (
  VALUES
    ('Cloud Computing – NPTEL, IIT Madras', 'NPTEL, IIT Madras', 1),
    ('Python Course – HackerRank', 'HackerRank', 2),
    ('Python Certification', '', 3)
) AS seed(title, issuer, display_order)
WHERE NOT EXISTS (SELECT 1 FROM public.certifications);

INSERT INTO public.volunteering_entries (role, organization, period, location, description, display_order, is_published, include_in_resume)
SELECT
  'Volunteer',
  'Vibrant Gujarat Research Conference (VGRC)',
  '2026',
  'Gujarat, India',
  'Volunteer – Vibrant Gujarat Research Conference (VGRC), 2026.',
  1,
  true,
  true
WHERE NOT EXISTS (SELECT 1 FROM public.volunteering_entries);
