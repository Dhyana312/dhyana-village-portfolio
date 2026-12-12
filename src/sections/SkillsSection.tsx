import { useState } from 'react';
import { motion } from 'framer-motion';
import type { SkillCategoryRecord } from '../types/portfolio';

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

export function SkillsSection({ categories }: { categories: SkillCategoryRecord[] }) {
  const [activeCat, setActiveCat] = useState<string>('all');

  const resolvedCat =
    activeCat === 'all' || categories.some((c) => c.id === activeCat)
      ? activeCat
      : 'all';

  const visibleCategories =
    resolvedCat === 'all'
      ? categories
      : categories.filter((c) => c.id === resolvedCat);

  const totalSkills = categories.reduce((sum, c) => sum + c.items.length, 0);

  if (categories.length === 0) {
    return (
      <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 text-sm text-[#8B542F]">
        No published skill categories yet. Add published rows to <code className="font-bold">skill_categories</code> in Supabase.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setActiveCat('all')}
          className={`border-2 border-[#493323] px-2.5 py-1 font-pixel-label text-[7px] transition-colors cursor-pointer ${
            resolvedCat === 'all'
              ? 'bg-[#36A852] text-[#FFF2D5]'
              : 'bg-[#FFFDF7] text-[#493323] hover:bg-[#F4C542]/45'
          }`}
        >
          ALL PLANTS ({totalSkills})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCat(cat.id)}
            className={`border-2 border-[#493323] px-2.5 py-1 font-pixel-label text-[7px] transition-colors cursor-pointer ${
              resolvedCat === cat.id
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
