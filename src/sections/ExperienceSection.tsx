import { useState } from 'react';
import { BarChart3, Briefcase } from 'lucide-react';
import type { ExperienceRecord } from '../types/portfolio';

export function ExperienceSection({
  experiences,
}: {
  experiences: ExperienceRecord[];
}) {
  const [selectedExpIdx, setSelectedExpIdx] = useState(0);
  const [activeStation, setActiveStation] = useState(0);

  if (experiences.length === 0) {
    return (
      <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 text-sm text-[#8B542F]">
        No published experience entries yet. Add published rows to <code className="font-bold">experiences</code> in Supabase.
      </div>
    );
  }

  const safeIdx = selectedExpIdx < experiences.length ? selectedExpIdx : 0;
  const exp = experiences[safeIdx];
  const safeStationIdx = activeStation < exp.workshopModules.length ? activeStation : 0;

  return (
    <div className="space-y-4">
      {experiences.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {experiences.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedExpIdx(idx);
                setActiveStation(0);
              }}
              className={`border-2 border-[#493323] px-2.5 py-1 font-pixel-label text-[7px] transition-colors cursor-pointer ${
                safeIdx === idx
                  ? 'bg-[#55B9D5] text-[#493323]'
                  : 'bg-[#FFFDF7] text-[#493323] hover:bg-[#F4C542]/45'
              }`}
            >
              {item.role.toUpperCase()} · {item.company.split('(')[0].trim().toUpperCase()}
            </button>
          ))}
        </div>
      )}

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
          {(exp.period || exp.location) && (
            <span className="border-2 border-[#493323] bg-[#55B9D5]/25 px-2.5 py-1 text-xs font-bold text-[#493323]">
              {[exp.period, exp.location].filter(Boolean).join(' · ')}
            </span>
          )}
        </div>

        {/* Interactive Dashboard-inspired Workshop Benches */}
        {exp.workshopModules.length > 0 && (
          <div className="mt-3">
            <p className="mb-2 flex items-center gap-1.5 font-pixel-label text-[8px] text-[#8B542F]">
              <BarChart3 className="h-3.5 w-3.5" />
              INTERACTIVE WORKSHOP STATIONS
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              {exp.workshopModules.map((mod, idx) => (
                <button
                  key={`${mod.title}-${idx}`}
                  type="button"
                  onClick={() => setActiveStation(idx)}
                  className={`border-2 border-[#493323] p-2.5 text-left transition-transform cursor-pointer ${
                    safeStationIdx === idx
                      ? 'bg-[#F4C542]/45 -translate-y-0.5 shadow-[3px_3px_0_#493323]'
                      : 'bg-[#FFF2D5] hover:bg-[#F4C542]/25'
                  }`}
                >
                  <span
                    className="inline-block h-2.5 w-full border border-[#493323]"
                    style={{ backgroundColor: mod.color }}
                  />
                  <p className="mt-1.5 text-xs font-bold text-[#493323]">{mod.title}</p>
                  {safeStationIdx === idx && (
                    <p className="mt-1 text-[11px] leading-snug text-[#493323]/90">
                      {mod.detail}
                    </p>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {exp.highlights.length > 0 && (
          <ul className="mt-4 space-y-2 text-sm text-[#493323]">
            {exp.highlights.map((bullet, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-0.5 font-bold text-[#36A852]" aria-hidden="true">
                  ▸
                </span>
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        )}

        {exp.toolsUsed.length > 0 && (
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
        )}
      </div>
    </div>
  );
}
