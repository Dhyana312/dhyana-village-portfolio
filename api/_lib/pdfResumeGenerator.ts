import PDFDocument from 'pdfkit';
import type { PortfolioContentPayload } from '../../src/types/portfolio.ts';
import { filterResumePortfolio } from './portfolioRepository.ts';

/**
 * Sanitizes characters outside WinAnsi (CP-1252) so built-in PDF Helvetica renders cleanly
 * while preserving selectable text and standard punctuation (en-dash, bullets, accented chars).
 */
export function toPdfSafeText(input: string): string {
  const normalized = input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/[\u2192]/g, '->');

  let out = '';
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    if (
      code === 9 ||
      code === 10 ||
      code === 13 ||
      (code >= 32 && code <= 126) ||
      (code >= 160 && code <= 255) ||
      code === 0x2013 ||
      code === 0x2014 ||
      code === 0x2022
    ) {
      out += normalized[i];
    }
  }
  return out.trim();
}

/**
 * Generates an ATS-friendly selectable-text PDF matching Dhyana Dave's uploaded reference resume:
 * centered bold name + contact/link header, uppercase section headings with full-width rules,
 * two-column title/date rows, italic subheadings, and clean hanging bullets.
 * Fits cleanly onto 1 page for standard content and flows onto additional pages gracefully if needed.
 */
export async function generateResumePdfBuffer(
  rawPayload: PortfolioContentPayload
): Promise<Buffer> {
  const data = filterResumePortfolio(rawPayload);
  const { profile } = data;

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'LETTER',
      margins: { top: 28, bottom: 26, left: 38, right: 38 },
      info: {
        Title: `${toPdfSafeText(profile.ownerName)} - Resume`,
        Author: toPdfSafeText(profile.ownerName),
        Subject: 'Professional Resume',
        Keywords: 'Resume, Portfolio, ATS',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const left = doc.page.margins.left;
    const right = doc.page.width - doc.page.margins.right;
    const contentWidth = right - left;
    const bottomLimit = doc.page.height - doc.page.margins.bottom;

    const DARK = '#111111';
    const MUTED = '#222222';
    const RULE = '#333333';

    const ensureSpace = (neededHeight: number) => {
      if (doc.y + neededHeight > bottomLimit) {
        doc.addPage();
      }
    };

    const drawSectionHeader = (title: string) => {
      ensureSpace(26);
      doc.y += 5;
      doc
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .fillColor(DARK)
        .text(title.toUpperCase(), left, doc.y, { width: contentWidth });
      const ruleY = doc.y + 1.5;
      doc
        .moveTo(left, ruleY)
        .lineTo(right, ruleY)
        .lineWidth(0.75)
        .strokeColor(RULE)
        .stroke();
      doc.y = ruleY + 5;
    };

    const drawTwoColRow = (
      leftText: string,
      rightText: string,
      options: {
        font: 'Helvetica-Bold' | 'Helvetica' | 'Helvetica-Oblique';
        fontSize: number;
        rightFont?: 'Helvetica-Bold' | 'Helvetica' | 'Helvetica-Oblique';
      }
    ) => {
      const safeLeft = toPdfSafeText(leftText);
      const safeRight = toPdfSafeText(rightText);
      const rowHeight = options.fontSize + 2.5;
      ensureSpace(rowHeight);

      const startY = doc.y;
      const rightWidth = safeRight ? Math.min(185, doc.widthOfString(safeRight) + 12) : 0;
      const leftWidth = contentWidth - rightWidth - (safeRight ? 8 : 0);

      doc
        .font(options.font)
        .fontSize(options.fontSize)
        .fillColor(DARK)
        .text(safeLeft, left, startY, { width: Math.max(120, leftWidth) });

      const afterLeftY = doc.y;

      if (safeRight) {
        doc
          .font(options.rightFont ?? 'Helvetica')
          .fontSize(options.fontSize)
          .fillColor(MUTED)
          .text(safeRight, right - rightWidth, startY, {
            width: rightWidth,
            align: 'right',
          });
      }

      doc.y = Math.max(afterLeftY, doc.y);
    };

    const drawBullet = (text: string) => {
      const safe = toPdfSafeText(text);
      if (!safe) return;
      doc.font('Helvetica').fontSize(8.9);
      const textWidth = contentWidth - 18;
      const measuredH = doc.heightOfString(safe, { width: textWidth, lineGap: 1.1 });
      ensureSpace(measuredH + 3);
      const startY = doc.y;
      doc.fillColor(DARK).text('•', left + 8, startY, { lineBreak: false });
      doc.text(safe, left + 18, startY, {
        width: textWidth,
        lineGap: 1.1,
      });
      doc.y += 1.2;
    };

    // --- HEADER (Centered Name, Contact Info, Clickable Social Links) ---
    doc
      .font('Helvetica-Bold')
      .fontSize(20)
      .fillColor(DARK)
      .text(toPdfSafeText(profile.ownerName), left, doc.y, {
        width: contentWidth,
        align: 'center',
      });

    doc.y += 1;
    const contactParts = [profile.locationLabel, profile.email, profile.phone]
      .map(toPdfSafeText)
      .filter(Boolean);
    if (contactParts.length > 0) {
      doc
        .font('Helvetica')
        .fontSize(9.2)
        .fillColor(MUTED)
        .text(contactParts.join(' | '), left, doc.y, {
          width: contentWidth,
          align: 'center',
        });
    }

    const socialLinks: Array<{ label: string; url: string }> = [];
    if (profile.linkedinUrl.trim()) {
      socialLinks.push({ label: 'LinkedIn', url: profile.linkedinUrl.trim() });
    }
    if (profile.githubUrl.trim()) {
      socialLinks.push({ label: 'GitHub', url: profile.githubUrl.trim() });
    }

    if (socialLinks.length > 0) {
      doc.y += 1;
      doc.font('Helvetica').fontSize(9.2).fillColor(MUTED);
      const sep = ' | ';
      const totalWidth =
        socialLinks.reduce((sum, item) => sum + doc.widthOfString(item.label), 0) +
        (socialLinks.length > 1 ? doc.widthOfString(sep) * (socialLinks.length - 1) : 0);
      let cursorX = left + (contentWidth - totalWidth) / 2;
      const linkY = doc.y;

      socialLinks.forEach((item, idx) => {
        if (idx > 0) {
          doc.fillColor(MUTED).text(sep, cursorX, linkY, { lineBreak: false });
          cursorX += doc.widthOfString(sep);
        }
        const labelW = doc.widthOfString(item.label);
        doc
          .fillColor(MUTED)
          .text(item.label, cursorX, linkY, {
            lineBreak: false,
            link: item.url,
          });
        cursorX += labelW;
      });
      doc.y = linkY + 12;
    }

    // --- PROFESSIONAL SUMMARY ---
    if (profile.professionalSummary.trim()) {
      drawSectionHeader('Professional Summary');
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor(DARK)
        .text(toPdfSafeText(profile.professionalSummary), left, doc.y, {
          width: contentWidth,
          lineGap: 1.4,
        });
      doc.y += 2;
    }

    // --- TECHNICAL SKILLS ---
    if (data.skillCategories.length > 0) {
      drawSectionHeader('Technical Skills');
      for (const cat of data.skillCategories) {
        if (cat.items.length === 0) continue;
        const label = `${toPdfSafeText(cat.resumeLabel || cat.name)}: `;
        const list = toPdfSafeText(cat.items.join(', '));
        doc.font('Helvetica-Bold').fontSize(8.9);
        const h = doc.heightOfString(label + list, { width: contentWidth - 4, lineGap: 1.2 });
        ensureSpace(h + 3);
        doc
          .font('Helvetica-Bold')
          .fontSize(8.9)
          .fillColor(DARK)
          .text(label, left + 4, doc.y, {
            width: contentWidth - 4,
            continued: true,
            lineGap: 1.2,
          })
          .font('Helvetica')
          .text(list, { lineGap: 1.2 });
        doc.y += 2.2;
      }
    }

    // --- EXPERIENCE ---
    if (data.experiences.length > 0) {
      drawSectionHeader('Experience');
      data.experiences.forEach((exp, expIdx) => {
        if (expIdx > 0) doc.y += 4;
        const periodText = exp.resumePeriod || exp.period;
        const companyText = exp.resumeCompany || exp.company;
        const locationText = exp.resumeLocation || exp.location;
        drawTwoColRow(exp.role, periodText, {
          font: 'Helvetica-Bold',
          fontSize: 9.4,
          rightFont: 'Helvetica',
        });
        if (companyText || locationText) {
          drawTwoColRow(companyText, locationText, {
            font: 'Helvetica-Oblique',
            fontSize: 9,
            rightFont: 'Helvetica-Oblique',
          });
        }
        doc.y += 1.5;
        const bullets = exp.highlights.length > 0 ? exp.highlights : exp.description ? [exp.description] : [];
        for (const bullet of bullets) {
          drawBullet(bullet);
        }
      });
    }

    // --- PROJECTS ---
    if (data.projects.length > 0) {
      drawSectionHeader('Projects');
      data.projects.forEach((proj, projIdx) => {
        if (projIdx > 0) doc.y += 3.5;
        drawTwoColRow(proj.title, proj.timeline, {
          font: 'Helvetica-Bold',
          fontSize: 9.4,
          rightFont: 'Helvetica',
        });
        doc.y += 1;
        const bullets = proj.bullets.length > 0 ? proj.bullets : proj.summary ? [proj.summary] : [];
        for (const bullet of bullets) {
          drawBullet(bullet);
        }
      });
    }

    // --- EDUCATION ---
    if (data.education.length > 0) {
      drawSectionHeader('Education');
      data.education.forEach((edu, eduIdx) => {
        if (eduIdx > 0) doc.y += 4;
        drawTwoColRow(edu.resumeInstitution || edu.institution, edu.location, {
          font: 'Helvetica-Bold',
          fontSize: 9.4,
          rightFont: 'Helvetica',
        });
        const gradLabel = edu.expectedGraduation
          ? `Expected Graduation: ${edu.expectedGraduation}`
          : '';
        drawTwoColRow(edu.degree, gradLabel, {
          font: 'Helvetica-Oblique',
          fontSize: 9,
          rightFont: 'Helvetica-Oblique',
        });
        if (edu.cgpa) {
          ensureSpace(13);
          doc
            .font('Helvetica-Oblique')
            .fontSize(9)
            .fillColor(DARK)
            .text(`CGPA: ${toPdfSafeText(edu.cgpa)}`, left, doc.y, {
              width: contentWidth,
            });
        }
      });
    }

    // --- CERTIFICATIONS ---
    if (data.certifications.length > 0) {
      drawSectionHeader('Certifications');
      for (const cert of data.certifications) {
        ensureSpace(14);
        doc
          .font('Helvetica-Bold')
          .fontSize(9)
          .fillColor(DARK)
          .text(toPdfSafeText(cert.title), left, doc.y, {
            width: contentWidth,
          });
        doc.y += 2;
      }
    }

    // --- VOLUNTEERING ---
    if (data.volunteering.length > 0) {
      drawSectionHeader('Volunteering');
      data.volunteering.forEach((vol, volIdx) => {
        if (volIdx > 0) doc.y += 4;
        drawTwoColRow(vol.role, vol.period, {
          font: 'Helvetica-Bold',
          fontSize: 9.4,
          rightFont: 'Helvetica',
        });
        if (vol.organization || vol.location) {
          drawTwoColRow(vol.organization, vol.location, {
            font: 'Helvetica-Oblique',
            fontSize: 9,
            rightFont: 'Helvetica-Oblique',
          });
        }
      });
    }

    doc.end();
  });
}
