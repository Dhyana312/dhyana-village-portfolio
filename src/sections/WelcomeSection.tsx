import type { ProfileSettingsRecord } from '../types/portfolio';

export function WelcomeSection({ profile }: { profile: ProfileSettingsRecord }) {
  return (
    <div className="space-y-4">
      <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[3px_3px_0_#493323]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-pixel-label text-[8px] text-[#F47745]">
              VILLAGE HERO
            </span>
            <h3 className="mt-1 font-editorial text-2xl font-bold text-[#493323]">
              {profile.ownerName}
            </h3>
          </div>
          <span className="border-2 border-[#493323] bg-[#F4C542] px-2.5 py-1 font-pixel-label text-[7px] text-[#493323]">
            {profile.roleBadge}
          </span>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#493323] sm:text-base">
          {profile.professionalSummary}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="border-2 border-[#493323] bg-[#55B9D5]/25 p-3">
          <p className="font-pixel-label text-[8px] text-[#493323]">ANALYTICS</p>
          <p className="mt-1 text-xs font-semibold text-[#493323]">
            {profile.analyticsBadge}
          </p>
        </div>
        <div className="border-2 border-[#493323] bg-[#F4C542]/30 p-3">
          <p className="font-pixel-label text-[8px] text-[#493323]">FOCUS</p>
          <p className="mt-1 text-xs font-semibold text-[#493323]">
            {profile.focusBadge}
          </p>
        </div>
        <div className="border-2 border-[#493323] bg-[#E96B9A]/25 p-3">
          <p className="font-pixel-label text-[8px] text-[#493323]">HOME BASE</p>
          <p className="mt-1 text-xs font-semibold text-[#493323]">
            {profile.homeBaseBadge}
          </p>
        </div>
      </div>
    </div>
  );
}
