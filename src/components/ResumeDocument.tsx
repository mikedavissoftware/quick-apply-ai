import React from 'react';
import {
  MasterProfile,
  TailoredResumeData,
  TemplateStyle,
  DesignConfig,
} from '../types';
import { ACCENT_COLOR_OPTIONS, DEFAULT_DESIGN_CONFIG, getPhotoMaskClass } from '../utils/designTheme';
import { Mail, Phone, MapPin, Globe, Linkedin, Github } from 'lucide-react';

interface ResumeDocumentProps {
  id?: string;
  profile: MasterProfile;
  tailoredData?: TailoredResumeData | null;
  style?: TemplateStyle;
  designConfig?: DesignConfig;
  isEditing?: boolean;
  onUpdateTailoredData?: (data: TailoredResumeData) => void;
}

export const ResumeDocument: React.FC<ResumeDocumentProps> = ({
  id = 'resume-document-sheet',
  profile,
  tailoredData,
  designConfig = DEFAULT_DESIGN_CONFIG,
}) => {
  const p = profile.personalInfo;
  const cfg = designConfig;
  const displayTitle = tailoredData?.targetJobTitle || p.currentTitle;
  const displaySummary = tailoredData?.professionalSummary || profile.professionalSummary;
  const rawExperiences = tailoredData?.experiences || profile.experiences || [];
  // Build lookup of excluded companies/titles from master profile
  const excludedSet = new Set(
    (profile.experiences || [])
      .filter((e) => e.includedInResume === false)
      .map((e) => `${(e.company || '').trim().toLowerCase()}_${(e.title || '').trim().toLowerCase()}`)
  );
  const displayExperiences = rawExperiences.filter((e: any) => {
    if (e.includedInResume === false) return false;
    const key = `${(e.company || '').trim().toLowerCase()}_${(e.title || '').trim().toLowerCase()}`;
    return !excludedSet.has(key);
  });
  const displaySkills = tailoredData?.prioritizedSkills
    ? [
        { label: 'Core Competencies', list: tailoredData.prioritizedSkills.coreCompetencies },
        { label: 'Technologies & Tools', list: tailoredData.prioritizedSkills.technologiesAndTools },
        ...(tailoredData.prioritizedSkills.leadershipAndMethodologies?.length
          ? [{ label: 'Leadership & Methodologies', list: tailoredData.prioritizedSkills.leadershipAndMethodologies }]
          : []),
      ]
    : profile.skills.categories.map(cat => ({ label: cat.category, list: cat.items }));

  const displayProjects = tailoredData?.tailoredProjects || profile.projects;

  // Color config lookup
  const activeColor =
    ACCENT_COLOR_OPTIONS.find((c) => c.id === cfg.color) || ACCENT_COLOR_OPTIONS[0];

  // Font family class lookup
  const fontClass =
    cfg.font === 'merriweather'
      ? 'font-merriweather'
      : cfg.font === 'garamond'
      ? 'font-garamond'
      : cfg.font === 'jetbrains'
      ? 'font-jetbrains'
      : cfg.font === 'outfit'
      ? 'font-outfit'
      : 'font-inter';

  // Density spacing classes
  const sheetPadding =
    cfg.density === 'compact' ? 'p-8' : cfg.density === 'relaxed' ? 'p-12' : 'p-10';
  const sectionSpacing =
    cfg.density === 'compact' ? 'mb-3.5' : cfg.density === 'relaxed' ? 'mb-6' : 'mb-5';
  const experienceSpacing =
    cfg.density === 'compact' ? 'space-y-3' : cfg.density === 'relaxed' ? 'space-y-5' : 'space-y-4';

  // Heading class
  const sectionHeadingClass = `text-xs font-bold uppercase tracking-wider ${activeColor.textClass} border-b ${activeColor.borderClass}/30 pb-1 mb-2.5 pdf-section-heading`;

  // Avatar shape
  const photoShapeClass = getPhotoMaskClass(cfg.photoShape);
  const isEllipse = cfg.photoShape === 'ellipse';

  const formatLinkText = (link: string) => {
    return link.replace(/^(https?:\/\/)/i, '');
  };

  const shouldShowPhoto = (p.showPhoto ?? cfg.showPhoto) && !!p.photoUrl;

  // -------------------------------------------------------------
  // LAYOUT 1: MODERN SIDEBAR (Split 2-Column)
  // -------------------------------------------------------------
  if (cfg.layout === 'modern-sidebar') {
    return (
      <div
        id={id}
        className={`document-sheet mx-auto text-slate-900 bg-white select-text flex min-h-[1056px] ${fontClass}`}
        style={{ boxSizing: 'border-box' }}
      >
        {/* Left Sidebar */}
        <aside className="w-[32%] bg-slate-50 border-r border-slate-200 p-8 flex flex-col justify-between shrink-0">
          <div className="space-y-6">
            {/* Photo & Name */}
            <div className="text-center">
              {shouldShowPhoto && (
                <div className="flex justify-center mb-3">
                  <img
                    src={p.photoUrl}
                    alt={p.fullName}
                    className={`${
                      cfg.photoShape === 'ellipse' ? 'w-24 h-30' : 'w-24 h-24'
                    } object-cover border-2 ${activeColor.borderClass} shadow-xs ${photoShapeClass}`}
                  />
                </div>
              )}
              <h1 className={`text-xl font-bold tracking-tight ${activeColor.textClass}`}>
                {p.fullName || 'Candidate Name'}
              </h1>
              <p className="text-xs font-semibold text-slate-600 mt-1">
                {displayTitle}
              </p>
            </div>

            {/* Contact details */}
            <div className="space-y-2 text-xs text-slate-600 border-t border-slate-200 pt-4">
              <h3 className={`text-[11px] font-bold uppercase tracking-wider ${activeColor.textClass}`}>
                Contact
              </h3>
              {p.email && (
                <div className="flex items-center gap-1.5 break-all">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <a href={`mailto:${p.email}`} className="hover:text-blue-600 transition-colors">
                    {p.email}
                  </a>
                </div>
              )}
              {p.phone && (
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <a href={`tel:${p.phone.replace(/\D/g, '')}`} className="hover:text-blue-600 transition-colors">
                    {p.phone}
                  </a>
                </div>
              )}
              {p.city && p.state && (
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{p.city}, {p.state}</span>
                </div>
              )}
              {p.linkedin && (
                <div className="flex items-center gap-1.5 break-all">
                  <Linkedin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <a
                    href={p.linkedin.startsWith('http') ? p.linkedin : `https://${p.linkedin}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-blue-600 transition-colors"
                  >
                    {formatLinkText(p.linkedin)}
                  </a>
                </div>
              )}
              {p.github && (
                <div className="flex items-center gap-1.5 break-all">
                  <Github className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <a
                    href={p.github.startsWith('http') ? p.github : `https://${p.github}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-blue-600 transition-colors"
                  >
                    {formatLinkText(p.github)}
                  </a>
                </div>
              )}
              {p.portfolio && (
                <div className="flex items-center gap-1.5 break-all">
                  <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <a
                    href={p.portfolio.startsWith('http') ? p.portfolio : `https://${p.portfolio}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-blue-600 transition-colors"
                  >
                    {formatLinkText(p.portfolio)}
                  </a>
                </div>
              )}
            </div>

            {/* Skills in Sidebar */}
            <div className="space-y-3 border-t border-slate-200 pt-4 text-xs">
              <h3 className={`text-[11px] font-bold uppercase tracking-wider ${activeColor.textClass}`}>
                Key Competencies
              </h3>
              {displaySkills.map((grp, idx) => (
                <div key={idx} className="space-y-1">
                  <span className="font-semibold text-slate-800 text-[11px] block">
                    {grp.label}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {grp.list.map((skill, sIdx) => (
                      <span
                        key={sIdx}
                        className="text-[10px] text-slate-700 bg-white px-1.5 py-0.5 rounded border border-slate-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Education in Sidebar */}
            {profile.education && profile.education.length > 0 && (
              <div className="space-y-2 border-t border-slate-200 pt-4 text-xs">
                <h3 className={`text-[11px] font-bold uppercase tracking-wider ${activeColor.textClass}`}>
                  Education
                </h3>
                {profile.education.map((edu, idx) => (
                  <div key={idx} className="space-y-0.5">
                    <p className="font-bold text-slate-900 text-xs">
                      {edu.degree} in {edu.fieldOfStudy}
                    </p>
                    <p className="text-slate-600 text-[11px]">
                      {edu.institution} · {edu.graduationDate}
                    </p>
                    {edu.honorsOrGpa && (
                      <p className="text-slate-500 text-[10px] italic">
                        {edu.honorsOrGpa}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Right Main Content */}
        <main className={`flex-1 ${sheetPadding} flex flex-col justify-start overflow-hidden`}>
          {/* Professional Summary */}
          {displaySummary && (
            <section className={sectionSpacing}>
              <h2 className={sectionHeadingClass}>Professional Profile</h2>
              <p className="text-xs text-slate-700 leading-relaxed text-justify">
                {displaySummary}
              </p>
            </section>
          )}

          {/* Work Experience */}
          <section className={sectionSpacing}>
            <h2 className={sectionHeadingClass}>Professional Experience</h2>
            <div className={experienceSpacing}>
              {displayExperiences.map((exp, idx) => (
                <div key={idx} className="pdf-item-block text-xs">
                  <div className="flex justify-between items-baseline mb-0.5">
                    <div>
                      <span className="font-bold text-slate-900 text-xs">{exp.title}</span>
                      <span className="text-slate-400 mx-1.5">|</span>
                      <span className="font-semibold text-slate-700 text-xs">{exp.company}</span>
                    </div>
                    <div className="text-right text-slate-500 text-[11px]">
                      <span>{exp.startDate} – {exp.isCurrent ? 'Present' : exp.endDate}</span>
                      {(exp.location || exp.workMode) && (
                        <span className="ml-1.5 font-normal text-slate-400">
                          (
                          {exp.location && exp.workMode
                            ? `${exp.location} · ${exp.workMode}`
                            : exp.location || exp.workMode}
                          )
                        </span>
                      )}
                    </div>
                  </div>
                  <ul className="list-disc list-outside pl-4 space-y-1 text-slate-700 text-xs mt-1">
                    {exp.bullets.map((bullet, bIdx) => (
                      <li key={bIdx} className="leading-snug">
                        {bullet}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* Projects */}
          {displayProjects && displayProjects.length > 0 && (
            <section className={sectionSpacing}>
              <h2 className={sectionHeadingClass}>Featured Projects</h2>
              <div className="space-y-2 text-xs">
                {displayProjects.map((proj, pIdx) => (
                  <div key={pIdx} className="pdf-item-block">
                    <div className="flex justify-between items-baseline">
                      <span className="font-bold text-slate-900 text-xs">{proj.name}</span>
                      {proj.link && (
                        <a
                          href={proj.link.startsWith('http') ? proj.link : `https://${proj.link}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-700 hover:text-blue-900 hover:underline text-[11px] font-medium"
                        >
                          {proj.link}
                        </a>
                      )}
                    </div>
                    <ul className="list-disc list-inside text-slate-700 text-xs leading-snug mt-0.5 space-y-0.5">
                      {(proj.bullets || []).map((bullet, bIdx) => (
                        <li key={bIdx}>{bullet}</li>
                      ))}
                    </ul>
                    {proj.technologies && proj.technologies.length > 0 && (
                      <p className="text-slate-500 text-[11px] mt-0.5">
                        <span className="font-medium text-slate-600">Tech:</span>{' '}
                        {proj.technologies.join(', ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Certifications if available */}
          {profile.certifications && profile.certifications.length > 0 && (
            <section>
              <h2 className={sectionHeadingClass}>Certifications</h2>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {profile.certifications.map((cert, cIdx) => (
                  <div key={cIdx}>
                    <p className="font-semibold text-slate-800 text-xs">{cert.name}</p>
                    <p className="text-slate-500 text-[11px]">
                      {cert.issuer} {cert.year && `· ${cert.year}`}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
    );
  }

  // -------------------------------------------------------------
  // LAYOUT 2: EXECUTIVE TOP BANNER
  // -------------------------------------------------------------
  if (cfg.layout === 'executive-band') {
    return (
      <div
        id={id}
        className={`document-sheet mx-auto text-slate-900 bg-white select-text ${fontClass}`}
        style={{ boxSizing: 'border-box' }}
      >
        {/* Full-bleed Top Accent Header Band */}
        <header className={`${activeColor.headerBgClass} p-8`}>
          <div className="flex items-center gap-6">
            {shouldShowPhoto && (
              <img
                src={p.photoUrl}
                alt={p.fullName}
                className={`${
                  cfg.photoShape === 'ellipse' ? 'w-20 h-25' : 'w-20 h-20'
                } object-cover border-2 border-white/80 shadow-md ${photoShapeClass} shrink-0`}
              />
            )}
            <div className="flex-1">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                {p.fullName || 'Candidate Name'}
              </h1>
              <p className="text-sm font-medium text-white/90 mt-0.5 tracking-wide">
                {displayTitle}
              </p>

              {/* White contrast contact line */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/80 mt-2.5">
                {p.email && <span>{p.email}</span>}
                {p.phone && <span>· {p.phone}</span>}
                {p.city && p.state && <span>· {p.city}, {p.state}</span>}
                {p.linkedin && <span>· {p.linkedin}</span>}
                {p.portfolio && <span>· {p.portfolio}</span>}
              </div>
            </div>
          </div>
        </header>

        {/* Body content */}
        <div className={sheetPadding}>
          {/* Summary */}
          {displaySummary && (
            <section className={sectionSpacing}>
              <h2 className={sectionHeadingClass}>Executive Summary</h2>
              <p className="text-xs text-slate-700 leading-relaxed text-justify">
                {displaySummary}
              </p>
            </section>
          )}

          {/* Skills */}
          <section className={sectionSpacing}>
            <h2 className={sectionHeadingClass}>Core Competencies & Stack</h2>
            <div className="grid grid-cols-1 gap-1 text-xs">
              {displaySkills.map((grp, idx) => (
                <div key={idx} className="flex flex-wrap items-baseline gap-1.5">
                  <span className="font-semibold text-slate-800 min-w-32 text-xs">
                    {grp.label}:
                  </span>
                  <span className="text-slate-700 text-xs flex-1">
                    {grp.list.join(' · ')}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Experience */}
          <section className={sectionSpacing}>
            <h2 className={sectionHeadingClass}>Leadership & Career History</h2>
            <div className={experienceSpacing}>
              {displayExperiences.map((exp, idx) => (
                <div key={idx} className="pdf-item-block text-xs">
                  <div className="flex justify-between items-baseline mb-0.5">
                    <div>
                      <span className="font-bold text-slate-900 text-xs">{exp.title}</span>
                      <span className="text-slate-500 mx-1.5">|</span>
                      <span className="font-semibold text-slate-800 text-xs">{exp.company}</span>
                    </div>
                    <div className="text-right text-slate-500 text-xs">
                      <span>{exp.startDate} – {exp.isCurrent ? 'Present' : exp.endDate}</span>
                      {(exp.location || exp.workMode) && (
                        <span className="ml-2 font-normal text-slate-400">
                          (
                          {exp.location && exp.workMode
                            ? `${exp.location} · ${exp.workMode}`
                            : exp.location || exp.workMode}
                          )
                        </span>
                      )}
                    </div>
                  </div>
                  <ul className="list-disc list-outside pl-4 space-y-1 text-slate-700 text-xs mt-1">
                    {exp.bullets.map((bullet, bIdx) => (
                      <li key={bIdx} className="leading-snug">
                        {bullet}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* Education & Certs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {profile.education && profile.education.length > 0 && (
              <section>
                <h2 className={sectionHeadingClass}>Education</h2>
                <div className="space-y-1 text-xs">
                  {profile.education.map((edu, eIdx) => (
                    <div key={eIdx} className="pdf-item-block">
                      <p className="font-bold text-slate-900 text-xs">
                        {edu.degree} in {edu.fieldOfStudy}
                      </p>
                      <p className="text-slate-700 text-xs">
                        {edu.institution} <span className="text-slate-400">· {edu.graduationDate}</span>
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {profile.certifications && profile.certifications.length > 0 && (
              <section>
                <h2 className={sectionHeadingClass}>Certifications</h2>
                <div className="space-y-1 text-xs">
                  {profile.certifications.map((cert, cIdx) => (
                    <div key={cIdx} className="pdf-item-block">
                      <p className="font-semibold text-slate-800 text-xs">{cert.name}</p>
                      <p className="text-slate-500 text-xs">
                        {cert.issuer} {cert.year && `· ${cert.year}`}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // LAYOUT 3: MINIMALIST CLEAN GRID / ATS-FIRST
  // -------------------------------------------------------------
  if (cfg.layout === 'minimal-grid') {
    return (
      <div
        id={id}
        className={`document-sheet mx-auto ${sheetPadding} text-slate-900 bg-white select-text leading-tight ${fontClass}`}
        style={{ boxSizing: 'border-box' }}
      >
        {/* Minimal Header */}
        <header className="border-b-2 border-slate-900 pb-3 mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold uppercase tracking-widest text-slate-900">
              {p.fullName || 'Candidate Name'}
            </h1>
            <p className="text-xs font-mono text-slate-600 mt-0.5 tracking-wider uppercase">
              {displayTitle}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 mt-1 font-mono">
              {p.email && <span>{p.email}</span>}
              {p.phone && <span>/ {p.phone}</span>}
              {p.city && <span>/ {p.city}, {p.state}</span>}
              {p.linkedin && <span>/ {p.linkedin}</span>}
            </div>
          </div>

          {shouldShowPhoto && (
            <img
              src={p.photoUrl}
              alt={p.fullName}
              className={`${
                cfg.photoShape === 'ellipse' ? 'w-16 h-20' : 'w-16 h-16'
              } object-cover border border-slate-900 ${photoShapeClass}`}
            />
          )}
        </header>

        {/* Professional Summary */}
        {displaySummary && (
          <section className="mb-4">
            <h2 className="text-[11px] font-mono uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-0.5 mb-1.5">
              Profile
            </h2>
            <p className="text-xs text-slate-800 leading-normal">
              {displaySummary}
            </p>
          </section>
        )}

        {/* Skills */}
        <section className="mb-4">
          <h2 className="text-[11px] font-mono uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-0.5 mb-1.5">
            Technical Stack & Core Tools
          </h2>
          <div className="space-y-0.5 text-xs font-mono">
            {displaySkills.map((grp, idx) => (
              <div key={idx} className="flex">
                <span className="font-bold text-slate-800 w-32 shrink-0">{grp.label}:</span>
                <span className="text-slate-700 flex-1">{grp.list.join(', ')}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Experience */}
        <section className="mb-4">
          <h2 className="text-[11px] font-mono uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-0.5 mb-1.5 pdf-section-heading">
            Experience History
          </h2>
          <div className="space-y-3">
            {displayExperiences.map((exp, idx) => (
              <div key={idx} className="pdf-item-block text-xs">
                <div className="flex justify-between items-baseline mb-0.5 font-mono">
                  <span className="font-bold text-slate-900">{exp.title} // {exp.company}</span>
                  <span className="text-slate-500 text-[11px]">
                    {exp.startDate} – {exp.isCurrent ? 'Present' : exp.endDate}
                    {(exp.location || exp.workMode) && ` [${exp.location || ''}${exp.workMode ? ` · ${exp.workMode}` : ''}]`}
                  </span>
                </div>
                <ul className="list-disc list-outside pl-4 space-y-0.5 text-slate-700 text-xs">
                  {exp.bullets.map((bullet, bIdx) => (
                    <li key={bIdx} className="leading-snug">{bullet}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Education & Certs */}
        <div className="grid grid-cols-2 gap-4">
          {profile.education && profile.education.length > 0 && (
            <section>
              <h2 className="text-[11px] font-mono uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-0.5 mb-1.5">
                Education
              </h2>
              <div className="space-y-1 text-xs">
                {profile.education.map((edu, eIdx) => (
                  <div key={eIdx} className="pdf-item-block">
                    <p className="font-bold text-slate-900">{edu.degree} in {edu.fieldOfStudy}</p>
                    <p className="text-slate-600">{edu.institution} ({edu.graduationDate})</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {profile.certifications && profile.certifications.length > 0 && (
            <section>
              <h2 className="text-[11px] font-mono uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-0.5 mb-1.5">
                Certifications
              </h2>
              <div className="space-y-1 text-xs">
                {profile.certifications.map((cert, cIdx) => (
                  <div key={cIdx}>
                    <p className="font-semibold text-slate-900">{cert.name}</p>
                    <p className="text-slate-600">{cert.issuer} {cert.year && `(${cert.year})`}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // DEFAULT LAYOUT: CLASSIC SINGLE-COLUMN
  // -------------------------------------------------------------
  return (
    <div
      id={id}
      className={`document-sheet mx-auto ${sheetPadding} text-slate-900 leading-relaxed text-sm bg-white select-text ${fontClass}`}
      style={{ boxSizing: 'border-box' }}
    >
      {/* Header / Contact Area with Optional Photo */}
      <header className="border-b border-slate-200 pb-5 mb-5">
        <div className="flex items-center justify-between gap-6">
          <div className="flex-1">
            <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight ${activeColor.textClass}`}>
              {p.fullName || 'Candidate Name'}
            </h1>
            <p className="text-sm font-semibold text-slate-600 mt-0.5 tracking-wide">
              {displayTitle}
            </p>

            {/* Contact Links & Meta */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mt-2.5">
              {p.email && (
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3 h-3 text-slate-400" />
                  {p.email}
                </span>
              )}
              {p.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3 h-3 text-slate-400" />
                  {p.phone}
                </span>
              )}
              {p.city && p.state && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-slate-400" />
                  {p.city}, {p.state}
                </span>
              )}
              {p.linkedin && (
                <span className="inline-flex items-center gap-1">
                  <Linkedin className="w-3 h-3 text-slate-400" />
                  {p.linkedin}
                </span>
              )}
              {p.github && (
                <span className="inline-flex items-center gap-1">
                  <Github className="w-3 h-3 text-slate-400" />
                  {p.github}
                </span>
              )}
              {p.portfolio && (
                <span className="inline-flex items-center gap-1">
                  <Globe className="w-3 h-3 text-slate-400" />
                  {p.portfolio}
                </span>
              )}
            </div>
          </div>

          {/* Profile Picture */}
          {shouldShowPhoto && (
            <div className="shrink-0">
              <img
                src={p.photoUrl}
                alt={p.fullName}
                className={`${
                  cfg.photoShape === 'ellipse' ? 'w-20 h-25' : 'w-20 h-20'
                } object-cover border-2 ${activeColor.borderClass} shadow-xs ${photoShapeClass}`}
              />
            </div>
          )}
        </div>
      </header>

      {/* Professional Summary */}
      {displaySummary && (
        <section className={sectionSpacing}>
          <h2 className={sectionHeadingClass}>Professional Summary</h2>
          <p className="text-xs text-slate-700 leading-normal text-justify">
            {displaySummary}
          </p>
        </section>
      )}

      {/* Skills Section */}
      <section className={sectionSpacing}>
        <h2 className={sectionHeadingClass}>Core Skills & Technologies</h2>
        <div className="grid grid-cols-1 gap-1 text-xs">
          {displaySkills.map((grp, idx) => (
            <div key={idx} className="flex flex-wrap items-baseline gap-1.5">
              <span className="font-semibold text-slate-800 min-w-32 text-xs">
                {grp.label}:
              </span>
              <span className="text-slate-700 text-xs flex-1">
                {grp.list.join(' · ')}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Experience Section */}
      <section className={sectionSpacing}>
        <h2 className={sectionHeadingClass}>Professional Experience</h2>
        <div className={experienceSpacing}>
          {displayExperiences.map((exp, idx) => (
            <div key={idx} className="pdf-item-block text-xs">
              <div className="flex justify-between items-baseline mb-0.5">
                <div>
                  <span className="font-bold text-slate-900 text-xs">{exp.title}</span>
                  <span className="text-slate-500 mx-1.5">|</span>
                  <span className="font-semibold text-slate-800 text-xs">{exp.company}</span>
                </div>
                <div className="text-right text-slate-500 text-xs">
                  <span>{exp.startDate} – {exp.isCurrent ? 'Present' : exp.endDate}</span>
                  {(exp.location || exp.workMode) && (
                    <span className="ml-2 font-normal text-slate-400">
                      (
                      {exp.location && exp.workMode
                        ? `${exp.location} · ${exp.workMode}`
                        : exp.location || exp.workMode}
                      )
                    </span>
                  )}
                </div>
              </div>
              <ul className="list-disc list-outside pl-4 space-y-1 text-slate-700 text-xs mt-1">
                {exp.bullets.map((bullet, bIdx) => (
                  <li key={bIdx} className="leading-snug">
                    {bullet}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Projects */}
      {displayProjects && displayProjects.length > 0 && (
        <section className={sectionSpacing}>
          <h2 className={sectionHeadingClass}>Key Projects & Systems</h2>
          <div className="space-y-2 text-xs">
            {displayProjects.map((proj, pIdx) => (
              <div key={pIdx} className="pdf-item-block">
                <div className="flex justify-between items-baseline">
                  <span className="font-bold text-slate-900 text-xs">{proj.name}</span>
                  {proj.link && (
                    <a
                      href={proj.link.startsWith('http') ? proj.link : `https://${proj.link}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-700 hover:text-blue-900 hover:underline text-[11px] font-medium"
                    >
                      {proj.link}
                    </a>
                  )}
                </div>
                <ul className="list-disc list-inside text-slate-700 text-xs leading-snug mt-0.5 space-y-0.5">
                  {(proj.bullets || []).map((bullet, bIdx) => (
                    <li key={bIdx}>{bullet}</li>
                  ))}
                </ul>
                {proj.technologies && proj.technologies.length > 0 && (
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    <span className="font-medium text-slate-600">Technologies:</span>{' '}
                    {proj.technologies.join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Education & Certifications */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {profile.education && profile.education.length > 0 && (
          <section>
            <h2 className={sectionHeadingClass}>Education</h2>
            <div className="space-y-1 text-xs">
              {profile.education.map((edu, eIdx) => (
                <div key={eIdx} className="pdf-item-block">
                  <p className="font-bold text-slate-900 text-xs">
                    {edu.degree} in {edu.fieldOfStudy}
                  </p>
                  <p className="text-slate-700 text-xs">
                    {edu.institution} <span className="text-slate-400">· {edu.graduationDate}</span>
                  </p>
                  {edu.honorsOrGpa && (
                    <p className="text-slate-500 text-[11px] italic">{edu.honorsOrGpa}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {profile.certifications && profile.certifications.length > 0 && (
          <section>
            <h2 className={sectionHeadingClass}>Certifications</h2>
            <div className="space-y-1 text-xs">
              {profile.certifications.map((cert, cIdx) => (
                <div key={cIdx} className="pdf-item-block">
                  <p className="font-semibold text-slate-800 text-xs">{cert.name}</p>
                  <p className="text-slate-500 text-xs">
                    {cert.issuer} {cert.year && `· ${cert.year}`}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
