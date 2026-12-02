import React, { useState, useEffect, useMemo } from 'react';
import {
  MasterProfile,
  JobPostingData,
  TailoredPackage,
  DesignConfig,
} from '../types';
import { ResumeDocument } from './ResumeDocument';
import { CoverLetterDocument } from './CoverLetterDocument';
import { DesignCustomizer } from './DesignCustomizer';
import { WordProcessor } from './WordProcessor';
import { GoogleDriveExportModal } from './GoogleDriveExportModal';
import { DEFAULT_DESIGN_CONFIG } from '../utils/designTheme';
import {
  printDocument,
} from '../utils/pdfExport';
import {
  Printer,
  Check,
  FileText,
  Mail,
  ChevronDown,
  ChevronUp,
  Palette,
  Edit3,
  History,
  HardDrive,
} from 'lucide-react';

interface DocumentStudioProps {
  profile: MasterProfile;
  job: JobPostingData | null;
  tailoredPackage: TailoredPackage | null;
  onUpdateTailoredPackage?: (pkg: TailoredPackage) => void;
  onUpdateProfile?: (profile: MasterProfile) => void;
  onOpenHistory?: () => void;
}

function createInitialPackageFromProfile(
  profile: MasterProfile,
  job: JobPostingData | null
): TailoredPackage {
  return {
    tailoredResume: {
      targetJobTitle: job?.jobTitle || profile.personalInfo.currentTitle || 'Software Engineer',
      professionalSummary: profile.professionalSummary,
      experiences: (profile.experiences || [])
        .filter((exp) => exp.includedInResume !== false)
        .map((exp) => ({
          company: exp.company,
          title: exp.title,
          location: exp.location,
          workMode: exp.workMode,
          startDate: exp.startDate,
          endDate: exp.endDate,
          isCurrent: exp.isCurrent,
          bullets: [...(exp.bullets || [])],
        })),
      prioritizedSkills: {
        coreCompetencies: [...(profile.skills.categories[0]?.items || [])],
        technologiesAndTools: [...(profile.skills.categories[1]?.items || [])],
        leadershipAndMethodologies: [...(profile.skills.categories[2]?.items || [])],
      },
      tailoredProjects: (profile.projects || []).map((p) => ({
        name: p.name,
        bullets: [...(p.bullets || [])],
        technologies: [...(p.technologies || [])],
        link: p.link,
      })),
    },
    tailoredCoverLetter: {
      recipient: 'Hiring Team',
      companyName: job?.companyName || 'Target Organization',
      companyAddressOrLocation: job?.location || '',
      date: new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
      subjectLine: `Application for ${job?.jobTitle || 'Open Role'} Position`,
      salutation: `Dear Hiring Team at ${job?.companyName || 'Target Organization'},`,
      openingParagraph: `I am writing to express my strong interest in the ${
        job?.jobTitle || 'role'
      } at ${
        job?.companyName || 'your organization'
      }. With a proven foundation in software engineering and systems reliability, I am excited about the opportunity to contribute immediately to your team.`,
      bodyParagraphs: [
        `Throughout my career, I have focused on solving challenging technical problems, building robust systems, and collaborating across multidisciplinary teams to exceed product and business objectives.`,
        profile.detailedBiography
          ? profile.detailedBiography
          : `I bring an empirical problem-solving methodology, deep respect for quality and testing standards, and a continuous passion for learning and improvement.`,
      ],
      closingParagraph: `I welcome the opportunity to discuss how my qualifications, technical skills, and background will benefit ${
        job?.companyName || 'your team'
      }. Thank you for your time and consideration.`,
      signOff: 'Sincerely,',
      senderName: profile.personalInfo.fullName,
    },
    atsAnalysis: {
      matchScore: 88,
      matchedKeywords: job?.atsKeywords?.slice(0, 6) || [],
      keyTailoringHighlights: ['Profile aligned with target role and requirements'],
    },
  };
}

export const DocumentStudio: React.FC<DocumentStudioProps> = ({
  profile,
  job,
  tailoredPackage,
  onUpdateTailoredPackage,
  onUpdateProfile,
  onOpenHistory,
}) => {
  const [activeDoc, setActiveDoc] = useState<'resume' | 'coverLetter'>('resume');
  const [viewMode] = useState<'wordProcessor'>('wordProcessor');
  const [showDesignPanel, setShowDesignPanel] = useState(false);
  const [isDriveExportOpen, setIsDriveExportOpen] = useState(false);
  const [templates, setTemplates] = useState<{
    resume: { id: string; name: string } | null;
    coverLetter: { id: string; name: string } | null;
  }>({ resume: null, coverLetter: null });

  const handleTemplateSelected = (type: 'resume' | 'coverLetter', id: string, name: string) => {
    setTemplates((prev) => ({ ...prev, [type]: { id, name } }));
  };

  // Active working package (derived or tailored)
  const currentPackage = useMemo(() => {
    if (tailoredPackage) return tailoredPackage;
    return createInitialPackageFromProfile(profile, job);
  }, [tailoredPackage, profile, job]);

  const handleUpdatePackage = (pkg: TailoredPackage) => {
    if (onUpdateTailoredPackage) {
      onUpdateTailoredPackage(pkg);
    }
  };

  // Design config with local storage persistence
  const [designConfig, setDesignConfig] = useState<DesignConfig>(() => {
    try {
      const saved =
        localStorage.getItem('quickapply_design_config') ||
        localStorage.getItem('careercraft_design_config');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return {
      ...DEFAULT_DESIGN_CONFIG,
      showPhoto: profile.personalInfo.showPhoto ?? true,
      photoShape: profile.personalInfo.photoShape ?? 'circle',
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem('quickapply_design_config', JSON.stringify(designConfig));
    } catch (e) {
      console.error(e);
    }
  }, [designConfig]);

  const handleUpdatePhoto = (photoUrl: string | undefined, showPhoto: boolean) => {
    if (onUpdateProfile) {
      onUpdateProfile({
        ...profile,
        personalInfo: {
          ...profile.personalInfo,
          photoUrl,
          showPhoto,
          photoShape: designConfig.photoShape,
        },
      });
    }
  };

  const handleConfigChange = (newConfig: DesignConfig) => {
    setDesignConfig(newConfig);
    if (onUpdateProfile) {
      onUpdateProfile({
        ...profile,
        personalInfo: {
          ...profile.personalInfo,
          showPhoto: newConfig.showPhoto,
          photoShape: newConfig.photoShape,
        },
      });
    }
  };

  const handlePrint = () => {
    const activeElementId = activeDoc === 'resume' ? 'resume-document-sheet' : 'cover-letter-document-sheet';
    printDocument(activeElementId);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      {/* Top Document Control & View Switcher Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Document Switcher & View Mode Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Document Selectors */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveDoc('resume')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  activeDoc === 'resume'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-200/60'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Resume
              </button>

              <button
                type="button"
                onClick={() => setActiveDoc('coverLetter')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  activeDoc === 'coverLetter'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-200/60'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                Cover Letter
              </button>
            </div>

            {/* Design Customizer Toggle */}
            <button
              type="button"
              onClick={() => setShowDesignPanel(!showDesignPanel)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                showDesignPanel
                  ? 'bg-blue-50 border-blue-300 text-blue-700'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Palette className="w-3.5 h-3.5 text-blue-600" />
              <span>Theme</span>
              {showDesignPanel ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>
          </div>

        {/* Export Action Buttons */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              {onOpenHistory && (
                <button
                  type="button"
                  onClick={onOpenHistory}
                  className="px-3 py-1.5 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-lg border border-purple-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="View saved generation history in cloud"
                >
                  <History className="w-3.5 h-3.5 text-purple-600" />
                  <span>History</span>
                </button>
              )}

            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Print via browser dialog"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            
            <button
              type="button"
              onClick={() => setIsDriveExportOpen(true)}
              className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              title="Save formatted document in Google Drive"
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span>Export to Google Docs</span>
            </button>
          </div>
        </div>

        {/* End of controls */}
      </div>

      {/* Expandable Design & Typography Customizer */}
      {showDesignPanel && (
        <DesignCustomizer
          config={designConfig}
          onChangeConfig={handleConfigChange}
          photoUrl={profile.personalInfo.photoUrl}
          onUpdatePhoto={handleUpdatePhoto}
        />
      )}

      {/* MAIN VIEWPORT */}
      <WordProcessor
        tailoredPackage={currentPackage}
        profile={profile}
        job={job}
        onUpdateTailoredPackage={handleUpdatePackage}
        onUpdateProfile={onUpdateProfile}
        activeDocument={activeDoc}
        onSwitchDocument={setActiveDoc}
      />

      {/* Hidden Canvas Sheet in DOM so PDF Exporter always has the element to generate */}
      <div className="hidden" aria-hidden="true">
        <ResumeDocument
          id="resume-document-sheet"
          profile={profile}
          tailoredData={currentPackage.tailoredResume}
          designConfig={designConfig}
        />
        <CoverLetterDocument
          id="cover-letter-document-sheet"
          profile={profile}
          coverLetterData={currentPackage.tailoredCoverLetter}
          designConfig={designConfig}
        />
      </div>


      {/* Google Drive Export Modal */}
      <GoogleDriveExportModal
        isOpen={isDriveExportOpen}
        onClose={() => setIsDriveExportOpen(false)}
        job={job}
        onTemplateSelected={handleTemplateSelected}
        templates={templates}
        profile={profile}
      />
    </div>
  </div>
  );
};
