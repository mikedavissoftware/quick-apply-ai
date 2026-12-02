import React, { useState } from 'react';
import { MasterProfile, JobPostingData, TailoredPackage } from '../types';
import {
  Sparkles,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  ArrowRight,
  TrendingUp,
  Cpu,
  Feather,
} from 'lucide-react';

interface TailoringDashboardProps {
  profile: MasterProfile;
  job: JobPostingData | null;
  tailoredPackage: TailoredPackage | null;
  onTailoredGenerated: (pkg: TailoredPackage) => void;
  onProceedToExport: () => void;
}

export const TailoringDashboard: React.FC<TailoringDashboardProps> = ({
  profile,
  job,
  tailoredPackage,
  onTailoredGenerated,
  onProceedToExport,
}) => {
  const [tone, setTone] = useState<string>('Executive & High-Impact');
  const [specialFocus, setSpecialFocus] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!job) {
      setErrorMsg('Please select or scrape a target job posting first (Step 2).');
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/tailor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          masterProfile: {
            ...profile,
            experiences: (profile.experiences || []).filter(
              (e) => e.includedInResume !== false
            ),
          },
          targetJob: job,
          options: {
            tone,
            specialFocus,
          },
        }),
      });

      const result = await response.json();
      if (!result.success || !result.data) {
        throw new Error(result.message || 'Failed to tailor application package.');
      }

      onTailoredGenerated(result.data);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to generate tailored documents.');
    } finally {
      setIsGenerating(false);
    }
  };

  const tones = [
    {
      id: 'Executive & High-Impact',
      label: 'Executive & High-Impact',
      desc: 'Authoritative, strategic, and metric-dense.',
      icon: TrendingUp,
    },
    {
      id: 'Technical & Systems-Focused',
      label: 'Technical & Systems-Focused',
      desc: 'Emphasizes architecture, tooling, and engineering craft.',
      icon: Cpu,
    },
    {
      id: 'Compelling & Narrative',
      label: 'Compelling & Narrative',
      desc: 'Story-driven, highlighting mission and customer empathy.',
      icon: Feather,
    },
  ];

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
          <Sparkles className="w-4 h-4" />
          Step 3: AI Tailoring Engine
        </div>
        <h2 className="text-xl font-bold text-slate-900">
          Targeted Resume & Cover Letter Customization
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Gemini analyzes your master profile against {job ? `${job.companyName}'s ${job.jobTitle}` : 'your target role'}, strategically positioning your experience to beat applicant tracking systems and capture executive recruiters.
        </p>
      </div>

      {/* Target Job Quick Summary Banner */}
      {job ? (
        <div className="p-3.5 bg-blue-50/70 border border-blue-200/80 rounded-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs">
          <div>
            <span className="font-semibold text-blue-950 text-sm">
              {job.jobTitle}
            </span>
            <span className="text-blue-800 font-medium ml-2">@ {job.companyName}</span>
            <p className="text-blue-700/80 mt-0.5">
              {job.atsKeywords?.length || 0} target ATS keywords detected
            </p>
          </div>
          <span className="px-2.5 py-1 bg-white text-blue-700 font-semibold rounded-md border border-blue-200 shadow-2xs">
            Ready to Tailor
          </span>
        </div>
      ) : (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
          ⚠️ Please select or scrape a target job in Step 2 before running the tailoring engine.
        </div>
      )}

      {/* Tone Options */}
      <div>
        <label className="block text-xs font-semibold text-slate-800 mb-2">
          Tailoring Tone & Narrative Voice
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {tones.map((t) => {
            const Icon = t.icon;
            const isSelected = tone === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTone(t.id)}
                className={`p-3 text-left rounded-lg border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Icon className={`w-4 h-4 ${isSelected ? 'text-blue-600' : 'text-slate-500'}`} />
                  <span className={`text-xs font-bold ${isSelected ? 'text-blue-900' : 'text-slate-800'}`}>
                    {t.label}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">
                  {t.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Candidate Focus Guidance */}
      <div>
        <label className="block text-xs font-semibold text-slate-800 mb-1">
          Special Candidate Emphasis (Optional)
        </label>
        <input
          type="text"
          value={specialFocus}
          onChange={(e) => setSpecialFocus(e.target.value)}
          placeholder="e.g. Highlight my Kafka streaming experience, P99 latency reduction, and team leadership..."
          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      {/* Generate Trigger */}
      <div className="pt-2">
        <button
          type="button"
          onClick={handleGenerate}
          disabled={isGenerating || !job}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-lg shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          {isGenerating ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Tailoring Resume & Cover Letter with Gemini AI...
            </>
          ) : (
            <>
              <Zap className="w-4 h-4 fill-white" />
              {tailoredPackage
                ? 'Regenerate Tailored Application Package'
                : 'Generate Tailored Resume & Cover Letter'}
            </>
          )}
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {/* ATS Analysis & Tailoring Breakdown Card */}
      {tailoredPackage && (
        <div className="mt-8 pt-6 border-t border-slate-200 space-y-5">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                ATS Compatibility & Keyword Alignment
              </div>
              <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                Target Role Optimization Report
              </h3>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <span className="text-2xl font-black text-emerald-600">
                  {tailoredPackage.atsAnalysis.matchScore}%
                </span>
                <span className="block text-[10px] uppercase font-semibold text-slate-500">
                  Match Score
                </span>
              </div>
            </div>
          </div>

          {/* Matched Keywords Grid */}
          <div>
            <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mb-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Integrated ATS Keywords ({tailoredPackage.atsAnalysis.matchedKeywords.length})
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {tailoredPackage.atsAnalysis.matchedKeywords.map((kw, i) => (
                <span
                  key={i}
                  className="text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded"
                >
                  ✓ {kw}
                </span>
              ))}
            </div>
          </div>

          {/* Strategic Highlights */}
          {tailoredPackage.atsAnalysis.keyTailoringHighlights?.length > 0 && (
            <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-xs">
              <h4 className="font-semibold text-slate-800 flex items-center gap-1.5 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                Strategic Optimizations Applied to Your Application
              </h4>
              <ul className="list-disc pl-4 space-y-1 text-slate-600">
                {tailoredPackage.atsAnalysis.keyTailoringHighlights.map((hl, i) => (
                  <li key={i}>{hl}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Interview Preparation Insights */}
          {tailoredPackage.atsAnalysis.interviewPreparationPoints &&
            tailoredPackage.atsAnalysis.interviewPreparationPoints.length > 0 && (
              <div className="bg-amber-50/70 p-3.5 rounded-lg border border-amber-200 text-xs">
                <h4 className="font-semibold text-amber-900 flex items-center gap-1.5 mb-2">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                  Recommended Interview Talking Points for {job?.companyName}
                </h4>
                <ul className="list-disc pl-4 space-y-1 text-amber-800">
                  {tailoredPackage.atsAnalysis.interviewPreparationPoints.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}

          {/* Continue button */}
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={onProceedToExport}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm rounded-lg shadow-sm flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>View Documents & Export PDFs</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
