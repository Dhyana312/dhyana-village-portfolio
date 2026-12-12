import { useState } from 'react';
import { ArrowLeft, ExternalLink, FolderGit2 } from 'lucide-react';
import type { ProjectRecord } from '../types/portfolio';
import { soundEngine } from '../utils/soundEffects';

export function ProjectsSection({ projects }: { projects: ProjectRecord[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = selectedId ? projects.find((p) => p.id === selectedId) ?? null : null;

  if (projects.length === 0) {
    return (
      <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 text-sm text-[#8B542F]">
        No published projects yet. Add or publish projects in Supabase <code className="font-bold">projects</code> table.
      </div>
    );
  }

  if (selected) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSelectedId(null)}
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
                <span className="font-bold text-[#F47745]" aria-hidden="true">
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
                GitHub link can be set in Supabase projects table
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
                Demo link can be set in Supabase projects table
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
              setSelectedId(proj.id);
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
