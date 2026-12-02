import React, { useState, useEffect } from 'react';
import { MasterProfile, SkillsGroup } from '../types';
import {
  Code,
  Wrench,
  Users,
  Check,
  X,
  Plus,
  AlertCircle,
  Tag,
  ArrowRight,
} from 'lucide-react';

interface AddSkillModalProps {
  isOpen: boolean;
  keyword: string;
  profile: MasterProfile;
  onClose: () => void;
  onAddSkill: (skillName: string, categoryIndex: number) => void;
}

interface CategoryOption {
  index: number;
  title: string;
  subtitle: string;
  badgeColor: string;
  icon: React.ReactNode;
}

export const AddSkillModal: React.FC<AddSkillModalProps> = ({
  isOpen,
  keyword,
  profile,
  onClose,
  onAddSkill,
}) => {
  const [skillName, setSkillName] = useState(keyword);
  const [selectedCategoryIndex, setSelectedCategoryIndex] = useState<number>(0);

  useEffect(() => {
    setSkillName(keyword);
  }, [keyword, isOpen]);

  if (!isOpen) return null;

  const findExistingCategoryIndex = (name: string): number => {
    const clean = name.trim().toLowerCase();
    return profile.skills.categories.findIndex(cat => 
        cat.items.some(s => s.toLowerCase() === clean)
    );
  };

  const existingCategoryIndex = findExistingCategoryIndex(skillName);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillName.trim()) return;
    onAddSkill(skillName.trim(), selectedCategoryIndex);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-700">
              <Tag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Add Keyword to Skills & Tools
              </h3>
              <p className="text-xs text-slate-500">
                Save directly into your Master Profile for future resumes
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Skill or Tool Name
            </label>
            <input
              type="text"
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              className="w-full px-3.5 py-2 text-xs font-semibold text-slate-900 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g. Computer Systems Validation"
              autoFocus
            />
          </div>

          {existingCategoryIndex !== -1 && (
            <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2 text-xs text-amber-800">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Already in your profile under{' '}
                <strong className="capitalize">
                  {profile.skills.categories[existingCategoryIndex].category}
                </strong>
                . Selecting another category will relocate it.
              </span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Select Category in Skills & Tools:
            </label>
            <div className="space-y-2">
              {profile.skills.categories.map((cat, idx) => {
                const isSelected = selectedCategoryIndex === idx;
                return (
                  <div
                    key={idx}
                    onClick={() => setSelectedCategoryIndex(idx)}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/50 shadow-xs ring-1 ring-blue-600'
                        : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="p-1 rounded-md bg-white border border-slate-200 shadow-2xs">
                            <Tag className="w-4 h-4 text-slate-500"/>
                        </span>
                        <div>
                          <span className="text-xs font-bold text-slate-900 block">
                            {cat.category || 'Untitled'}
                          </span>
                        </div>
                      </div>
                      <div
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                          isSelected
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!skillName.trim()}
              className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add to {profile.skills.categories[selectedCategoryIndex].category || 'Selected'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
