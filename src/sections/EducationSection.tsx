import {
  Award,
  CheckCircle2,
  GraduationCap,
  HeartHandshake,
  Sparkles,
} from 'lucide-react';
import type {
  CertificationRecord,
  EducationRecord,
  VolunteeringRecord,
} from '../types/portfolio';

export function EducationSection({
  education,
  certifications,
  volunteering,
}: {
  education: EducationRecord[];
  certifications: CertificationRecord[];
  volunteering: VolunteeringRecord[];
}) {
  return (
    <div className="space-y-4">
      {education.map((edu) => (
        <div
          key={edu.id}
          className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[3px_3px_0_#493323]"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 font-pixel-label text-[8px] text-[#9463C7]">
                <GraduationCap className="h-4 w-4" />
                UNIVERSITY
              </span>
              <h3 className="mt-1 font-editorial text-xl font-bold text-[#493323]">
                {edu.institution}
              </h3>
              <p className="mt-0.5 text-sm font-semibold text-[#493323]">
                {edu.degree}
              </p>
            </div>

            <div className="flex flex-col items-start gap-1 sm:items-end">
              {edu.expectedGraduation && (
                <span className="border-2 border-[#493323] bg-[#9463C7] px-2.5 py-1 font-pixel-label text-[7px] text-[#FFF2D5]">
                  CLASS OF {edu.expectedGraduation}
                </span>
              )}
              {edu.cgpa && (
                <span className="border-2 border-[#493323] bg-[#F4C542] px-2.5 py-0.5 font-pixel-label text-[8px] text-[#493323]">
                  CGPA: {edu.cgpa}
                </span>
              )}
            </div>
          </div>
        </div>
      ))}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[3px_3px_0_#493323]">
          <p className="mb-2 flex items-center gap-1.5 font-pixel-label text-[8px] text-[#8B542F]">
            <Award className="h-3.5 w-3.5 text-[#F47745]" />
            CERTIFICATIONS
          </p>
          <ul className="space-y-2 text-sm text-[#493323]">
            {certifications.map((cert) => (
              <li key={cert.id} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#36A852]" />
                {cert.credentialUrl ? (
                  <a
                    href={cert.credentialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium underline decoration-[#8B542F]/50 hover:text-[#21833C]"
                  >
                    {cert.title}
                  </a>
                ) : (
                  <span className="font-medium">{cert.title}</span>
                )}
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
            {volunteering.map((vol) => {
              const label =
                vol.description ||
                [vol.role, vol.organization, vol.period].filter(Boolean).join(' – ');
              return (
                <li key={vol.id} className="flex items-start gap-2">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#F4C542]" />
                  <span className="font-medium">{label}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
