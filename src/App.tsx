import React, { useState, useEffect } from 'react';
import { MasterProfile, JobPostingData, TailoredPackage } from './types';
import { DEFAULT_MASTER_PROFILE, SAMPLE_JOB_POSTINGS, normalizeMasterProfile } from './data/sampleData';
import { MasterProfileEditor } from './components/MasterProfileEditor';
import { JobScraperSection } from './components/JobScraperSection';
import { TailoringDashboard } from './components/TailoringDashboard';
import { DocumentStudio } from './components/DocumentStudio';
import { AuthProvider, useAuth } from './context/AuthContext';
import { UserAccountMenu } from './components/UserAccountMenu';
import { GenerationHistoryModal } from './components/GenerationHistoryModal';
import { SecurityStatusModal } from './components/SecurityStatusModal';
import { saveGenerationRecord } from './services/firestoreService';
import {
  FileText,
  Search,
  Sparkles,
  Download,
  CheckCircle,
  Briefcase,
  Layers,
  ArrowRight,
  History,
  ShieldCheck,
} from 'lucide-react';

type ActiveStep = 'profile' | 'job' | 'tailor' | 'export';

function MainApp() {
  const { user } = useAuth();

  // Load initial master profile from localStorage or fallback to sample
  const [profile, setProfile] = useState<MasterProfile>(() => {
    try {
      const saved =
        localStorage.getItem('quickapply_master_profile') ||
        localStorage.getItem('careercraft_master_profile');
      if (saved) {
        return normalizeMasterProfile(JSON.parse(saved));
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_MASTER_PROFILE;
  });

  const handleUpdateProfile = (newProfile: MasterProfile) => {
    setProfile(normalizeMasterProfile(newProfile));
  };

  // Target job posting (defaults to Stripe sample so user can immediately experiment)
  const [targetJob, setTargetJob] = useState<JobPostingData | null>(() => {
    try {
      const saved =
        localStorage.getItem('quickapply_target_job') ||
        localStorage.getItem('careercraft_target_job');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return SAMPLE_JOB_POSTINGS[0];
  });

  // Tailored application package
  const [tailoredPackage, setTailoredPackage] = useState<TailoredPackage | null>(() => {
    try {
      const saved =
        localStorage.getItem('quickapply_tailored_package') ||
        localStorage.getItem('careercraft_tailored_package');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return null;
  });

  const [currentStep, setCurrentStep] = useState<ActiveStep>('profile');
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);

  // Persist master profile changes
  useEffect(() => {
    try {
      localStorage.setItem('quickapply_master_profile', JSON.stringify(profile));
    } catch (e) {
      console.error(e);
    }
  }, [profile]);

  // Persist target job changes
  useEffect(() => {
    if (targetJob) {
      try {
        localStorage.setItem('quickapply_target_job', JSON.stringify(targetJob));
      } catch (e) {
        console.error(e);
      }
    }
  }, [targetJob]);

  // Persist tailored package changes
  useEffect(() => {
    if (tailoredPackage) {
      try {
        localStorage.setItem('quickapply_tailored_package', JSON.stringify(tailoredPackage));
      } catch (e) {
        console.error(e);
      }
    }
  }, [tailoredPackage]);

  // Handle newly generated package (also auto-save to cloud history if user is signed in)
  const handleTailoredGenerated = async (pkg: TailoredPackage) => {
    setTailoredPackage(pkg);
    setCurrentStep('export');

    if (user) {
      try {
        const title = `${targetJob?.jobTitle || pkg.tailoredResume.targetJobTitle || 'Tailored Application'} at ${targetJob?.companyName || 'Target Organization'}`;
        await saveGenerationRecord(user.uid, {
          title,
          job: targetJob,
          tailoredPackage: pkg,
        });
      } catch (err) {
        console.error('Failed to auto-save generation record:', err);
      }
    }
  };

  const steps: { id: ActiveStep; label: string; icon: React.ElementType; description: string }[] = [
    {
      id: 'profile',
      label: '1. Master Template',
      icon: Layers,
      description: 'Comprehensive profile & experiences',
    },
    {
      id: 'job',
      label: '2. Target Job Scraper',
      icon: Search,
      description: 'Extract from URL or description',
    },
    {
      id: 'tailor',
      label: '3. AI Tailoring',
      icon: Sparkles,
      description: 'Match ATS keywords & customize',
    },
    {
      id: 'export',
      label: '4. Document Studio & PDF',
      icon: Download,
      description: 'Preview & download named PDFs',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Application Navigation */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold shadow-xs">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-base leading-tight">
                  QuickApply AI
                </span>
                <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  ATS Studio
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-none mt-0.5">
                Targeted Resume & Cover Letter Builder
              </p>
            </div>
          </div>

          {/* Quick Target Job Indicator */}
          {targetJob && (
            <div className="hidden lg:flex items-center gap-2 text-xs bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
              <Briefcase className="w-3.5 h-3.5 text-blue-600" />
              <span className="font-semibold text-slate-800">{targetJob.jobTitle}</span>
              <span className="text-slate-400">@</span>
              <span className="font-semibold text-slate-700">{targetJob.companyName}</span>
            </div>
          )}

          {/* Header Action Items */}
          <div className="flex items-center gap-2.5">
            {/* Security & Encryption Status Button */}
            <button
              type="button"
              onClick={() => setIsSecurityModalOpen(true)}
              className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
              title="Security & 256-bit Encryption Audit"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Security</span>
            </button>

            {/* Generation History Button */}
            <button
              type="button"
              onClick={() => setIsHistoryModalOpen(true)}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Open Generation History"
            >
              <History className="w-3.5 h-3.5 text-purple-600" />
              <span className="hidden sm:inline">History</span>
            </button>

            {/* Quick jump to Document Studio if tailored package exists */}
            {tailoredPackage && (
              <button
                type="button"
                onClick={() => setCurrentStep('export')}
                className="hidden sm:flex px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-xl border border-blue-200 items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Studio</span>
              </button>
            )}

            {/* Google OAuth Account Menu */}
            <UserAccountMenu
              currentProfile={profile}
              onOpenHistory={() => setIsHistoryModalOpen(true)}
              onOpenSecurity={() => setIsSecurityModalOpen(true)}
            />
          </div>
        </div>

        {/* Step Navigation Bar */}
        <div className="border-t border-slate-100 bg-slate-50/80 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto flex items-center gap-1 overflow-x-auto py-2">
            {steps.map((s, idx) => {
              const Icon = s.icon;
              const isActive = currentStep === s.id;
              const isPast =
                s.id === 'profile' ||
                (s.id === 'job' && !!targetJob) ||
                (s.id === 'tailor' && !!tailoredPackage);

              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCurrentStep(s.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-white text-blue-700 shadow-xs border border-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${isActive ? 'text-blue-600' : 'text-slate-400'}`}
                  />
                  <span>{s.label}</span>
                  {isPast && !isActive && (
                    <CheckCircle className="w-3 h-3 text-emerald-500 ml-0.5" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Workspace Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {currentStep === 'profile' && (
          <MasterProfileEditor
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            onProceedToJob={() => setCurrentStep('job')}
          />
        )}

        {currentStep === 'job' && (
          <JobScraperSection
            currentJob={targetJob}
            profile={profile}
            onJobSelected={(job) => {
              setTargetJob(job);
            }}
            onProceedToTailor={() => setCurrentStep('tailor')}
          />
        )}

        {currentStep === 'tailor' && (
          <TailoringDashboard
            profile={profile}
            job={targetJob}
            tailoredPackage={tailoredPackage}
            onTailoredGenerated={handleTailoredGenerated}
            onProceedToExport={() => setCurrentStep('export')}
          />
        )}

        {currentStep === 'export' && (
          <DocumentStudio
            profile={profile}
            job={targetJob}
            tailoredPackage={tailoredPackage}
            onUpdateTailoredPackage={setTailoredPackage}
            onUpdateProfile={handleUpdateProfile}
            onOpenHistory={() => setIsHistoryModalOpen(true)}
          />
        )}
      </main>

      {/* Generation History Modal */}
      <GenerationHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        onLoadGeneration={(pkg, job) => {
          setTailoredPackage(pkg);
          if (job) setTargetJob(job);
          setCurrentStep('export');
        }}
        currentTailoredPackage={tailoredPackage}
        currentJob={targetJob}
      />

      {/* Security & Encryption Status Modal */}
      <SecurityStatusModal
        isOpen={isSecurityModalOpen}
        onClose={() => setIsSecurityModalOpen(false)}
        currentProfile={profile}
        onProfileRestored={(restored) => handleUpdateProfile(restored)}
      />

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700">QuickApply AI</span>
            <span>·</span>
            <span>Google OAuth, Cloud Firestore, AI Tailoring & Named PDF Export</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span>Client PDF Export Engine (Letter / A4)</span>
            <span>·</span>
            <span>Gemini 3.8 Flash</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
