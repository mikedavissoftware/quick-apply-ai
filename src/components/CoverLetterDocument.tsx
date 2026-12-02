import React from 'react';
import {
  MasterProfile,
  TailoredCoverLetterData,
  TemplateStyle,
  DesignConfig,
} from '../types';
import { ACCENT_COLOR_OPTIONS, DEFAULT_DESIGN_CONFIG } from '../utils/designTheme';
import { Mail, Phone, MapPin, Globe } from 'lucide-react';

interface CoverLetterDocumentProps {
  id?: string;
  profile: MasterProfile;
  coverLetterData: TailoredCoverLetterData;
  style?: TemplateStyle;
  designConfig?: DesignConfig;
  isEditing?: boolean;
}

export const CoverLetterDocument: React.FC<CoverLetterDocumentProps> = ({
  id = 'cover-letter-document-sheet',
  profile,
  coverLetterData,
  designConfig = DEFAULT_DESIGN_CONFIG,
}) => {
  const p = profile.personalInfo;
  const c = coverLetterData;
  const cfg = designConfig;

  // Color config lookup
  const activeColor =
    ACCENT_COLOR_OPTIONS.find((col) => col.id === cfg.color) || ACCENT_COLOR_OPTIONS[0];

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

  // Photo shape
  const photoShapeClass =
    cfg.photoShape === 'circle'
      ? 'rounded-full'
      : cfg.photoShape === 'rounded'
      ? 'rounded-xl'
      : 'rounded-none';

  const shouldShowPhoto = (p.showPhoto ?? cfg.showPhoto) && !!p.photoUrl;

  const formatLinkText = (link: string) => {
    return link.replace(/^(https?:\/\/)/i, '');
  };

  return (
    <div
      id={id}
      className={`document-sheet mx-auto p-12 text-slate-900 leading-relaxed text-sm bg-white select-text ${fontClass}`}
      style={{ boxSizing: 'border-box' }}
    >
      {/* Header Letterhead */}
      <header className={`border-b pb-5 mb-8 ${activeColor.borderClass}/30`}>
        <div className="flex items-center justify-between gap-6">
          <div className="flex-1">
            <h1 className={`text-2xl font-bold tracking-tight ${activeColor.textClass}`}>
              {p.fullName || 'Candidate Name'}
            </h1>
            <p className="text-xs font-semibold text-slate-600 mt-0.5">
              {p.currentTitle}
            </p>

            {/* Contact info row */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mt-2">
              {p.email && (
                <a href={`mailto:${p.email}`} className="inline-flex items-center gap-1 hover:text-blue-600 transition-colors">
                  <Mail className="w-3 h-3 text-slate-400" />
                  {p.email}
                </a>
              )}
              {p.phone && (
                <a href={`tel:${p.phone.replace(/\D/g, '')}`} className="inline-flex items-center gap-1 hover:text-blue-600 transition-colors">
                  <Phone className="w-3 h-3 text-slate-400" />
                  {p.phone}
                </a>
              )}
              {p.city && p.state && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-slate-400" />
                  {p.city}, {p.state}
                </span>
              )}
              {p.portfolio && (
                <a
                  href={p.portfolio.startsWith('http') ? p.portfolio : `https://${p.portfolio}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-blue-600 transition-colors"
                >
                  <Globe className="w-3 h-3 text-slate-400" />
                  {formatLinkText(p.portfolio)}
                </a>
              )}
            </div>
          </div>

          {/* Profile Picture */}
          {shouldShowPhoto && (
            <div className="shrink-0">
              <img
                src={p.photoUrl}
                alt={p.fullName}
                className={`w-16 h-16 object-cover border-2 ${activeColor.borderClass} shadow-xs ${photoShapeClass}`}
              />
            </div>
          )}
        </div>
      </header>

      {/* Date */}
      <div className="text-xs text-slate-500 mb-6 font-medium">
        {c.date || new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
      </div>

      {/* Recipient block */}
      <div className="text-xs text-slate-800 mb-6 leading-snug">
        <p className="font-semibold text-slate-900">{c.recipient || 'Hiring Team'}</p>
        <p className="font-medium text-slate-700">{c.companyName || 'Company'}</p>
        {c.companyAddressOrLocation && (
          <p className="text-slate-500">{c.companyAddressOrLocation}</p>
        )}
      </div>

      {/* Subject Line (if provided) */}
      {c.subjectLine && (
        <div className={`text-xs font-bold ${activeColor.textClass} mb-5`}>
          RE: {c.subjectLine}
        </div>
      )}

      {/* Salutation */}
      <div className="text-xs font-semibold text-slate-900 mb-4">
        {c.salutation || `Dear Hiring Team at ${c.companyName},`}
      </div>

      {/* Opening Paragraph */}
      <div className="text-xs text-slate-700 mb-4 leading-relaxed text-justify">
        {c.openingParagraph}
      </div>

      {/* Body Paragraphs */}
      {c.bodyParagraphs && c.bodyParagraphs.map((para, idx) => (
        <div key={idx} className="text-xs text-slate-700 mb-4 leading-relaxed text-justify">
          {para}
        </div>
      ))}

      {/* Closing Paragraph */}
      <div className="text-xs text-slate-700 mb-6 leading-relaxed text-justify">
        {c.closingParagraph}
      </div>

      {/* Formal Sign-off */}
      <div className="text-xs text-slate-800">
        <p className="mb-6">{c.signOff || 'Sincerely,'}</p>
        <p className={`font-bold text-sm ${activeColor.textClass}`}>
          {c.senderName || p.fullName}
        </p>
        <p className="text-xs text-slate-500 mt-0.5">{p.email} · {p.phone}</p>
      </div>
    </div>
  );
};
