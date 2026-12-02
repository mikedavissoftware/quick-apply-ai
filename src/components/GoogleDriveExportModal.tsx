import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  DriveItem,
  listDriveFiles,
  createDriveFolder,
  uploadFileToDrive,
  createUrlShortcutInDrive,
  createGoogleDoc,
  GOOGLE_FOLDER_MIME,
} from '../services/googleDriveService';
import { fillGoogleDocTemplate, copyGoogleDoc } from '../services/googleDocsService';
import { MasterProfile, JobPostingData } from '../types';
import {
  Folder,
  X,
  Upload,
  Check,
  Loader2,
  HardDrive,
  ExternalLink,
  ChevronRight,
  Sparkles,
  FileText,
  Link,
  AlertCircle,
  FolderPlus,
  RefreshCw,
} from 'lucide-react';

interface GoogleDriveExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: JobPostingData | null;
  onTemplateSelected: (type: 'resume' | 'coverLetter', templateId: string, templateName: string) => void;
  templates: { resume: { id: string; name: string } | null; coverLetter: { id: string; name: string } | null };
  profile: MasterProfile;
}

interface ExplorerState {
  folderId: string;
  breadcrumbs: { id: string; name: string }[];
  subfolders: DriveItem[];
  loading: boolean;
  error: string | null;
}

const DriveExplorer = ({
  state,
  onNavigate,
  onSelect,
  isDocumentPicker
}: {
  state: ExplorerState;
  onNavigate: (folderId: string, crumbs: { id: string; name: string }[]) => void;
  onSelect: (item: DriveItem) => void;
  isDocumentPicker: boolean;
}) => {
  return (
    <div className="space-y-2 border border-slate-200 rounded-xl p-2 bg-white">
      {/* Breadcrumb path */}
      <div className="flex items-center gap-1.5 text-xs text-slate-600 p-2 bg-slate-50/50 overflow-x-auto rounded-lg">
        {state.breadcrumbs.map((crumb, idx) => (
          <React.Fragment key={crumb.id}>
            {idx > 0 && <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />}
            <button
              type="button"
              onClick={() => onNavigate(crumb.id, state.breadcrumbs.slice(0, idx + 1))}
              className={`hover:text-blue-600 transition-colors cursor-pointer font-medium ${
                idx === state.breadcrumbs.length - 1 ? 'text-blue-700 font-bold' : ''
              }`}
            >
              {crumb.name}
            </button>
          </React.Fragment>
        ))}
      </div>

      {/* Subfolder list */}
      <div className="max-h-40 overflow-y-auto space-y-1">
        {state.loading ? (
          <div className="p-3 text-center text-xs text-slate-400">Loading...</div>
        ) : state.error ? (
          <div className="p-3 text-center text-xs text-red-500">{state.error}</div>
        ) : state.subfolders.length === 0 ? (
          <div className="p-3 text-center text-xs text-slate-400">
            {isDocumentPicker ? 'No Google Docs found.' : 'No subfolders found.'}
          </div>
        ) : (
          state.subfolders.map((item) => (
            <div
              key={item.id}
              onClick={() => onSelect(item)}
              className="px-2.5 py-1.5 rounded-lg hover:bg-slate-50 flex items-center justify-between cursor-pointer text-xs"
            >
              <div className="flex items-center gap-2">
                {item.mimeType === GOOGLE_FOLDER_MIME ? (
                  <Folder className="w-3.5 h-3.5 text-amber-500" />
                ) : (
                  <FileText className="w-3.5 h-3.5 text-emerald-500" />
                )}
                <span className="text-slate-800 font-medium">{item.name}</span>
              </div>
              {item.mimeType === GOOGLE_FOLDER_MIME && (
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export function formatDriveFolderName(companyName: string, jobTitle: string): string {
  const sanitize = (str: string) =>
    str
      .replace(/[^a-zA-Z0-9\s-_]/g, '')
      .trim()
      .replace(/\s+/g, '_')
      .slice(0, 40);

  const cleanCompany = sanitize(companyName || 'Company');
  const cleanTitle = sanitize(jobTitle || 'Position');

  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');

  return `${cleanCompany}-${cleanTitle}-${yyyy}_${mm}_${dd}`;
}

export const GoogleDriveExportModal: React.FC<GoogleDriveExportModalProps> = ({
  isOpen,
  onClose,
  job,
  onTemplateSelected,
  templates,
  profile,
}) => {
  const { user, ensureDriveToken } = useAuth();
  const [token, setToken] = useState<string | null>(null);
  const [loadingFolders, setLoadingFolders] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [destinationState, setDestinationState] = useState<ExplorerState>({
    folderId: 'root',
    breadcrumbs: [{ id: 'root', name: 'My Drive' }],
    subfolders: [],
    loading: false,
    error: null,
  });
  const [resumeState, setResumeState] = useState<ExplorerState>({
    folderId: 'root',
    breadcrumbs: [{ id: 'root', name: 'My Drive' }],
    subfolders: [],
    loading: false,
    error: null,
  });
  const [coverLetterState, setCoverLetterState] = useState<ExplorerState>({
    folderId: 'root',
    breadcrumbs: [{ id: 'root', name: 'My Drive' }],
    subfolders: [],
    loading: false,
    error: null,
  });
  
  const [activeBrowser, setActiveBrowser] = useState<'destination' | 'resume' | 'coverLetter' | null>(null);
  const [pickingFor, setPickingFor] = useState<'resume' | 'coverLetter' | null>(null);
  const [useAiFormatting, setUseAiFormatting] = useState(false);

  // Default folder name according to format: "company_title-job_title-YYYY_MM_DD"
  const defaultName = formatDriveFolderName(
    job?.companyName || 'Company',
    job?.jobTitle || 'Position'
  );
  const [folderName, setFolderName] = useState(defaultName);

  // Export progress & status
  const [isExporting, setIsExporting] = useState(false);
  const [currentStepText, setCurrentStepText] = useState<string | null>(null);
  const [createdFolderUrl, setCreatedFolderUrl] = useState<string | null>(null);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      setFolderName(
        formatDriveFolderName(job?.companyName || 'Company', job?.jobTitle || 'Position')
      );
      setErrorMsg(null);
      setIsExporting(false);
      setCreatedFolderUrl(null);
      setCompletedSteps([]);
      setUseAiFormatting(false);
      loadFolders('destination', 'root', [{ id: 'root', name: 'My Drive' }]);
    }
  }, [isOpen, job]);

  const loadFolders = async (
    context: 'destination' | 'resume' | 'coverLetter',
    folderId: string,
    crumbs: { id: string; name: string }[]
  ) => {
    const setState = 
      context === 'destination' ? setDestinationState :
      context === 'resume' ? setResumeState : setCoverLetterState;

    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const activeToken = await ensureDriveToken();
      if (!activeToken) {
        setState((prev) => ({ ...prev, loading: false, error: 'Please grant Google Drive permissions.' }));
        return;
      }
      setToken(activeToken);

      const items = await listDriveFiles(activeToken, folderId);
      
      let filteredItems = items;
      if (context !== 'destination') {
        filteredItems = items.filter((item) => 
          item.mimeType === 'application/vnd.google-apps.document' || 
          item.mimeType === GOOGLE_FOLDER_MIME
        );
      } else {
        filteredItems = items.filter((item) => item.mimeType === GOOGLE_FOLDER_MIME);
      }
      
      setState({
        folderId,
        breadcrumbs: crumbs,
        subfolders: filteredItems,
        loading: false,
        error: null,
      });
    } catch (err: any) {
      console.error('Failed to load drive items:', err);
      setState((prev) => ({ ...prev, loading: false, error: err.message || 'Unable to access Google Drive.' }));
    }
  };

  const handleExport = async () => {
    if (!token) return;

    if (!useAiFormatting && (!templates.resume || !templates.coverLetter)) {
        setErrorMsg('Please select both a resume and a cover letter Google Doc template, or select AI formatting.');
        return;
    }

    setIsExporting(true);
    setErrorMsg(null);
    setCompletedSteps([]);

    try {
      // Step 1: Create the destination folder
      setCurrentStepText(`Creating folder "${folderName}" in Google Drive...`);
      const createdFolder = await createDriveFolder(token, folderName, destinationState.folderId);
      const newFolderId = createdFolder.id;
      setCompletedSteps((prev) => [...prev, 'Folder Created']);

      if (useAiFormatting) {
        // AI generation
        setCurrentStepText('Generating resume and cover letter with AI...');
        
        const response = await fetch('/api/generate-ai-documents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profile, job }),
        });
        
        const result = await response.json();
        
        if (!result.success) {
          throw new Error(result.message || 'AI document generation failed.');
        }

        // Create Google Docs with the generated content
        setCurrentStepText('Creating documents in Google Drive...');
        
        // Resume
        const resumeDocId = await createGoogleDoc(token, {
          name: `${folderName} - Resume`,
          htmlContent: result.resumeHtml,
          parentFolderId: newFolderId
        });
        
        // Cover Letter
        const coverLetterDocId = await createGoogleDoc(token, {
          name: `${folderName} - Cover Letter`,
          htmlContent: result.coverLetterHtml,
          parentFolderId: newFolderId
        });
        
        setCompletedSteps((prev) => [...prev, 'Resume Document Created and Filled', 'Cover Letter Document Created and Filled']);
      } else {
        // Prepare replacements
        const resumeReplacements: Record<string, string> = {
            FullName: profile.personalInfo.fullName,
            Pronouns: profile.personalInfo.pronouns || '',
            City: profile.personalInfo.city,
            State: profile.personalInfo.state,
            Email: profile.personalInfo.email,
            PortfolioURL: profile.personalInfo.portfolio || '',
            LinkedInURL: profile.personalInfo.linkedin,
            GitHubURL: profile.personalInfo.github || '',
            JobTitle: job?.jobTitle || '',
            ProfessionalSummary: profile.professionalSummary,
            
            SkillsCategory: profile.skills.categories.map(c => c.category).join('\n'),
            SkillsEntry: profile.skills.categories.map(c => c.items.join(', ')).join('\n'),

            ProjectName: profile.projects.map(p => p.name).join('\n'),
            ProjectSubtitle: profile.projects.map(p => p.subtitle || '').join('\n'),
            ProjectLink: profile.projects.map(p => p.link || '').join('\n'),
            ProjectTools: profile.projects.map(p => p.technologies.join(', ')).join('\n'),
            ProjectAccomplishments: profile.projects.map(p => p.bullets.join('; ')).join('\n'),

            EducationSchool: profile.education.map(e => e.institution).join('\n'),
            EducationDegree: profile.education.map(e => e.degree).join('\n'),
            EducationMajor: profile.education.map(e => e.fieldOfStudy).join('\n'),
            EducationGPA: profile.education.map(e => e.gpa || '').join('\n'),
            EducationMode: profile.education.map(e => e.educationMode || '').join('\n'),
            EducationStart: profile.education.map(e => e.startingYear || '').join('\n'),
            EducationEnd: profile.education.map(e => e.graduationDate || 'Present').join('\n'),
            EducationAccomplishments: profile.education.map(e => e.bullets.join('; ')).join('\n'),

            WorkCompany: profile.experiences.map(e => e.company).join('\n'),
            WorkIndustry: profile.experiences.map(e => e.industry || '').join('\n'),
            WorkMode: profile.experiences.map(e => e.workMode || '').join('\n'),
            WorkCity: profile.experiences.map(e => e.city || '').join('\n'),
            WorkState: profile.experiences.map(e => e.state || '').join('\n'),
            WorkJobTitle: profile.experiences.map(e => e.title).join('\n'),
            WorkStart: profile.experiences.map(e => `${e.startMonth || ''}/${e.startYear || ''}`).join('\n'),
            WorkEnd: profile.experiences.map(e => `${e.endMonth || ''}/${e.endYear || ''}`).join('\n'),
            WorkAccomplishments: profile.experiences.map(e => e.bullets.join('; ')).join('\n'),
        };

        const coverLetterReplacements: Record<string, string> = {
            Greeting: 'Dear Hiring Manager',
            OpeningParagraph: `I am writing to express my strong interest in the ${job?.jobTitle} position at ${job?.companyName}.`,
            Body: 'With my background in software engineering...',
            FinalParagraph: 'Thank you for your time and consideration.',
            SignOff: 'Sincerely',
            PhoneNumber: profile.personalInfo.phone,
            Portfolio: profile.personalInfo.portfolio || '',
        };

        // Step 2: Copy and fill Resume template
        setCurrentStepText(`Creating document from resume template "${templates.resume!.name}"...`);
        const newResumeDocId = await copyGoogleDoc(token, templates.resume!.id, `${folderName} - Resume`, newFolderId);
        await fillGoogleDocTemplate(token, newResumeDocId, resumeReplacements);
        setCompletedSteps((prev) => [...prev, 'Resume Document Created and Filled']);

        // Step 3: Copy and fill Cover Letter template
        setCurrentStepText(`Creating document from cover letter template "${templates.coverLetter!.name}"...`);
        const newCoverLetterDocId = await copyGoogleDoc(token, templates.coverLetter!.id, `${folderName} - Cover Letter`, newFolderId);
        await fillGoogleDocTemplate(token, newCoverLetterDocId, coverLetterReplacements);
        setCompletedSteps((prev) => [...prev, 'Cover Letter Document Created and Filled']);
      }
      
      setCurrentStepText('Export complete!');
      setCreatedFolderUrl(`https://drive.google.com/drive/folders/${newFolderId}`);
    } catch (err: any) {
      console.error('Export failed:', err);
      setErrorMsg(err.message || 'Failed to export to Google Drive.');
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shadow-xs">
              <HardDrive className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                Output Documents to Google Drive
              </h3>
              <p className="text-xs text-slate-500">
                Creates a dedicated application folder with your Resume PDF, Cover Letter PDF, and job link shortcut.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isExporting}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {createdFolderUrl ? (
            /* Success View */
            <div className="py-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200 shadow-xs">
                <Check className="w-7 h-7" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900">
                  Application Exported Successfully!
                </h4>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  Your folder <strong className="text-slate-800 font-mono">{folderName}</strong> was created in Google Drive with all tailored documents and application shortcut.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <a
                  href={createdFolderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl inline-flex items-center gap-2 shadow-sm transition-all"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open Folder in Google Drive</span>
                </a>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : isExporting ? (
            /* Exporting Progress View */
            <div className="py-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto border border-purple-100">
                <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
              </div>
              <h4 className="text-sm font-bold text-slate-900">{currentStepText}</h4>
              <div className="max-w-xs mx-auto space-y-1.5 text-xs text-slate-600 text-left">
                {['Folder Created', 'Resume PDF Uploaded', 'Cover Letter PDF Uploaded', 'Application Shortcut Created'].map((s) => (
                  <div key={s} className="flex items-center gap-2">
                    {completedSteps.includes(s) ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <span className="w-3.5 h-3.5 rounded-full border border-slate-300 inline-block" />
                    )}
                    <span className={completedSteps.includes(s) ? 'text-slate-800 font-semibold' : 'text-slate-400'}>
                      {s}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* Configuration & Confirmation Form */
            <div className="space-y-4">
              {/* Folder Name Field */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Output Folder Name (Google Drive)
                </label>
                <div className="flex items-center gap-2">
                  <FolderPlus className="w-4 h-4 text-purple-600 shrink-0" />
                  <input
                    type="text"
                    value={folderName}
                    onChange={(e) => setFolderName(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs font-mono font-bold text-slate-900 bg-white rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="company_title-job_title-YYYY_MM_DD"
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  Formatted automatically as: <span className="font-mono text-slate-700">company_title-job_title-YYYY_MM_DD</span>
                </p>
              </div>

              {/* Template Selection */}
              <div className="space-y-4">
                <label className="flex items-center gap-2 p-3 border border-slate-200 rounded-lg cursor-pointer bg-white">
                  <input
                    type="checkbox"
                    checked={useAiFormatting}
                    onChange={(e) => setUseAiFormatting(e.target.checked)}
                    className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4 cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-slate-800">
                    Create without template, format with AI
                  </span>
                </label>

                {!useAiFormatting && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800 uppercase tracking-wider">
                      <span>Templates</span>
                    </div>
                    
                    {/* Resume Template Section */}
                    <div className="space-y-2 p-4 bg-white border border-slate-200 rounded-xl">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-800 uppercase tracking-wider">
                        <span>Resume Template</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 p-2 bg-slate-50 border border-slate-200 rounded-lg">
                        <span className="text-xs text-slate-700 truncate">
                          {templates.resume?.name || 'Not selected'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (activeBrowser === 'resume') {
                                setActiveBrowser(null);
                            } else {
                                setActiveBrowser('resume');
                                loadFolders('resume', 'root', [{ id: 'root', name: 'My Drive' }]);
                            }
                          }}
                          className="px-2 py-1 text-[10px] font-bold text-blue-700 bg-white border border-blue-300 rounded hover:bg-blue-50 cursor-pointer"
                        >
                          {templates.resume ? 'Change' : 'Select'}
                        </button>
                      </div>
                      {activeBrowser === 'resume' && (
                        <DriveExplorer
                          state={resumeState}
                          onNavigate={(f, c) => loadFolders('resume', f, c)}
                          onSelect={(item) => {
                              if (item.mimeType === GOOGLE_FOLDER_MIME) {
                                  loadFolders('resume', item.id, [...resumeState.breadcrumbs, { id: item.id, name: item.name }]);
                              } else {
                                  onTemplateSelected('resume', item.id, item.name);
                              }
                          }}
                          isDocumentPicker={true}
                        />
                      )}
                    </div>

                    {/* Cover Letter Template Section */}
                    <div className="space-y-2 p-4 bg-white border border-slate-200 rounded-xl">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-800 uppercase tracking-wider">
                        <span>Cover Letter Template</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 p-2 bg-slate-50 border border-slate-200 rounded-lg">
                        <span className="text-xs text-slate-700 truncate">
                          {templates.coverLetter?.name || 'Not selected'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (activeBrowser === 'coverLetter') {
                                setActiveBrowser(null);
                            } else {
                                setActiveBrowser('coverLetter');
                                loadFolders('coverLetter', 'root', [{ id: 'root', name: 'My Drive' }]);
                            }
                          }}
                          className="px-2 py-1 text-[10px] font-bold text-blue-700 bg-white border border-blue-300 rounded hover:bg-blue-50 cursor-pointer"
                        >
                          {templates.coverLetter ? 'Change' : 'Select'}
                        </button>
                      </div>
                      {activeBrowser === 'coverLetter' && (
                        <DriveExplorer
                          state={coverLetterState}
                          onNavigate={(f, c) => loadFolders('coverLetter', f, c)}
                          onSelect={(item) => {
                              if (item.mimeType === GOOGLE_FOLDER_MIME) {
                                  loadFolders('coverLetter', item.id, [...coverLetterState.breadcrumbs, { id: item.id, name: item.name }]);
                              } else {
                                  onTemplateSelected('coverLetter', item.id, item.name);
                              }
                          }}
                          isDocumentPicker={true}
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Destination Location Explorer */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800 uppercase tracking-wider">
                  <div className="flex items-center gap-2">
                    <span>Destination Location</span>
                    <button
                      onClick={() => loadFolders('destination', destinationState.folderId, destinationState.breadcrumbs)}
                      className="p-1 text-slate-400 hover:text-blue-600 rounded-full hover:bg-blue-50 transition-colors cursor-pointer"
                      title="Refresh folders"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="text-[11px] font-normal text-slate-500">
                    Folder will be created here
                  </span>
                </div>
                <DriveExplorer
                  state={destinationState}
                  onNavigate={(f, c) => loadFolders('destination', f, c)}
                  onSelect={(item) => {
                    if (item.mimeType === GOOGLE_FOLDER_MIME) {
                        loadFolders('destination', item.id, [...destinationState.breadcrumbs, { id: item.id, name: item.name }]);
                    }
                  }}
                  isDocumentPicker={false}
                />
              </div>

              {/* Contents to be created (Explicit Confirmation) */}
              <div className="p-3 bg-purple-50/60 border border-purple-200/80 rounded-xl text-xs space-y-1.5">
                <span className="font-bold text-purple-900 block">
                  Files that will be generated inside this folder:
                </span>
                <div className="space-y-1 text-purple-800">
                  <div className="flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>Editable Resume (Google Doc) with your filled information</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                    <span>Editable Cover Letter (Google Doc) with your filled information</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      Job Application Shortcut (<span className="font-mono">Job_Application_Link.html</span>) linking to {job?.companyName || 'the job posting'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        {!createdFolderUrl && !isExporting && (
          <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-800 rounded-xl hover:bg-slate-200/60 cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleExport}
              disabled={!folderName.trim() || isExporting}
              className="px-5 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Confirm & Output to Google Drive</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
