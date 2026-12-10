import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Code2,
  ExternalLink,
  FolderGit2,
  GraduationCap,
  HeartHandshake,
  Loader2,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { VillageLocation } from '../data/houses';
import { personalInfo } from '../data/personalInfo';
import { skillCategories } from '../data/skills';
import { experienceEntries } from '../data/internships';
import { projects, type ProjectItem } from '../data/projects';
import { DhyanaPortrait } from './PixelCharacter';
import { soundEngine } from '../utils/soundEffects';
import {
  getAnonymousSessionId,
  getDeviceCategory,
  getSanitizedReferrer,
} from '../utils/analytics';

interface GameDialogueProps {
  location: VillageLocation | null;
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onClose: () => void;
}

function SkillPlantBadge({ kind, color }: { kind: string; color: string }) {
  return (
    <svg viewBox="0 0 14 16" className="h-7 w-6 shrink-0 pixelated" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="4" y="11" width="6" height="4" fill="#8B542F" />
      <rect x="3" y="10" width="8" height="2" fill="#493323" />
      <rect x="6" y="6" width="2" height="5" fill="#21833C" />
      {kind === 'gear' ? (
        <>
          <rect x="4" y="2" width="6" height="5" fill={color} />
          <rect x="6" y="4" width="2" height="1" fill="#FFF2D5" />
        </>
      ) : (
        <>
          <rect x="4" y="2" width="6" height="4" fill={color} />
          <rect x="6" y="3" width="2" height="2" fill="#FFF2D5" />
        </>
      )}
    </svg>
  );
}

function WelcomeContent() {
  return (
    <div className="space-y-4">
      <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[3px_3px_0_#493323]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-pixel-label text-[8px] text-[#F47745]">
              VILLAGE HERO
            </span>
            <h3 className="mt-1 font-editorial text-2xl font-bold text-[#493323]">
              {personalInfo.ownerName}
            </h3>
          </div>
          <span className="border-2 border-[#493323] bg-[#F4C542] px-2.5 py-1 font-pixel-label text-[7px] text-[#493323]">
            {personalInfo.roleBadge}
          </span>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#493323] sm:text-base">
          {personalInfo.professionalSummary}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="border-2 border-[#493323] bg-[#55B9D5]/25 p-3">
          <p className="font-pixel-label text-[8px] text-[#493323]">ANALYTICS</p>
          <p className="mt-1 text-xs font-semibold text-[#493323]">
            Power BI, SQL, Python &amp; Data Transformation
          </p>
        </div>
        <div className="border-2 border-[#493323] bg-[#F4C542]/30 p-3">
          <p className="font-pixel-label text-[8px] text-[#493323]">FOCUS</p>
          <p className="mt-1 text-xs font-semibold text-[#493323]">
            TechOps, Automation &amp; Data-Driven Decisions
          </p>
        </div>
        <div className="border-2 border-[#493323] bg-[#E96B9A]/25 p-3">
          <p className="font-pixel-label text-[8px] text-[#493323]">HOME BASE</p>
          <p className="mt-1 text-xs font-semibold text-[#493323]">
            GSFC University · B.Tech CSE (2027)
          </p>
        </div>
      </div>
    </div>
  );
}

function SkillsContent() {
  const [activeCat, setActiveCat] = useState<string>('all');

  const visibleCategories =
    activeCat === 'all'
      ? skillCategories
      : skillCategories.filter((c) => c.id === activeCat);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setActiveCat('all')}
          className={`border-2 border-[#493323] px-2.5 py-1 font-pixel-label text-[7px] transition-colors cursor-pointer ${
            activeCat === 'all'
              ? 'bg-[#36A852] text-[#FFF2D5]'
              : 'bg-[#FFFDF7] text-[#493323] hover:bg-[#F4C542]/45'
          }`}
        >
          ALL PLANTS ({skillCategories.reduce((sum, c) => sum + c.items.length, 0)})
        </button>
        {skillCategories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCat(cat.id)}
            className={`border-2 border-[#493323] px-2.5 py-1 font-pixel-label text-[7px] transition-colors cursor-pointer ${
              activeCat === cat.id
                ? 'bg-[#F4C542] text-[#493323]'
                : 'bg-[#FFFDF7] text-[#493323] hover:bg-[#F4C542]/45'
            }`}
          >
            {cat.name.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {visibleCategories.map((cat) => (
          <div
            key={cat.id}
            className="border-3 border-[#493323] bg-[#FFFDF7] p-3.5 shadow-[3px_3px_0_#493323]"
          >
            <div className="mb-2.5 flex items-center justify-between gap-2 border-b-2 border-[#493323]/15 pb-1.5">
              <div className="flex items-center gap-2">
                <SkillPlantBadge kind={cat.plantKind} color={cat.accentColor} />
                <div>
                  <h4 className="font-editorial text-base font-bold text-[#493323]">
                    {cat.name}
                  </h4>
                  <p className="font-pixel-label text-[7px] text-[#8B542F]">
                    {cat.bedLabel}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {cat.items.map((skill) => (
                <motion.span
                  key={skill}
                  whileHover={{ y: -2, scale: 1.04 }}
                  className="inline-flex items-center gap-1.5 border-2 border-[#493323] bg-[#FFF2D5] px-2.5 py-1 text-xs font-bold text-[#493323] shadow-[2px_2px_0_#493323]"
                >
                  <span
                    className="h-2 w-2 border border-[#493323]"
                    style={{ backgroundColor: cat.accentColor }}
                  />
                  {skill}
                </motion.span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ExperienceContent() {
  const exp = experienceEntries[0];
  const [activeStation, setActiveStation] = useState(0);

  return (
    <div className="space-y-4">
      <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[3px_3px_0_#493323]">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-[#493323]/15 pb-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold tracking-wide text-[#1D6D86]">
              <Briefcase className="h-4 w-4 shrink-0" />
              {exp.company}
            </span>
            <h3 className="mt-1 font-editorial text-xl font-bold text-[#493323]">
              {exp.role}
            </h3>
          </div>
          <span className="border-2 border-[#493323] bg-[#55B9D5]/25 px-2.5 py-1 text-xs font-bold text-[#493323]">
            {exp.period} · {exp.location}
          </span>
        </div>

        {/* Interactive Dashboard-inspired Workshop Benches */}
        <div className="mt-3">
          <p className="mb-2 flex items-center gap-1.5 font-pixel-label text-[8px] text-[#8B542F]">
            <BarChart3 className="h-3.5 w-3.5" />
            INTERACTIVE WORKSHOP STATIONS
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {exp.workshopModules.map((mod, idx) => (
              <button
                key={mod.title}
                type="button"
                onClick={() => setActiveStation(idx)}
                className={`border-2 border-[#493323] p-2.5 text-left transition-transform cursor-pointer ${
                  activeStation === idx
                    ? 'bg-[#F4C542]/45 -translate-y-0.5 shadow-[3px_3px_0_#493323]'
                    : 'bg-[#FFF2D5] hover:bg-[#F4C542]/25'
                }`}
              >
                <span
                  className="inline-block h-2.5 w-full border border-[#493323]"
                  style={{ backgroundColor: mod.color }}
                />
                <p className="mt-1.5 text-xs font-bold text-[#493323]">{mod.title}</p>
                {activeStation === idx && (
                  <p className="mt-1 text-[11px] leading-snug text-[#493323]/90">
                    {mod.detail}
                  </p>
                )}
              </button>
            ))}
          </div>
        </div>

        <ul className="mt-4 space-y-2 text-sm text-[#493323]">
          {exp.highlights.map((bullet, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="mt-0.5 text-[#36A852] font-bold" aria-hidden="true">
                ▸
              </span>
              <span>{bullet}</span>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {exp.toolsUsed.map((tool) => (
            <span
              key={tool}
              className="border-2 border-[#493323] bg-[#FFF2D5] px-2 py-0.5 text-[11px] font-bold text-[#493323]"
            >
              {tool}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProjectsContent() {
  const [selected, setSelected] = useState<ProjectItem | null>(null);

  if (selected) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSelected(null)}
          className="pixel-btn bg-[#FFFDF7] px-3 py-1.5 text-xs font-bold text-[#493323]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Project Village</span>
        </button>

        <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[4px_4px_0_#493323]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="border-2 border-[#493323] px-2 py-0.5 font-pixel-label text-[7px] text-[#493323]"
              style={{ backgroundColor: selected.accentColor }}
            >
              {selected.code} · {selected.category}
            </span>
            <span className="font-pixel-label text-[7px] text-[#8B542F]">
              {selected.timeline}
            </span>
          </div>

          <h3 className="mt-2 font-editorial text-xl font-bold text-[#493323]">
            {selected.title}
          </h3>

          <ul className="mt-3 space-y-2 text-sm text-[#493323]">
            {selected.bullets.map((b, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-[#F47745] font-bold" aria-hidden="true">
                  ✿
                </span>
                <span>{b}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4">
            <p className="mb-1.5 font-pixel-label text-[7px] text-[#8B542F]">
              TECHNOLOGIES
            </p>
            <div className="flex flex-wrap gap-1.5">
              {selected.technologies.map((tech) => (
                <span
                  key={tech}
                  className="border-2 border-[#493323] bg-[#FFF2D5] px-2 py-0.5 text-xs font-bold text-[#493323]"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t-2 border-[#493323]/15 pt-3">
            {selected.githubUrl ? (
              <a
                href={selected.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="pixel-btn bg-[#36A852] px-3 py-1.5 text-xs font-bold text-[#FFF2D5]"
              >
                <FolderGit2 className="h-3.5 w-3.5" />
                <span>View GitHub Repo</span>
              </a>
            ) : (
              <span className="border-2 border-dashed border-[#8B542F] bg-[#FFF2D5] px-2.5 py-1 text-[11px] font-semibold text-[#8B542F]">
                GitHub link configurable in src/data/projects.ts
              </span>
            )}

            {selected.liveDemoUrl ? (
              <a
                href={selected.liveDemoUrl}
                target="_blank"
                rel="noreferrer"
                className="pixel-btn bg-[#F4C542] px-3 py-1.5 text-xs font-bold text-[#493323]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Live Demo</span>
              </a>
            ) : (
              <span className="border-2 border-dashed border-[#8B542F] bg-[#FFF2D5] px-2.5 py-1 text-[11px] font-semibold text-[#8B542F]">
                Demo link configurable in src/data/projects.ts
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {projects.map((proj) => (
        <div
          key={proj.id}
          className="flex flex-col justify-between border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[4px_4px_0_#493323]"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span
                className="border-2 border-[#493323] px-2 py-0.5 font-pixel-label text-[7px] text-[#493323]"
                style={{ backgroundColor: proj.accentColor }}
              >
                {proj.code}
              </span>
              <span className="text-[11px] font-bold text-[#8B542F]">
                {proj.timeline}
              </span>
            </div>

            <h3 className="mt-2 font-editorial text-lg font-bold text-[#493323]">
              {proj.title}
            </h3>

            <p className="mt-1.5 text-xs leading-relaxed text-[#493323]/90 sm:text-sm">
              {proj.summary}
            </p>

            <div className="mt-3 flex flex-wrap gap-1">
              {proj.technologies.slice(0, 5).map((t) => (
                <span
                  key={t}
                  className="border border-[#493323] bg-[#FFF2D5] px-1.5 py-0.5 text-[10px] font-bold text-[#493323]"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playPopupChime();
              setSelected(proj);
            }}
            className="pixel-btn mt-4 w-full bg-[#36A852] px-3 py-2 text-xs font-bold text-[#FFF2D5] hover:bg-[#21833C]"
          >
            <span>Open Project Details →</span>
          </button>
        </div>
      ))}
    </div>
  );
}

function EducationContent() {
  const { education } = personalInfo;

  return (
    <div className="space-y-4">
      <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[3px_3px_0_#493323]">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 font-pixel-label text-[8px] text-[#9463C7]">
              <GraduationCap className="h-4 w-4" />
              UNIVERSITY
            </span>
            <h3 className="mt-1 font-editorial text-xl font-bold text-[#493323]">
              {education.institution}
            </h3>
            <p className="mt-0.5 text-sm font-semibold text-[#493323]">
              {education.degree}
            </p>
          </div>

          <div className="flex flex-col items-start gap-1 sm:items-end">
            <span className="border-2 border-[#493323] bg-[#9463C7] px-2.5 py-1 font-pixel-label text-[7px] text-[#FFF2D5]">
              CLASS OF {education.expectedGraduation}
            </span>
            <span className="border-2 border-[#493323] bg-[#F4C542] px-2.5 py-0.5 font-pixel-label text-[8px] text-[#493323]">
              CGPA: {education.cgpa}
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[3px_3px_0_#493323]">
          <p className="mb-2 flex items-center gap-1.5 font-pixel-label text-[8px] text-[#8B542F]">
            <Award className="h-3.5 w-3.5 text-[#F47745]" />
            CERTIFICATIONS
          </p>
          <ul className="space-y-2 text-sm text-[#493323]">
            {education.certifications.map((cert) => (
              <li key={cert} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#36A852]" />
                <span className="font-medium">{cert}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[3px_3px_0_#493323]">
          <p className="mb-2 flex items-center gap-1.5 font-pixel-label text-[8px] text-[#8B542F]">
            <HeartHandshake className="h-3.5 w-3.5 text-[#E96B9A]" />
            VOLUNTEERING
          </p>
          <ul className="space-y-2 text-sm text-[#493323]">
            {education.volunteering.map((vol) => (
              <li key={vol} className="flex items-start gap-2">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#F4C542]" />
                <span className="font-medium">{vol}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function ConnectContent() {
  const { contact } = personalInfo;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');
  const loadedAtRef = useRef<number>(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadedAtRef.current = Date.now();
  }, []);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (trimmedMessage.length < 5) {
      setError('Please write a message (at least 5 characters).');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          subject: trimmedSubject,
          message: trimmedMessage,
          website: websiteHoneypot,
          loadedAt: loadedAtRef.current,
          sessionId: getAnonymousSessionId(),
          deviceType: getDeviceCategory(),
          referrer: getSanitizedReferrer(),
        }),
      });

      const result = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;

      if (!response.ok || !result?.ok) {
        setError(
          result?.error ||
            'Could not send your message right now. Please check your connection and try again.'
        );
        return;
      }

      soundEngine.playPopupChime();
      setSent(true);
    } catch {
      setError(
        'Network error while sending your message. Your draft is still here — please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-[0.92fr_1.18fr]">
      <div className="space-y-3">
        <div className="border-3 border-[#493323] bg-[#FFFDF7] p-3.5 shadow-[3px_3px_0_#493323]">
          <p className="text-xs leading-relaxed text-[#493323] sm:text-sm">
            {contact.closingNote}
          </p>
        </div>

        <a
          href={`mailto:${contact.email}`}
          className="flex items-center justify-between gap-2 border-3 border-[#493323] bg-[#F4C542] p-3 text-[#493323] shadow-[3px_3px_0_#493323] transition-transform hover:-translate-y-0.5"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Mail className="h-4 w-4 shrink-0" />
            <div className="min-w-0">
              <p className="font-pixel-label text-[7px]">EMAIL</p>
              <p className="truncate text-xs font-bold sm:text-sm">{contact.email}</p>
            </div>
          </div>
          <ExternalLink className="h-4 w-4 shrink-0" />
        </a>

        <div className="border-2 border-[#493323] bg-[#FFFDF7] p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-[#55B9D5]" />
              <span className="font-pixel-label text-[7px] text-[#493323]">LINKEDIN</span>
            </div>
            {contact.linkedinUrl ? (
              <a
                href={contact.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="pixel-btn bg-[#55B9D5] px-2.5 py-1 text-[11px] font-bold text-[#493323]"
              >
                Open Profile
              </a>
            ) : (
              <span className="text-[11px] font-semibold text-[#8B542F]">
                Configurable in personalInfo.ts
              </span>
            )}
          </div>
        </div>

        <div className="border-2 border-[#493323] bg-[#FFFDF7] p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-[#9463C7]" />
              <span className="font-pixel-label text-[7px] text-[#493323]">GITHUB</span>
            </div>
            {contact.githubUrl ? (
              <a
                href={contact.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="pixel-btn bg-[#9463C7] px-2.5 py-1 text-[11px] font-bold text-[#FFF2D5]"
              >
                Open Profile
              </a>
            ) : (
              <span className="text-[11px] font-semibold text-[#8B542F]">
                Configurable in personalInfo.ts
              </span>
            )}
          </div>
        </div>

        <div className="border-2 border-[#493323]/60 bg-[#FFF2D5]/80 p-2.5 text-[11px] leading-relaxed text-[#493323]/90">
          <p className="flex items-center gap-1.5 font-bold text-[#493323]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#21833C]" />
            Privacy Notice
          </p>
          <p className="mt-0.5">
            Basic anonymous portfolio visit, section view, and resume download analytics (without GPS,
            fingerprinting, or raw IP storage) along with submitted contact messages are recorded to
            improve this site and respond to you.
          </p>
        </div>
      </div>

      <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[3px_3px_0_#493323]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-editorial text-lg font-bold text-[#493323]">
            Station Mailbox
          </h3>
          <span className="font-pixel-label text-[7px] text-[#21833C]">✿ DIRECT NOTE</span>
        </div>

        {sent ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="mt-3 border-2 border-[#493323] bg-[#36A852]/15 p-4"
          >
            <div className="flex items-center gap-2 text-[#21833C]">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span className="font-pixel-label text-[8px]">MESSAGE DELIVERED TO INBOX</span>
            </div>
            <p className="mt-2.5 whitespace-pre-line text-sm font-medium leading-relaxed text-[#493323]">
              {'Thank you for contacting me! 🌸\nYour message has been received successfully. Dhyana will get back to you soon!'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSent(false);
                setName('');
                setEmail('');
                setSubject('');
                setMessage('');
                setError(null);
                loadedAtRef.current = Date.now();
              }}
              className="pixel-btn mt-4 bg-[#FFF2D5] px-3 py-1.5 text-xs font-bold text-[#493323] hover:bg-[#F4C542]"
            >
              Send Another Message
            </button>
          </motion.div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-3 space-y-2.5" noValidate>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 border-2 border-[#493323] bg-[#E96B9A]/25 px-3 py-2 text-xs font-bold text-[#493323]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#A8204B]" />
                <span>{error}</span>
              </div>
            )}

            {/* Off-screen honeypot field for spam bots */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="station-website">Website</label>
              <input
                id="station-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={websiteHoneypot}
                onChange={(e) => setWebsiteHoneypot(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="station-name" className="mb-1 block font-pixel-label text-[7px] text-[#493323]">
                FULL NAME *
              </label>
              <input
                id="station-name"
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                disabled={submitting}
                className="w-full border-2 border-[#493323] bg-[#FFF2D5] px-2.5 py-1.5 text-base text-[#493323] focus:outline-none focus:ring-2 focus:ring-[#36A852] disabled:opacity-60 sm:text-xs"
              />
            </div>
            <div>
              <label htmlFor="station-email" className="mb-1 block font-pixel-label text-[7px] text-[#493323]">
                EMAIL ADDRESS *
              </label>
              <input
                id="station-email"
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                disabled={submitting}
                className="w-full border-2 border-[#493323] bg-[#FFF2D5] px-2.5 py-1.5 text-base text-[#493323] focus:outline-none focus:ring-2 focus:ring-[#36A852] disabled:opacity-60 sm:text-xs"
              />
            </div>
            <div>
              <label htmlFor="station-subject" className="mb-1 block font-pixel-label text-[7px] text-[#493323]">
                SUBJECT
              </label>
              <input
                id="station-subject"
                type="text"
                maxLength={200}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Opportunity, collaboration, or hello"
                disabled={submitting}
                className="w-full border-2 border-[#493323] bg-[#FFF2D5] px-2.5 py-1.5 text-base text-[#493323] focus:outline-none focus:ring-2 focus:ring-[#36A852] disabled:opacity-60 sm:text-xs"
              />
            </div>
            <div>
              <label htmlFor="station-msg" className="mb-1 block font-pixel-label text-[7px] text-[#493323]">
                MESSAGE *
              </label>
              <textarea
                id="station-msg"
                rows={3}
                required
                maxLength={5000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a message for Dhyana..."
                disabled={submitting}
                className="w-full border-2 border-[#493323] bg-[#FFF2D5] px-2.5 py-1.5 text-base text-[#493323] focus:outline-none focus:ring-2 focus:ring-[#36A852] disabled:opacity-60 sm:text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="pixel-btn w-full bg-[#36A852] px-4 py-2 text-xs font-bold text-[#FFF2D5] hover:bg-[#21833C] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Sending Message...</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>Send Message</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function GameDialogue({
  location,
  hasPrevious,
  hasNext,
  onPrevious,
  onNext,
  onClose,
}: GameDialogueProps) {
  useEffect(() => {
    if (!location) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && hasNext && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        onNext();
      } else if (e.key === 'ArrowLeft' && hasPrevious && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        onPrevious();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [location, hasNext, hasPrevious, onClose, onNext, onPrevious]);

  return (
    <AnimatePresence>
      {location && (
        <div className="pointer-events-none fixed inset-x-2 bottom-2 z-40 flex justify-end sm:inset-x-4 sm:bottom-4 md:inset-x-auto md:top-20 md:right-4 md:bottom-3 md:w-[min(480px,54vw)] lg:top-20 lg:right-6 lg:bottom-6 lg:w-[min(560px,46vw)] xl:w-[min(600px,42vw)]">
          <motion.div
            key={location.id}
            initial={{ opacity: 0, x: 32, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, y: 10, scale: 0.97 }}
            transition={{ duration: 0.22 }}
            role="dialog"
            aria-modal="false"
            aria-labelledby="rpg-dialogue-heading"
            className="rpg-panel pointer-events-auto flex max-h-[76dvh] w-full flex-col overflow-hidden p-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:max-h-full sm:p-5"
          >
            {/* Header bar */}
            <div className="mb-3 flex items-center justify-between gap-2.5 border-b-3 border-[#493323]/20 pb-3 sm:gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <DhyanaPortrait size={58} className="hidden shrink-0 sm:flex" />
                <div className="min-w-0 flex-1">
                  <span className="inline-block max-w-full break-words border-2 border-[#493323] bg-[#F4C542] px-2 py-0.5 font-pixel-label text-[7px] text-[#493323] sm:text-[8px]">
                    LOCATION 0{location.order} · {location.signboard}
                  </span>
                  <h2
                    id="rpg-dialogue-heading"
                    className="mt-1 break-words font-editorial text-lg font-bold text-[#493323] sm:text-2xl"
                  >
                    {location.title}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 shrink-0 items-center justify-center border-3 border-[#493323] bg-[#F47745] text-[#FFF2D5] shadow-[2px_2px_0_#493323] hover:bg-[#D85A29] cursor-pointer"
                aria-label="Close dialogue"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Chapter Content */}
            <div className="flex-1 overflow-y-auto pr-1">
              {location.id === 'welcome' && <WelcomeContent />}
              {location.id === 'skills' && <SkillsContent />}
              {location.id === 'experience' && <ExperienceContent />}
              {location.id === 'projects' && <ProjectsContent />}
              {location.id === 'education' && <EducationContent />}
              {location.id === 'connect' && <ConnectContent />}
            </div>

            {/* Footer Controls */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t-3 border-[#493323]/20 pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onPrevious}
                  disabled={!hasPrevious}
                  className="pixel-btn bg-[#FFFDF7] px-3 py-1.5 text-xs font-bold text-[#493323] hover:bg-[#F4C542]/40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  onClick={onNext}
                  disabled={!hasNext}
                  className="pixel-btn bg-[#36A852] px-3.5 py-1.5 text-xs font-bold text-[#FFF2D5] hover:bg-[#21833C]"
                >
                  <span>Next Destination</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="pixel-btn bg-[#F4C542] px-3.5 py-1.5 text-xs font-bold text-[#493323] hover:bg-[#E4B32A]"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
