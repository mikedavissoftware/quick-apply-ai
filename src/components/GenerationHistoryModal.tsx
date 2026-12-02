import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  SavedGeneration,
  getGenerationHistory,
  deleteGenerationRecord,
  saveGenerationRecord,
} from '../services/firestoreService';
import { TailoredPackage, JobPostingData } from '../types';
import {
  History,
  X,
  Clock,
  Building2,
  Briefcase,
  Trash2,
  ArrowRight,
  Sparkles,
  Search,
  Check,
  FileCheck,
  Download,
} from 'lucide-react';

interface GenerationHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadGeneration: (pkg: TailoredPackage, job: JobPostingData | null) => void;
  currentTailoredPackage?: TailoredPackage | null;
  currentJob?: JobPostingData | null;
}

export const GenerationHistoryModal: React.FC<GenerationHistoryModalProps> = ({
  isOpen,
  onClose,
  onLoadGeneration,
  currentTailoredPackage,
  currentJob,
}) => {
  const { user, signInWithGoogle } = useAuth();
  const [history, setHistory] = useState<SavedGeneration[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [saveSuccessToast, setSaveSuccessToast] = useState(false);
  const [isSavingCurrent, setIsSavingCurrent] = useState(false);

  const fetchHistory = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const items = await getGenerationHistory(user.uid);
      setHistory(items);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && user) {
      fetchHistory();
    }
  }, [isOpen, user]);

  if (!isOpen) return null;

  const handleSaveCurrent = async () => {
    if (!user || !currentTailoredPackage) return;
    setIsSavingCurrent(true);
    try {
      const title = `${currentJob?.jobTitle || currentTailoredPackage.tailoredResume.targetJobTitle || 'Tailored Application'} at ${currentJob?.companyName || 'Target Company'}`;
      await saveGenerationRecord(user.uid, {
        title,
        job: currentJob || null,
        tailoredPackage: currentTailoredPackage,
      });
      setSaveSuccessToast(true);
      setTimeout(() => setSaveSuccessToast(false), 2500);
      await fetchHistory();
    } catch (err) {
      console.error('Failed to save current generation:', err);
    } finally {
      setIsSavingCurrent(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;
    if (window.confirm('Are you sure you want to remove this generation from your history?')) {
      await deleteGenerationRecord(user.uid, id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const filteredHistory = history.filter((item) => {
    const q = searchQuery.toLowerCase();
    const titleMatch = item.title?.toLowerCase().includes(q);
    const companyMatch = item.job?.companyName?.toLowerCase().includes(q);
    const jobMatch = item.job?.jobTitle?.toLowerCase().includes(q);
    return titleMatch || companyMatch || jobMatch;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shadow-xs">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                Resume & Cover Letter Generation History
                {user && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    {history.length} saved
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-500">
                Access, restore, or export previously tailored documents saved to your Google account.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {!user ? (
            /* Unauthenticated Prompt */
            <div className="text-center py-12 px-4 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto shadow-xs border border-blue-100">
                <Sparkles className="w-7 h-7" />
              </div>
              <div className="max-w-md mx-auto">
                <h4 className="text-base font-bold text-slate-900">
                  Sign in with Google to Save Generation History
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Create an account using Google OAuth to store all your tailored resumes, cover letters, and master profile across devices in the cloud.
                </p>
              </div>
              <button
                type="button"
                onClick={signInWithGoogle}
                className="px-5 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl inline-flex items-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                Sign in with Google
              </button>
            </div>
          ) : (
            /* Authenticated Content */
            <div className="space-y-4">
              {/* Top Action & Search Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by role or company name..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-slate-50/50"
                  />
                </div>

                {/* Save current generation button */}
                {currentTailoredPackage && (
                  <button
                    type="button"
                    onClick={handleSaveCurrent}
                    disabled={isSavingCurrent}
                    className="px-3.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    {saveSuccessToast ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700 font-bold">Saved!</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        Save Current Generation
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Generations List */}
              {loading ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  Loading generation history from cloud...
                </div>
              ) : filteredHistory.length === 0 ? (
                <div className="text-center py-12 px-4 border border-dashed border-slate-200 rounded-2xl bg-slate-50">
                  <History className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <h4 className="text-xs font-bold text-slate-700">No Generations Found</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {searchQuery
                      ? 'No records match your search criteria.'
                      : 'Tailor a resume and cover letter in Step 3 to save it to your account history.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredHistory.map((item) => {
                    const matchScore = item.tailoredPackage.atsAnalysis?.matchScore ?? 85;
                    const formattedDate = new Date(item.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    });

                    return (
                      <div
                        key={item.id}
                        className="p-4 border border-slate-200 hover:border-blue-300 rounded-xl bg-white shadow-2xs hover:shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                              {item.title}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                                matchScore >= 80
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {matchScore}% Match
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                            {item.job?.companyName && (
                              <span className="flex items-center gap-1">
                                <Building2 className="w-3 h-3 text-slate-400" />
                                {item.job.companyName}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-400" />
                              {formattedDate}
                            </span>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onLoadGeneration(item.tailoredPackage, item.job);
                              onClose();
                            }}
                            className="px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                          >
                            <span>Load into Studio</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleDelete(item.id, e)}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 border border-slate-200 transition-colors cursor-pointer"
                            title="Delete record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
