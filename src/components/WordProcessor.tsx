import React, { useState } from 'react';
import {
  TailoredPackage,
  TailoredResumeData,
  TailoredCoverLetterData,
  MasterProfile,
  JobPostingData,
  WorkMode,
} from '../types';
import { AutoResizeTextarea } from './AutoResizeTextarea';
import {
  FileText,
  Mail,
  Plus,
  Trash2,
  Sparkles,
  Link,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Check,
  Tag,
  Briefcase,
  Building2,
  Calendar,
  MapPin,
  ListPlus,
  Type as TypeIcon,
  AlignLeft,
  BookOpen,
} from 'lucide-react';

interface WordProcessorProps {
  tailoredPackage: TailoredPackage;
  profile: MasterProfile;
  job: JobPostingData | null;
  onUpdateTailoredPackage: (pkg: TailoredPackage) => void;
  onUpdateProfile?: (profile: MasterProfile) => void;
  activeDocument: 'resume' | 'coverLetter';
  onSwitchDocument: (doc: 'resume' | 'coverLetter') => void;
}

const ACTION_VERBS = [
  'Spearheaded',
  'Architected',
  'Accelerated',
  'Orchestrated',
  'Engineered',
  'Automated',
  'Optimized',
  'Revamped',
  'Decoupled',
  'Modernized',
  'Championed',
  'Delivered',
];

export const WordProcessor: React.FC<WordProcessorProps> = ({
  tailoredPackage,
  profile,
  job,
  onUpdateTailoredPackage,
  onUpdateProfile,
  activeDocument,
  onSwitchDocument,
}) => {
  const [coverLetterMode, setCoverLetterMode] = useState<'structured' | 'continuous'>('structured');
  const [showActionVerbs, setShowActionVerbs] = useState(false);
  const [activeExpIdx, setActiveExpIdx] = useState<number | null>(0);
  const [savedToast, setSavedToast] = useState(false);

  // Quick word counter
  const countWords = (str: string): number => {
    return str.trim() ? str.trim().split(/\s+/).length : 0;
  };

  const resumeWordCount = React.useMemo(() => {
    const res = tailoredPackage.tailoredResume;
    let total = countWords(res.professionalSummary || '');
    res.experiences?.forEach((exp) => {
      total += countWords(exp.company || '') + countWords(exp.title || '');
      exp.bullets?.forEach((b) => (total += countWords(b)));
    });
    return total;
  }, [tailoredPackage.tailoredResume]);

  const coverLetterWordCount = React.useMemo(() => {
    const cl = tailoredPackage.tailoredCoverLetter;
    let total = countWords(cl.openingParagraph || '') + countWords(cl.closingParagraph || '');
    cl.bodyParagraphs?.forEach((p) => (total += countWords(p)));
    return total;
  }, [tailoredPackage.tailoredCoverLetter]);

  const notifyChange = (updatedPackage: TailoredPackage) => {
    onUpdateTailoredPackage(updatedPackage);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1500);
  };

  // -------------------------------------------------------------
  // RESUME EDITING HANDLERS
  // -------------------------------------------------------------
  const updateResumeField = <K extends keyof TailoredResumeData>(
    field: K,
    val: TailoredResumeData[K]
  ) => {
    const updated: TailoredPackage = {
      ...tailoredPackage,
      tailoredResume: {
        ...tailoredPackage.tailoredResume,
        [field]: val,
      },
    };
    notifyChange(updated);
  };

  const updateExperience = (index: number, field: string, val: any) => {
    const exps = [...tailoredPackage.tailoredResume.experiences];
    exps[index] = { ...exps[index], [field]: val };
    updateResumeField('experiences', exps);
  };

  const addExperience = () => {
    const newExp = {
      company: 'New Company Inc.',
      title: 'Senior Engineer',
      location: 'City, State',
      workMode: 'Hybrid' as WorkMode,
      startDate: '2023',
      endDate: 'Present',
      isCurrent: true,
      bullets: [
        'Accomplished [Impact X] as measured by [Metric Y] by implementing [Architecture/Process Z].',
      ],
    };
    updateResumeField('experiences', [newExp, ...tailoredPackage.tailoredResume.experiences]);
    setActiveExpIdx(0);
  };

  const removeExperience = (index: number) => {
    const exps = tailoredPackage.tailoredResume.experiences.filter((_, i) => i !== index);
    updateResumeField('experiences', exps);
  };

  const updateBullet = (expIndex: number, bulletIndex: number, text: string) => {
    const exps = [...tailoredPackage.tailoredResume.experiences];
    const bullets = [...exps[expIndex].bullets];
    bullets[bulletIndex] = text;
    exps[expIndex] = { ...exps[expIndex], bullets };
    updateResumeField('experiences', exps);
  };

  const addBullet = (expIndex: number, actionVerb = 'Engineered') => {
    const exps = [...tailoredPackage.tailoredResume.experiences];
    const bullets = [...exps[expIndex].bullets, `${actionVerb} key system to accelerate performance.`];
    exps[expIndex] = { ...exps[expIndex], bullets };
    updateResumeField('experiences', exps);
  };

  const removeBullet = (expIndex: number, bulletIndex: number) => {
    const exps = [...tailoredPackage.tailoredResume.experiences];
    const bullets = exps[expIndex].bullets.filter((_, i) => i !== bulletIndex);
    exps[expIndex] = { ...exps[expIndex], bullets };
    updateResumeField('experiences', exps);
  };

  // Skill list helpers
  const addSkillToCategory = (
    catKey: 'coreCompetencies' | 'technologiesAndTools' | 'leadershipAndMethodologies',
    skill: string
  ) => {
    if (!skill.trim()) return;
    const skills = tailoredPackage.tailoredResume.prioritizedSkills;
    const list = skills[catKey] || [];
    if (!list.includes(skill.trim())) {
      updateResumeField('prioritizedSkills', {
        ...skills,
        [catKey]: [...list, skill.trim()],
      });
    }
  };

  const removeSkillFromCategory = (
    catKey: 'coreCompetencies' | 'technologiesAndTools' | 'leadershipAndMethodologies',
    skillIndex: number
  ) => {
    const skills = tailoredPackage.tailoredResume.prioritizedSkills;
    const list = skills[catKey] || [];
    updateResumeField('prioritizedSkills', {
      ...skills,
      [catKey]: list.filter((_, i) => i !== skillIndex),
    });
  };

  // Project helpers
  const addProject = () => {
    const projects = tailoredPackage.tailoredResume.tailoredProjects || [];
    const newProj = {
      name: 'New Project / System',
      bullets: ['Engineered high-throughput architecture with microsecond latency.'],
      technologies: ['TypeScript', 'React', 'Go'],
      link: 'https://github.com/username/project',
    };
    updateResumeField('tailoredProjects', [...projects, newProj]);

    // Crucial: also add to master template profile per user requirement!
    if (onUpdateProfile) {
      onUpdateProfile({
        ...profile,
        projects: [
          ...(profile.projects || []),
          {
            id: `proj_${Date.now()}`,
            name: newProj.name,
            bullets: newProj.bullets,
            technologies: newProj.technologies,
            link: newProj.link,
          },
        ],
      });
    }
  };

  const moveProjectUp = (index: number) => {
    if (index <= 0) return;
    const projects = [...(tailoredPackage.tailoredResume.tailoredProjects || [])];
    const temp = projects[index];
    projects[index] = projects[index - 1];
    projects[index - 1] = temp;
    updateResumeField('tailoredProjects', projects);
  };

  const moveProjectDown = (index: number) => {
    const projects = [...(tailoredPackage.tailoredResume.tailoredProjects || [])];
    if (index >= projects.length - 1) return;
    const temp = projects[index];
    projects[index] = projects[index + 1];
    projects[index + 1] = temp;
    updateResumeField('tailoredProjects', projects);
  };

  const updateProject = (index: number, field: string, val: any) => {
    const projects = [...(tailoredPackage.tailoredResume.tailoredProjects || [])];
    projects[index] = { ...projects[index], [field]: val };
    updateResumeField('tailoredProjects', projects);
  };

  const removeProject = (index: number) => {
    const projects = (tailoredPackage.tailoredResume.tailoredProjects || []).filter(
      (_, i) => i !== index
    );
    updateResumeField('tailoredProjects', projects);
  };

  // -------------------------------------------------------------
  // COVER LETTER EDITING HANDLERS
  // -------------------------------------------------------------
  const updateCoverLetterField = <K extends keyof TailoredCoverLetterData>(
    field: K,
    val: TailoredCoverLetterData[K]
  ) => {
    const updated: TailoredPackage = {
      ...tailoredPackage,
      tailoredCoverLetter: {
        ...tailoredPackage.tailoredCoverLetter,
        [field]: val,
      },
    };
    notifyChange(updated);
  };

  const updateBodyParagraph = (index: number, text: string) => {
    const paragraphs = [...tailoredPackage.tailoredCoverLetter.bodyParagraphs];
    paragraphs[index] = text;
    updateCoverLetterField('bodyParagraphs', paragraphs);
  };

  const addBodyParagraph = () => {
    const paragraphs = [
      ...tailoredPackage.tailoredCoverLetter.bodyParagraphs,
      'Additionally, my background in engineering leadership and quality protocols will enable me to seamlessly integrate into your initiatives from day one.',
    ];
    updateCoverLetterField('bodyParagraphs', paragraphs);
  };

  const removeBodyParagraph = (index: number) => {
    const paragraphs = tailoredPackage.tailoredCoverLetter.bodyParagraphs.filter(
      (_, i) => i !== index
    );
    updateCoverLetterField('bodyParagraphs', paragraphs);
  };

  // Continuous full-text sync
  const fullCoverLetterText = [
    tailoredPackage.tailoredCoverLetter.openingParagraph,
    ...(tailoredPackage.tailoredCoverLetter.bodyParagraphs || []),
    tailoredPackage.tailoredCoverLetter.closingParagraph,
  ]
    .filter(Boolean)
    .join('\n\n');

  const handleContinuousTextChange = (text: string) => {
    const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
    if (blocks.length === 0) return;

    if (blocks.length === 1) {
      updateCoverLetterField('openingParagraph', blocks[0]);
    } else if (blocks.length === 2) {
      updateCoverLetterField('openingParagraph', blocks[0]);
      updateCoverLetterField('closingParagraph', blocks[1]);
    } else {
      updateCoverLetterField('openingParagraph', blocks[0]);
      updateCoverLetterField('bodyParagraphs', blocks.slice(1, -1));
      updateCoverLetterField('closingParagraph', blocks[blocks.length - 1]);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Top Word Processor Controls */}
      <div className="p-4 border-b border-slate-200 bg-slate-50/80 flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Document Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl">
          <button
            type="button"
            onClick={() => onSwitchDocument('resume')}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeDocument === 'resume'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Resume Content
            <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500">
              {resumeWordCount} words
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSwitchDocument('coverLetter')}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeDocument === 'coverLetter'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            Cover Letter Content
            <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500">
              {coverLetterWordCount} words
            </span>
          </button>
        </div>

        {/* Word Processor Status & Helpers */}
        <div className="flex items-center gap-2">
          {savedToast && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200 animate-in fade-in">
              <Check className="w-3 h-3" />
              Synced to PDF
            </span>
          )}

          {activeDocument === 'resume' && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowActionVerbs(!showActionVerbs)}
                className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                Action Verbs
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>
              {showActionVerbs && (
                <div className="absolute right-0 mt-1 w-64 p-2 bg-white rounded-xl shadow-xl border border-slate-200 z-20">
                  <span className="text-[11px] font-bold text-slate-500 px-2 py-1 block">
                    High-Impact Action Verbs:
                  </span>
                  <div className="grid grid-cols-2 gap-1 mt-1">
                    {ACTION_VERBS.map((verb) => (
                      <button
                        key={verb}
                        type="button"
                        onClick={() => {
                          if (activeExpIdx !== null) addBullet(activeExpIdx, verb);
                          setShowActionVerbs(false);
                        }}
                        className="px-2 py-1 text-left text-xs font-medium text-slate-700 hover:bg-purple-50 hover:text-purple-700 rounded cursor-pointer"
                      >
                        + {verb}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeDocument === 'coverLetter' && (
            <div className="flex items-center gap-1 p-0.5 bg-slate-200/80 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setCoverLetterMode('structured')}
                className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                  coverLetterMode === 'structured'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Paragraphs
              </button>
              <button
                type="button"
                onClick={() => setCoverLetterMode('continuous')}
                className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                  coverLetterMode === 'continuous'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Full Document
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ----------------------------------------------------------- */}
      {/* RESUME WORD PROCESSOR VIEW */}
      {/* ----------------------------------------------------------- */}
      {activeDocument === 'resume' && (
        <div className="p-6 space-y-6">
          {/* Target Job Title & Summary */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                Target Role & Header Title
              </span>
              <span className="text-[11px] text-slate-400">
                Appears under candidate name on the resume
              </span>
            </div>
            <input
              type="text"
              value={tailoredPackage.tailoredResume.targetJobTitle}
              onChange={(e) => updateResumeField('targetJobTitle', e.target.value)}
              className="w-full px-3 py-2 text-xs font-bold text-slate-900 bg-white rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="e.g. Computer Systems Validation Intern"
            />
          </div>

          {/* Professional Summary */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <AlignLeft className="w-3.5 h-3.5 text-blue-600" />
                Professional Profile Summary
              </label>
              <span className="text-[11px] text-slate-400 font-mono">
                {countWords(tailoredPackage.tailoredResume.professionalSummary || '')} words
              </span>
            </div>
            <AutoResizeTextarea
              minRows={3}
              value={tailoredPackage.tailoredResume.professionalSummary}
              onChange={(e) => updateResumeField('professionalSummary', e.target.value)}
              className="w-full p-3 text-xs leading-relaxed text-slate-800 rounded-xl border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="Summary of experience, technical foundations, and high-impact accomplishments..."
            />
          </div>

          {/* Work Experience Section */}
          <div className="space-y-4 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Work Experience ({tailoredPackage.tailoredResume.experiences.length})
                </h4>
                <p className="text-[11px] text-slate-500">
                  Manually add, edit, or delete roles and bullet points. Changes update the PDF instantly.
                </p>
              </div>
              <button
                type="button"
                onClick={addExperience}
                className="px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Role
              </button>
            </div>

            <div className="space-y-3">
              {tailoredPackage.tailoredResume.experiences.map((exp, expIdx) => {
                const isOpen = activeExpIdx === expIdx;
                return (
                  <div
                    key={expIdx}
                    className="border border-slate-200 rounded-xl bg-white shadow-xs overflow-hidden"
                  >
                    {/* Header bar */}
                    <div
                      onClick={() => setActiveExpIdx(isOpen ? null : expIdx)}
                      className="px-4 py-3 bg-slate-50 hover:bg-slate-100/70 border-b border-slate-200 flex items-center justify-between cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-blue-100 text-blue-700 text-[10px] font-bold flex items-center justify-center">
                          {expIdx + 1}
                        </span>
                        <div>
                          <span className="text-xs font-bold text-slate-900 mr-2">
                            {exp.title || 'Untitled Role'}
                          </span>
                          <span className="text-xs font-medium text-slate-600">
                            @ {exp.company || 'Company'}
                          </span>
                          <span className="text-[11px] text-slate-400 ml-2">
                            ({exp.startDate} – {exp.isCurrent ? 'Present' : exp.endDate})
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeExperience(expIdx);
                          }}
                          className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 cursor-pointer"
                          title="Delete Role"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </div>

                    {/* Role Fields & Bullets */}
                    {isOpen && (
                      <div className="p-4 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Job Title
                            </label>
                            <input
                              type="text"
                              value={exp.title}
                              onChange={(e) => updateExperience(expIdx, 'title', e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 font-semibold"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Company Name
                            </label>
                            <input
                              type="text"
                              value={exp.company}
                              onChange={(e) => updateExperience(expIdx, 'company', e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Dates
                            </label>
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                placeholder="Start"
                                value={exp.startDate}
                                onChange={(e) => updateExperience(expIdx, 'startDate', e.target.value)}
                                className="w-1/2 px-2 py-1.5 text-xs rounded border border-slate-300"
                              />
                              <span className="text-slate-400">-</span>
                              <input
                                type="text"
                                placeholder="End"
                                value={exp.isCurrent ? 'Present' : exp.endDate}
                                onChange={(e) => {
                                  if (e.target.value.toLowerCase() === 'present') {
                                    updateExperience(expIdx, 'isCurrent', true);
                                    updateExperience(expIdx, 'endDate', 'Present');
                                  } else {
                                    updateExperience(expIdx, 'isCurrent', false);
                                    updateExperience(expIdx, 'endDate', e.target.value);
                                  }
                                }}
                                className="w-1/2 px-2 py-1.5 text-xs rounded border border-slate-300"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Bullets List */}
                        <div className="space-y-2 pt-2 border-t border-slate-100">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-700">
                              Accomplishment Bullets ({exp.bullets?.length || 0}):
                            </span>
                            <button
                              type="button"
                              onClick={() => addBullet(expIdx)}
                              className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              Add Bullet
                            </button>
                          </div>

                          {exp.bullets?.map((bullet, bIdx) => (
                            <div key={bIdx} className="flex items-start gap-2">
                              <span className="text-slate-400 mt-2 text-xs font-mono font-bold">•</span>
                              <AutoResizeTextarea
                                minRows={1}
                                value={bullet}
                                onChange={(e) => updateBullet(expIdx, bIdx, e.target.value)}
                                className="flex-1 p-2 text-xs rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-800 leading-snug"
                              />
                              <button
                                type="button"
                                onClick={() => removeBullet(expIdx, bIdx)}
                                className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 mt-1 cursor-pointer"
                                title="Delete Bullet"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Prioritized Skills Section */}
          <div className="space-y-4 pt-3 border-t border-slate-200">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Prioritized Skills & Technologies
            </h4>

            {/* Core Competencies */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <span className="text-xs font-bold text-slate-800 block">
                Technical Core & Languages
              </span>
              <div className="flex flex-wrap gap-1.5">
                {tailoredPackage.tailoredResume.prioritizedSkills.coreCompetencies?.map(
                  (sk, sIdx) => (
                    <span
                      key={sIdx}
                      className="inline-flex items-center gap-1 text-xs font-medium bg-white text-blue-800 border border-blue-200 px-2 py-0.5 rounded-md"
                    >
                      {sk}
                      <button
                        type="button"
                        onClick={() => removeSkillFromCategory('coreCompetencies', sIdx)}
                        className="text-blue-400 hover:text-red-600 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  )
                )}
              </div>
              <input
                type="text"
                placeholder="+ Add skill and press Enter"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkillToCategory('coreCompetencies', (e.target as HTMLInputElement).value);
                    (e.target as HTMLInputElement).value = '';
                  }
                }}
                className="w-full px-2.5 py-1 text-xs rounded border border-slate-300 bg-white"
              />
            </div>

            {/* Tools and Frameworks */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <span className="text-xs font-bold text-slate-800 block">
                Tools, Frameworks & Cloud
              </span>
              <div className="flex flex-wrap gap-1.5">
                {tailoredPackage.tailoredResume.prioritizedSkills.technologiesAndTools?.map(
                  (sk, sIdx) => (
                    <span
                      key={sIdx}
                      className="inline-flex items-center gap-1 text-xs font-medium bg-white text-purple-800 border border-purple-200 px-2 py-0.5 rounded-md"
                    >
                      {sk}
                      <button
                        type="button"
                        onClick={() => removeSkillFromCategory('technologiesAndTools', sIdx)}
                        className="text-purple-400 hover:text-red-600 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  )
                )}
              </div>
              <input
                type="text"
                placeholder="+ Add tool/framework and press Enter"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkillToCategory('technologiesAndTools', (e.target as HTMLInputElement).value);
                    (e.target as HTMLInputElement).value = '';
                  }
                }}
                className="w-full px-2.5 py-1 text-xs rounded border border-slate-300 bg-white"
              />
            </div>
          </div>

          {/* Featured Projects */}
          <div className="space-y-4 pt-3 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Featured Projects & Systems
              </h4>
              <button
                type="button"
                onClick={addProject}
                className="px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Project
              </button>
            </div>

            {tailoredPackage.tailoredResume.tailoredProjects?.map((proj, pIdx) => (
              <div
                key={pIdx}
                className="p-4 border border-slate-200 rounded-xl bg-white space-y-2.5 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <input
                    type="text"
                    placeholder="Project Name"
                    value={proj.name}
                    onChange={(e) => updateProject(pIdx, 'name', e.target.value)}
                    className="flex-1 px-2.5 py-1 text-xs font-bold rounded border border-slate-300"
                  />
                  <div className="flex-1 flex items-center gap-1">
                    <input
                      type="text"
                      placeholder="Hyperlink URL (https://...)"
                      value={proj.link || ''}
                      onChange={(e) => updateProject(pIdx, 'link', e.target.value)}
                      className="w-full px-2.5 py-1 text-xs font-mono text-[11px] rounded border border-slate-300"
                    />
                    {proj.link && (
                      <a
                        href={proj.link.startsWith('http') ? proj.link : `https://${proj.link}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1 text-blue-600 hover:text-blue-800"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={pIdx === 0}
                      onClick={() => moveProjectUp(pIdx)}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed rounded hover:bg-slate-100 cursor-pointer"
                      title="Move project up"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={pIdx === (tailoredPackage.tailoredResume.tailoredProjects?.length || 1) - 1}
                      onClick={() => moveProjectDown(pIdx)}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed rounded hover:bg-slate-100 cursor-pointer"
                      title="Move project down"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeProject(pIdx)}
                      className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 cursor-pointer"
                      title="Delete project"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <textarea
                  rows={3}
                  placeholder="Accomplishment bullets (one per line)..."
                  value={proj.bullets ? proj.bullets.join('\n') : ''}
                  onChange={(e) => updateProject(pIdx, 'bullets', e.target.value.split('\n'))}
                  className="w-full p-2 text-xs rounded border border-slate-300"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------- */}
      {/* COVER LETTER WORD PROCESSOR VIEW */}
      {/* ----------------------------------------------------------- */}
      {activeDocument === 'coverLetter' && (
        <div className="p-6 space-y-6">
          {coverLetterMode === 'structured' ? (
            <div className="space-y-5">
              {/* Header Info (Recipient & Date) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Recipient / Hiring Team
                  </label>
                  <input
                    type="text"
                    value={tailoredPackage.tailoredCoverLetter.recipient}
                    onChange={(e) => updateCoverLetterField('recipient', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Company Name
                  </label>
                  <input
                    type="text"
                    value={tailoredPackage.tailoredCoverLetter.companyName}
                    onChange={(e) => updateCoverLetterField('companyName', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Date
                  </label>
                  <input
                    type="text"
                    value={tailoredPackage.tailoredCoverLetter.date}
                    onChange={(e) => updateCoverLetterField('date', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                  />
                </div>
              </div>

              {/* Subject & Salutation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Subject Line (RE:)
                  </label>
                  <input
                    type="text"
                    value={tailoredPackage.tailoredCoverLetter.subjectLine || ''}
                    onChange={(e) => updateCoverLetterField('subjectLine', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300"
                    placeholder="RE: Application for Position"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Salutation
                  </label>
                  <input
                    type="text"
                    value={tailoredPackage.tailoredCoverLetter.salutation}
                    onChange={(e) => updateCoverLetterField('salutation', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 font-semibold"
                  />
                </div>
              </div>

              {/* Opening Paragraph */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-800">
                    Opening Paragraph (Hook & Alignment)
                  </label>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {countWords(tailoredPackage.tailoredCoverLetter.openingParagraph || '')} words
                  </span>
                </div>
                <AutoResizeTextarea
                  minRows={3}
                  value={tailoredPackage.tailoredCoverLetter.openingParagraph}
                  onChange={(e) => updateCoverLetterField('openingParagraph', e.target.value)}
                  className="w-full p-3 text-xs leading-relaxed rounded-xl border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Body Paragraphs */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-bold text-slate-800">
                      Body Paragraphs ({tailoredPackage.tailoredCoverLetter.bodyParagraphs?.length || 0})
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Personal story, accomplishments, and value proposition.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addBodyParagraph}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Paragraph
                  </button>
                </div>

                {tailoredPackage.tailoredCoverLetter.bodyParagraphs?.map((para, idx) => (
                  <div key={idx} className="relative group">
                    <div className="flex justify-between items-center mb-1 text-[11px] text-slate-500">
                      <span>Paragraph {idx + 1}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono">{countWords(para)} words</span>
                        <button
                          type="button"
                          onClick={() => removeBodyParagraph(idx)}
                          className="text-slate-400 hover:text-red-600 p-0.5 cursor-pointer"
                          title="Delete Paragraph"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <AutoResizeTextarea
                      minRows={3}
                      value={para}
                      onChange={(e) => updateBodyParagraph(idx, e.target.value)}
                      className="w-full p-3 text-xs leading-relaxed rounded-xl border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                ))}
              </div>

              {/* Closing Paragraph */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-800">
                    Closing Paragraph & Call to Action
                  </label>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {countWords(tailoredPackage.tailoredCoverLetter.closingParagraph || '')} words
                  </span>
                </div>
                <AutoResizeTextarea
                  minRows={2}
                  value={tailoredPackage.tailoredCoverLetter.closingParagraph}
                  onChange={(e) => updateCoverLetterField('closingParagraph', e.target.value)}
                  className="w-full p-3 text-xs leading-relaxed rounded-xl border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Sign-off & Sender */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-200">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Formal Sign-Off
                  </label>
                  <input
                    type="text"
                    value={tailoredPackage.tailoredCoverLetter.signOff}
                    onChange={(e) => updateCoverLetterField('signOff', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Sender Name
                  </label>
                  <input
                    type="text"
                    value={tailoredPackage.tailoredCoverLetter.senderName || profile.personalInfo.fullName}
                    onChange={(e) => updateCoverLetterField('senderName', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 font-bold text-slate-900"
                  />
                </div>
              </div>
            </div>
          ) : (
            /* Continuous Full-Text Editor Mode */
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">
                    Full Continuous Cover Letter Editor
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Edit the entire letter freely. Double line-breaks automatically create paragraphs.
                  </p>
                </div>
                <span className="text-xs font-mono font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                  {countWords(fullCoverLetterText)} words total
                </span>
              </div>

              <AutoResizeTextarea
                minRows={12}
                value={fullCoverLetterText}
                onChange={(e) => handleContinuousTextChange(e.target.value)}
                className="w-full p-4 text-xs font-sans leading-relaxed text-slate-800 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                placeholder="Type your cover letter text freely here..."
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
