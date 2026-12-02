import React, { useState } from 'react';
import { JobPostingData, MasterProfile, SkillsGroup } from '../types';
import { SAMPLE_JOB_POSTINGS } from '../data/sampleData';
import { AddSkillModal } from './AddSkillModal';
import { AutoResizeTextarea } from './AutoResizeTextarea';
import {
  Globe,
  FileText,
  Search,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Building2,
  Briefcase,
  MapPin,
  Tag,
  DollarSign,
  ChevronDown,
  ChevronUp,
  Plus,
  Check,
} from 'lucide-react';

interface JobScraperSectionProps {
  currentJob: JobPostingData | null;
  profile?: MasterProfile;
  onUpdateProfile?: (profile: MasterProfile) => void;
  onJobSelected: (job: JobPostingData) => void;
  onProceedToTailor: () => void;
}

export const JobScraperSection: React.FC<JobScraperSectionProps> = ({
  currentJob,
  profile,
  onUpdateProfile,
  onJobSelected,
  onProceedToTailor,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [textInput, setTextInput] = useState('');
  const [activeTab, setActiveTab] = useState<'url' | 'text'>('url');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showFullDetails, setShowFullDetails] = useState(false);
  const [selectedKeywordForModal, setSelectedKeywordForModal] = useState<string | null>(null);
  const [addedToast, setAddedToast] = useState<{ keyword: string; categoryName: string } | null>(null);

  const getKeywordStatus = (kw: string): { isAdded: boolean; categoryName?: string } => {
    if (!profile?.skills) return { isAdded: false };
    const lower = kw.toLowerCase().trim();
    for (const cat of profile.skills.categories) {
      if (cat.items.some((s) => s.toLowerCase() === lower)) {
        return { isAdded: true, categoryName: cat.category };
      }
    }
    return { isAdded: false };
  };

  const handleAddSkillFromModal = (skillName: string, categoryIndex: number) => {
    if (!profile || !onUpdateProfile) return;

    // Filter out skill if already exists anywhere to prevent duplicates
    const lower = skillName.toLowerCase().trim();
    const updatedCategories = profile.skills.categories.map((cat, idx) => {
        if (idx === categoryIndex) {
            return { ...cat, items: [...cat.items, skillName] };
        }
        return {
            ...cat,
            items: cat.items.filter((s) => s.toLowerCase() !== lower)
        };
    });

    const updatedProfile: MasterProfile = {
      ...profile,
      skills: {
        categories: updatedCategories,
      },
    };

    onUpdateProfile(updatedProfile);

    setAddedToast({
      keyword: skillName,
      categoryName: updatedCategories[categoryIndex].category,
    });

    setTimeout(() => {
      setAddedToast(null);
    }, 3000);
  };

  const handleScrape = async () => {
    setErrorMsg(null);
    if (activeTab === 'url' && !urlInput.trim()) {
      setErrorMsg('Please enter a job posting URL.');
      return;
    }
    if (activeTab === 'text' && !textInput.trim()) {
      setErrorMsg('Please paste the job description text.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/scrape-job', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          activeTab === 'url'
            ? { url: urlInput.trim() }
            : { rawText: textInput.trim() }
        ),
      });

      const data = await response.json();
      if (!data.success) {
        if (data.scrapeFailed) {
          // Switch tab to text automatically so user can paste without friction
          setActiveTab('text');
          setErrorMsg(data.message);
        } else {
          setErrorMsg(data.message || 'Failed to extract job posting details.');
        }
      } else {
        onJobSelected(data.job);
        setErrorMsg(null);
      }
    } catch (err: any) {
      setErrorMsg(
        err.message || 'Network error while attempting to analyze job posting.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSample = (sample: JobPostingData) => {
    setUrlInput(sample.url || '');
    onJobSelected(sample);
    setErrorMsg(null);
  };

  const updateCurrentJobField = (field: keyof JobPostingData, value: any) => {
    if (!currentJob) return;
    onJobSelected({
      ...currentJob,
      [field]: value,
    });
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 max-w-4xl mx-auto">
      {/* Section Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
          <Search className="w-4 h-4" />
          Step 2: Target Job Information
        </div>
        <h2 className="text-xl font-bold text-slate-900">
          Scrape Job Webpage or Paste Description
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Provide a job posting webpage link or paste the text. AI extracts the company name, role requirements, and ATS keywords to tailor your application.
        </p>
      </div>

      {/* Input Mode Selector */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3 mb-4">
        <button
          type="button"
          onClick={() => setActiveTab('url')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
            activeTab === 'url'
              ? 'bg-blue-50 text-blue-700'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          Scrape from Webpage URL
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('text')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
            activeTab === 'text'
              ? 'bg-blue-50 text-blue-700'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Paste Job Description Text
        </button>
      </div>

      {/* Input Area */}
      {activeTab === 'url' ? (
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Globe className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://company.com/careers/job-title or job board link..."
                className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                onKeyDown={(e) => e.key === 'Enter' && handleScrape()}
              />
            </div>
            <button
              type="button"
              onClick={handleScrape}
              disabled={isLoading || !urlInput.trim()}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg shadow-sm flex items-center gap-2 transition-colors cursor-pointer"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Scraping...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Extract Job
                </>
              )}
            </button>
          </div>

          {/* Quick Sample Links */}
          <div className="flex items-center gap-2 pt-1 text-xs text-slate-500">
            <span>Or test with a sample posting:</span>
            <button
              type="button"
              onClick={() => handleLoadSample(SAMPLE_JOB_POSTINGS[0])}
              className="text-blue-600 hover:underline font-medium cursor-pointer"
            >
              Stripe (Staff Software Engineer)
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => handleLoadSample(SAMPLE_JOB_POSTINGS[1])}
              className="text-blue-600 hover:underline font-medium cursor-pointer"
            >
              Vercel (Lead Full-Stack)
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <AutoResizeTextarea
            minRows={5}
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Paste the full job posting, requirements, and responsibilities here..."
            className="w-full p-3 text-xs leading-relaxed font-sans rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
          />
          <div className="flex justify-between items-center">
            <span className="text-xs text-slate-400">
              {textInput.length > 0 ? `${textInput.length} characters` : 'Paste the raw job description'}
            </span>
            <button
              type="button"
              onClick={handleScrape}
              disabled={isLoading || !textInput.trim()}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg shadow-sm flex items-center gap-2 transition-colors cursor-pointer"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Analyze Posting
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Error / Alert notice */}
      {errorMsg && (
        <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">{errorMsg}</div>
        </div>
      )}

      {/* Extracted Job Profile Card */}
      {currentJob && (
        <div className="mt-6 pt-6 border-t border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <h3 className="text-base font-bold text-slate-900">
                Extracted Target Role Details
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowFullDetails(!showFullDetails)}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
            >
              {showFullDetails ? 'Collapse details' : 'Show full requirements'}
              {showFullDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Quick Edit Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Company Name
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 absolute left-2.5 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={currentJob.companyName}
                  onChange={(e) => updateCurrentJobField('companyName', e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs font-semibold text-slate-900 rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Job Title
              </label>
              <div className="relative">
                <Briefcase className="w-4 h-4 absolute left-2.5 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={currentJob.jobTitle}
                  onChange={(e) => updateCurrentJobField('jobTitle', e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs font-semibold text-slate-900 rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Metadata badges */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mb-4 bg-slate-50 p-3 rounded-lg border border-slate-200">
            {currentJob.location && (
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {currentJob.location}
              </span>
            )}
            {currentJob.employmentType && (
              <span className="flex items-center gap-1">
                <span className="text-slate-400 font-bold">·</span>
                {currentJob.employmentType}
              </span>
            )}
            {currentJob.salaryRange && (
              <span className="flex items-center gap-1 text-emerald-700 font-medium">
                <DollarSign className="w-3.5 h-3.5" />
                {currentJob.salaryRange}
              </span>
            )}
          </div>

          {/* Detected ATS Keywords */}
          {currentJob.atsKeywords && currentJob.atsKeywords.length > 0 && (
            <div className="mb-5 p-3.5 bg-slate-50/80 rounded-xl border border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2.5">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-blue-600" />
                  Target ATS Keywords & Tools ({currentJob.atsKeywords.length})
                </span>
                <span className="text-[11px] text-slate-500 font-medium">
                  Click any keyword to add it to your Master Profile
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {currentJob.atsKeywords.map((kw, i) => {
                  const status = getKeywordStatus(kw);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSelectedKeywordForModal(kw)}
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer group shadow-2xs ${
                        status.isAdded
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-300 hover:border-emerald-400'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-blue-500 hover:text-blue-700 hover:bg-blue-50/60'
                      }`}
                      title={`Click to add "${kw}" to your Skills & Tools`}
                    >
                      <span>{kw}</span>
                      {status.isAdded ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-700 font-bold bg-emerald-100 px-1.5 py-0.2 rounded">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                          {status.categoryName}
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-slate-400 group-hover:text-blue-600 font-bold text-[11px]">
                          <Plus className="w-3 h-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Expanded Requirements & Responsibilities */}
          {showFullDetails && (
            <div className="space-y-4 pt-3 border-t border-slate-200 text-xs">
              <div>
                <h4 className="font-semibold text-slate-800 mb-1">Key Requirements</h4>
                <ul className="list-disc pl-4 space-y-1 text-slate-600">
                  {currentJob.keyRequirements.map((req, i) => (
                    <li key={i}>{req}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-semibold text-slate-800 mb-1">Responsibilities</h4>
                <ul className="list-disc pl-4 space-y-1 text-slate-600">
                  {currentJob.responsibilities.map((resp, i) => (
                    <li key={i}>{resp}</li>
                  ))}
                </ul>
              </div>

              {currentJob.summary && (
                <div>
                  <h4 className="font-semibold text-slate-800 mb-1">Role Summary</h4>
                  <p className="text-slate-600 leading-relaxed">{currentJob.summary}</p>
                </div>
              )}
            </div>
          )}

          {/* Action to proceed to tailor */}
          <div className="mt-5 pt-4 border-t border-slate-200 flex justify-end">
            <button
              type="button"
              onClick={onProceedToTailor}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-lg shadow-sm flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>Tailor Resume & Cover Letter for this Role</span>
              <Sparkles className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Add Skill to Category Modal */}
      {selectedKeywordForModal && profile && (
        <AddSkillModal
          isOpen={!!selectedKeywordForModal}
          keyword={selectedKeywordForModal}
          profile={profile}
          onClose={() => setSelectedKeywordForModal(null)}
          onAddSkill={handleAddSkillFromModal}
        />
      )}

      {/* Confirmation Toast */}
      {addedToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs font-medium border border-slate-700 animate-in slide-in-from-bottom duration-200">
          <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <Check className="w-3 h-3 stroke-[3]" />
          </div>
          <div>
            <span>
              Added <strong>"{addedToast.keyword}"</strong> to{' '}
              <strong className="text-blue-300">{addedToast.categoryName}</strong> in your Master Profile!
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
