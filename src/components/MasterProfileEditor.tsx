import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { MasterProfile, Experience, WorkMode, ProjectItem, CertificationItem, SkillsGroup } from '../types';
import { DEFAULT_MASTER_PROFILE, normalizeMasterProfile } from '../data/sampleData';
import { AutoResizeTextarea } from './AutoResizeTextarea';
import { GoogleDrivePickerModal } from './GoogleDrivePickerModal';
import { ImageCropModal } from './ImageCropModal';
import {
  User,
  Briefcase,
  GraduationCap,
  Wrench,
  FolderGit2,
  Sparkles,
  Plus,
  Trash2,
  RotateCcw,
  Check,
  Upload,
  AlertCircle,
  Camera,
  Image as ImageIcon,
  Link,
  ExternalLink,
  BookOpen,
  ChevronUp,
  ChevronDown,
  HardDrive,
  Save,
} from 'lucide-react';

interface MasterProfileEditorProps {
  profile: MasterProfile;
  onUpdateProfile: (profile: MasterProfile) => void;
  onProceedToJob: () => void;
}

const US_STATES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA", "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY"
];

export const MasterProfileEditor: React.FC<MasterProfileEditorProps> = ({
  profile: rawProfile,
  onUpdateProfile,
  onProceedToJob,
}) => {
  const { user } = useAuth();
  const profile = normalizeMasterProfile(rawProfile);
  const [activeSection, setActiveSection] = useState<
    'personal' | 'summary' | 'experience' | 'skills' | 'education' | 'projects'
  >('personal');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isDrivePickerOpen, setIsDrivePickerOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState(false);
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string | undefined>(undefined);
  const photoFileInputRef = useRef<HTMLInputElement>(null);
  const [profileName, setProfileName] = useState('Default');
  const [selectedProfileToLoad, setSelectedProfileToLoad] = useState<string>('');
  const [selectedProfileToDelete, setSelectedProfileToDelete] = useState<string>('');
  const [savedProfiles, setSavedProfiles] = useState<Record<string, MasterProfile>>({});

  useEffect(() => {
      const stored = JSON.parse(localStorage.getItem('saved_profiles') || '{}');
      setSavedProfiles(stored);
  }, []);

  const handleSaveProfile = () => {
      const savedProfiles = JSON.parse(localStorage.getItem('saved_profiles') || '{}');
      savedProfiles[profileName] = profile;
      localStorage.setItem('saved_profiles', JSON.stringify(savedProfiles));
      setSavedProfiles(savedProfiles);
      alert(`Profile "${profileName}" saved!`);
  };

  const handleLoadProfile = (name: string) => {
      const profiles = JSON.parse(localStorage.getItem('saved_profiles') || '{}');
      if (profiles[name]) {
          onUpdateProfile(profiles[name]);
          setProfileName(name);
      }
  };

  const performDeleteProfile = (name: string) => {
      const raw = localStorage.getItem('saved_profiles');
      const allProfiles = raw ? JSON.parse(raw) : {};
      
      if (allProfiles[name]) {
        delete allProfiles[name];
        localStorage.setItem('saved_profiles', JSON.stringify(allProfiles));
        setSavedProfiles({ ...allProfiles });
        
        if (selectedProfileToDelete === name) {
          setSelectedProfileToDelete('');
        }
        if (selectedProfileToLoad === name) {
          setSelectedProfileToLoad('');
        }
        alert(`Profile "${name}" deleted!`);
      } else {
        alert(`Profile "${name}" not found in database.`);
      }
      setIsDeleteModalOpen(false);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (base64) {
        setCropImageSrc(base64);
        setIsCropModalOpen(true);
      }
    };
    reader.readAsDataURL(file);
    if (photoFileInputRef.current) photoFileInputRef.current.value = '';
  };

  const handleCancelCrop = () => {
    setIsCropModalOpen(false);
    setCropImageSrc(undefined);
  };

  const handleCropComplete = (croppedDataUrl: string) => {
    onUpdateProfile({
      ...profile,
      personalInfo: {
        ...profile.personalInfo,
        photoUrl: croppedDataUrl,
        showPhoto: true,
      },
    });
    setIsCropModalOpen(false);
  };

  const handleRemovePhoto = () => {
    onUpdateProfile({
      ...profile,
      personalInfo: {
        ...profile.personalInfo,
        photoUrl: undefined,
        showPhoto: false,
      },
    });
    if (photoFileInputRef.current) photoFileInputRef.current.value = '';
  };

  const handlePersonalInfoChange = (field: string, value: string) => {
    let processedValue = value;
    if (field === 'phone') {
      const cleaned = value.replace(/\D/g, '');
      const match = cleaned.match(/^(\d{3})(\d{3})(\d{4})$/);
      if (match) {
        processedValue = `(${match[1]}) ${match[2]}-${match[3]}`;
      }
    }
    onUpdateProfile({
      ...profile,
      personalInfo: {
        ...profile.personalInfo,
        [field]: processedValue,
      },
    });
  };

  const handleApplyDefaults = () => {
    const updatedPersonalInfo = { ...profile.personalInfo };
    if (!updatedPersonalInfo.linkedin) updatedPersonalInfo.linkedin = 'http://linkedin.com/in/';
    if (!updatedPersonalInfo.github) updatedPersonalInfo.github = 'https://github.com/';
    onUpdateProfile({ ...profile, personalInfo: updatedPersonalInfo });
  };

  const handleAddExperience = () => {
    const newExp: Experience = {
      id: `exp-${Date.now()}`,
      company: 'New Company',
      title: 'Job Title',
      location: 'City, State',
      workMode: 'On-site',
      startDate: '2023',
      endDate: 'Present',
      isCurrent: true,
      bullets: [
        'Spearheaded key project leading to measurable business improvement.',
      ],
    };
    onUpdateProfile({
      ...profile,
      experiences: [newExp, ...profile.experiences],
    });
  };

  const handleUpdateExperience = (
    index: number,
    field: keyof Experience,
    value: any
  ) => {
    const updated = [...profile.experiences];
    updated[index] = { ...updated[index], [field]: value };
    onUpdateProfile({ ...profile, experiences: updated });
  };

  const handleRemoveExperience = (index: number) => {
    const updated = profile.experiences.filter((_, i) => i !== index);
    onUpdateProfile({ ...profile, experiences: updated });
  };

  const handleAddBullet = (expIndex: number) => {
    const updated = [...profile.experiences];
    updated[expIndex].bullets.push('Accomplished [X] as measured by [Y] by doing [Z].');
    onUpdateProfile({ ...profile, experiences: updated });
  };

  const handleUpdateBullet = (
    expIndex: number,
    bulletIndex: number,
    text: string
  ) => {
    const updated = [...profile.experiences];
    updated[expIndex].bullets[bulletIndex] = text;
    onUpdateProfile({ ...profile, experiences: updated });
  };

  const handleRemoveBullet = (expIndex: number, bulletIndex: number) => {
    const updated = [...profile.experiences];
    updated[expIndex].bullets = updated[expIndex].bullets.filter(
      (_, i) => i !== bulletIndex
    );
    onUpdateProfile({ ...profile, experiences: updated });
  };

  const handleAddProject = () => {
    const newProj: ProjectItem = {
      id: `proj-${Date.now()}`,
      name: '',
      subtitle: '',
      bullets: [],
      technologies: [],
      link: '',
    };
    onUpdateProfile({
      ...profile,
      projects: [...profile.projects, newProj],
    });
  };

  const handleRemoveProject = (index: number) => {
    const updated = profile.projects.filter((_, i) => i !== index);
    onUpdateProfile({ ...profile, projects: updated });
  };

  const handleAddCertification = () => {
    const newCert: CertificationItem = {
      id: `cert-${Date.now()}`,
      name: '',
      issuer: '',
      year: new Date().getFullYear().toString(),
    };
    onUpdateProfile({
      ...profile,
      certifications: [...profile.certifications, newCert],
    });
  };

  const handleRemoveCertification = (index: number) => {
    const updated = profile.certifications.filter((_, i) => i !== index);
    onUpdateProfile({ ...profile, certifications: updated });
  };

  // AI Resume Text Parsing
  const handleParseResumeText = async () => {
    if (!importText.trim()) return;
    setIsParsing(true);
    setImportError(null);
    try {
      const response = await fetch('/api/parse-resume-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText: importText }),
      });
      const data = await response.json();
      if (data.success && data.profile) {
        const mergedProfile = normalizeMasterProfile({
          ...profile,
          ...data.profile,
          personalInfo: {
            ...profile.personalInfo,
            ...data.profile.personalInfo,
          },
          experiences: data.profile.experiences?.length
            ? data.profile.experiences.map((e: any, idx: number) => ({
                id: `parsed-${idx}-${Date.now()}`,
                company: e.company || 'Company',
                title: e.title || 'Role',
                location: e.location || '',
                workMode:
                  e.workMode ||
                  (e.location?.toLowerCase().includes('remote')
                    ? 'Remote'
                    : e.location?.toLowerCase().includes('hybrid')
                    ? 'Hybrid'
                    : 'On-site'),
                startDate: e.startDate || '',
                endDate: e.endDate || '',
                isCurrent: e.isCurrent || false,
                bullets: Array.isArray(e.bullets) ? e.bullets : [],
              }))
            : profile.experiences,
          education: data.profile.education?.length
            ? data.profile.education.map((ed: any, idx: number) => ({
                id: `parsed-edu-${idx}`,
                institution: ed.institution || '',
                degree: ed.degree || '',
                fieldOfStudy: ed.fieldOfStudy || '',
                graduationDate: ed.graduationDate || '',
                honorsOrGpa: ed.honorsOrGpa || '',
              }))
            : profile.education,
          skills: {
            categories: data.profile.skills?.categories || profile.skills.categories,
          },
          projects: data.profile.projects?.length
            ? data.profile.projects.map((p: any, idx: number) => ({
                id: `parsed-proj-${idx}`,
                name: p.name || 'Project',
                description: p.description || '',
                technologies: Array.isArray(p.technologies) ? p.technologies : [],
                link: p.link || '',
              }))
            : profile.projects,
          certifications: data.profile.certifications?.length
            ? data.profile.certifications.map((c: any, idx: number) => ({
                id: `parsed-cert-${idx}`,
                name: c.name || '',
                issuer: c.issuer || '',
                year: c.year || '',
              }))
            : profile.certifications,
        });
        onUpdateProfile(mergedProfile);
        setIsImportModalOpen(false);
        setImportText('');
        setSaveToast(true);
        setTimeout(() => setSaveToast(false), 3000);
      } else {
        setImportError(data.message || 'Could not parse resume text.');
      }
    } catch (err: any) {
      setImportError(err.message || 'Failed to connect to parser service.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleResetToSample = () => {
    if (
      window.confirm(
        'Reset master profile to the sample candidate (Alex Morgan)? Any unsaved custom edits will be replaced.'
      )
    ) {
      onUpdateProfile(DEFAULT_MASTER_PROFILE);
    }
  };

  const handleMoveProjectUp = (index: number) => {
    if (index <= 0) return;
    const updated = [...profile.projects];
    const temp = updated[index];
    updated[index] = updated[index - 1];
    updated[index - 1] = temp;
    onUpdateProfile({ ...profile, projects: updated });
  };

  const handleMoveProjectDown = (index: number) => {
    if (index >= profile.projects.length - 1) return;
    const updated = [...profile.projects];
    const temp = updated[index];
    updated[index] = updated[index + 1];
    updated[index + 1] = temp;
    onUpdateProfile({ ...profile, projects: updated });
  };

  const handleMoveExperienceUp = (index: number) => {
    if (index <= 0) return;
    const updated = [...profile.experiences];
    const temp = updated[index];
    updated[index] = updated[index - 1];
    updated[index - 1] = temp;
    onUpdateProfile({ ...profile, experiences: updated });
  };

  const handleMoveExperienceDown = (index: number) => {
    if (index >= profile.experiences.length - 1) return;
    const updated = [...profile.experiences];
    const temp = updated[index];
    updated[index] = updated[index + 1];
    updated[index + 1] = temp;
    onUpdateProfile({ ...profile, experiences: updated });
  };

  const handleMoveEducationUp = (index: number) => {
    if (index <= 0) return;
    const updated = [...profile.education];
    const temp = updated[index];
    updated[index] = updated[index - 1];
    updated[index - 1] = temp;
    onUpdateProfile({ ...profile, education: updated });
  };

  const handleMoveEducationDown = (index: number) => {
    if (index >= profile.education.length - 1) return;
    const updated = [...profile.education];
    const temp = updated[index];
    updated[index] = updated[index + 1];
    updated[index + 1] = temp;
    onUpdateProfile({ ...profile, education: updated });
  };

  const handleAddSkillsCategory = () => {
    onUpdateProfile({
      ...profile,
      skills: {
        ...profile.skills,
        categories: [
          ...(profile.skills?.categories || []),
          { category: 'New Category', items: [] },
        ],
      },
    });
  };

  const handleRemoveSkillsCategory = (index: number) => {
    onUpdateProfile({
      ...profile,
      skills: {
        ...profile.skills,
        categories: (profile.skills?.categories || []).filter((_, i) => i !== index),
      },
    });
  };

  const handleMoveSkillsCategoryUp = (index: number) => {
    if (index <= 0) return;
    const updatedCategories = [...(profile.skills?.categories || [])];
    const temp = updatedCategories[index];
    updatedCategories[index] = updatedCategories[index - 1];
    updatedCategories[index - 1] = temp;
    onUpdateProfile({ ...profile, skills: { ...profile.skills, categories: updatedCategories } });
  };

  const handleMoveSkillsCategoryDown = (index: number) => {
    const categories = profile.skills?.categories || [];
    if (index >= categories.length - 1) return;
    const updatedCategories = [...categories];
    const temp = updatedCategories[index];
    updatedCategories[index] = updatedCategories[index + 1];
    updatedCategories[index + 1] = temp;
    onUpdateProfile({ ...profile, skills: { ...profile.skills, categories: updatedCategories } });
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 max-w-4xl mx-auto">
      {/* Header and Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 pb-5 mb-6">
        <div className="flex-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
            <User className="w-4 h-4" />
            Step 1: Comprehensive Master Profile
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Master Resume & Cover Letter Template
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Your master database of all work history, metrics, and skills. AI selects and sharpens relevant pieces for each job.
          </p>
        </div>

        <div className="flex-1 flex flex-col gap-2">
          <div className="flex items-center gap-1.5">
            <select
              value={selectedProfileToLoad}
              onChange={(e) => setSelectedProfileToLoad(e.target.value)}
              className="px-2 py-1.5 text-xs rounded-lg border border-slate-300 w-32"
            >
              <option value="" disabled>Load Profile...</option>
              {Object.keys(savedProfiles).map(name => (
                  <option key={name} value={name}>{name}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => handleLoadProfile(selectedProfileToLoad)}
              disabled={!selectedProfileToLoad}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              Load
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <select
              value={selectedProfileToDelete}
              onChange={(e) => setSelectedProfileToDelete(e.target.value)}
              className="px-2 py-1.5 text-xs rounded-lg border border-slate-300 w-32"
            >
              <option value="" disabled>Delete Profile...</option>
              {Object.keys(savedProfiles).map(name => (
                  <option key={name} value={name}>{name}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                if (selectedProfileToDelete) {
                  setIsDeleteModalOpen(true);
                } else {
                  alert('Please select a profile to delete.');
                }
              }}
              className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-300 rounded-lg transition-colors cursor-pointer"
            >
              Delete
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <input 
              type="text" 
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="px-2 py-1.5 text-xs rounded-lg border border-slate-300 w-32"
              placeholder="Profile Name"
            />
            <button
              type="button"
              onClick={handleSaveProfile}
              className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-300 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Profile
            </button>
          </div>
          <div>
            <button
              type="button"
              onClick={() => setIsDrivePickerOpen(true)}
              className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
              title="Import Google Docs, PDF, or Word documents from Google Drive"
            >
              <HardDrive className="w-3.5 h-3.5 text-emerald-600" />
              Import from Google Drive
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Confirm Deletion</h3>
            <p className="text-sm text-slate-600 mb-6">
              Are you sure you want to delete the profile "<span className="font-semibold">{selectedProfileToDelete}</span>"? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => performDeleteProfile(selectedProfileToDelete)}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors cursor-pointer"
              >
                Delete Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {saveToast && (
        <div className="mb-4 p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          Master profile successfully updated!
        </div>
      )}

      {/* Navigation tabs between sections */}
      <div className="flex flex-wrap gap-1 border-b border-slate-200 pb-3 mb-6">
        <button
          type="button"
          onClick={() => setActiveSection('personal')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeSection === 'personal'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          Personal Info
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('summary')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeSection === 'summary'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Summary & Bio
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('experience')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeSection === 'experience'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          Work Experience ({(profile.experiences || []).length})
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('skills')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeSection === 'skills'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          Skills & Tools
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('education')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeSection === 'education'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <GraduationCap className="w-3.5 h-3.5" />
          Education
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('projects')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeSection === 'projects'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <FolderGit2 className="w-3.5 h-3.5" />
          Projects & Certs
        </button>
      </div>

      {/* SECTION 1: Personal Info */}
      {activeSection === 'personal' && (
        <div className="space-y-4">
          {/* Profile Photo Uploader Card */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {profile.personalInfo.photoUrl ? (
                <img
                  src={profile.personalInfo.photoUrl}
                  alt={profile.personalInfo.fullName}
                  className={`w-14 h-14 object-cover border-2 border-white shadow-xs ${
                    profile.personalInfo.photoShape === 'circle'
                      ? 'rounded-full'
                      : profile.personalInfo.photoShape === 'rounded'
                      ? 'rounded-xl'
                      : 'rounded-none'
                  }`}
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-slate-200 flex items-center justify-center text-slate-400">
                  <ImageIcon className="w-6 h-6" />
                </div>
              )}
              <div>
                <span className="text-xs font-bold text-slate-800 block">
                  Profile Picture
                </span>
                <label className="flex items-center gap-2 mt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={profile.personalInfo.showPhoto ?? true}
                    onChange={(e) =>
                      onUpdateProfile({
                        ...profile,
                        personalInfo: {
                          ...profile.personalInfo,
                          showPhoto: e.target.checked,
                        },
                      })
                    }
                    className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5 cursor-pointer"
                  />
                  <span className="text-[11px] text-slate-600">
                    Include photo on resume
                  </span>
                </label>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <input
                ref={photoFileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => photoFileInputRef.current?.click()}
                className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-white hover:bg-blue-50 rounded-lg border border-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-blue-600" />
                <span>{profile.personalInfo.photoUrl ? 'Change Photo' : 'Upload Photo'}</span>
              </button>
              
              {user?.photoURL && (
                <button
                  type="button"
                  onClick={() => onUpdateProfile({...profile, personalInfo: {...profile.personalInfo, photoUrl: user.photoURL ?? undefined, showPhoto: true}})}
                  className="px-3 py-1.5 text-xs font-medium text-emerald-700 bg-white hover:bg-emerald-50 rounded-lg border border-emerald-300 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-emerald-600" />
                  Import Google Photo
                </button>
              )}

              {profile.personalInfo.photoUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded border border-slate-200 bg-white hover:bg-red-50 transition-colors cursor-pointer"
                  title="Remove photo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {isCropModalOpen && (
              <ImageCropModal
                isOpen={isCropModalOpen}
                imageSrc={cropImageSrc}
                onClose={handleCancelCrop}
                onCropComplete={handleCropComplete}
              />
            )}

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={profile.personalInfo.fullName}
                onChange={(e) => handlePersonalInfoChange('fullName', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Preferred Name
              </label>
              <input
                type="text"
                value={profile.personalInfo.preferredName || ''}
                onChange={(e) => handlePersonalInfoChange('preferredName', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pronouns
              </label>
              <select
                value={profile.personalInfo.pronouns || ''}
                onChange={(e) => handlePersonalInfoChange('pronouns', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
              >
                <option value="">Select Pronouns</option>
                <option value="She/Her">She/Her</option>
                <option value="He/Him">He/Him</option>
                <option value="They/Them">They/Them</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Current Title / Headline
              </label>
              <input
                type="text"
                value={profile.personalInfo.currentTitle}
                onChange={(e) => handlePersonalInfoChange('currentTitle', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={profile.personalInfo.email}
                onChange={(e) => handlePersonalInfoChange('email', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                value={profile.personalInfo.phone}
                onChange={(e) => handlePersonalInfoChange('phone', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                City
              </label>
              <input
                type="text"
                value={profile.personalInfo.city}
                onChange={(e) => handlePersonalInfoChange('city', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                State
              </label>
              <select
                value={profile.personalInfo.state}
                onChange={(e) => handlePersonalInfoChange('state', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
              >
                <option value="">Select State</option>
                {US_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                LinkedIn Profile URL
              </label>
              <input
                type="text"
                value={profile.personalInfo.linkedin}
                onChange={(e) => handlePersonalInfoChange('linkedin', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                GitHub Profile URL
              </label>
              <input
                type="text"
                value={profile.personalInfo.github || ''}
                onChange={(e) => handlePersonalInfoChange('github', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Personal Website / Portfolio
              </label>
              <input
                type="text"
                value={profile.personalInfo.portfolio || ''}
                onChange={(e) => handlePersonalInfoChange('portfolio', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: Master Summary & Detailed Biography */}
      {activeSection === 'summary' && (
        <div className="space-y-6">
          {/* Card 1: Professional Career Summary (Resume) */}
          <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-2 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Professional Career Summary (for Resume)
                </h3>
              </div>
              <span className="text-[11px] text-slate-400">
                Tailored into your resume profile
              </span>
            </div>
            <p className="text-xs text-slate-500">
              High-level overview of your background, core areas of technical expertise, and primary career metrics.
            </p>
            <AutoResizeTextarea
              minRows={3}
              value={profile.professionalSummary}
              onChange={(e) =>
                onUpdateProfile({ ...profile, professionalSummary: e.target.value })
              }
              className="w-full p-3 text-xs leading-relaxed rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-800"
              placeholder="Write a high-level overview of your background, core areas of expertise, and biggest career metrics..."
            />
          </div>

          {/* Card 2: Detailed Personal Biography & Story (Cover Letter) */}
          <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-purple-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Detailed Personal Biography & Backstory (for Cover Letter)
                </h3>
              </div>
              <span className="text-[11px] text-purple-700 font-semibold bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                AI Cover Letter Source
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Provide an in-depth biography about yourself. The AI Cover Letter Engine draws directly from this narrative to craft authentic, deeply personal cover letters with genuine human storytelling.
            </p>

            <div className="p-3 bg-purple-50/60 border border-purple-200/80 rounded-lg text-xs text-purple-900 space-y-1">
              <span className="font-bold flex items-center gap-1.5 text-purple-950">
                💡 Recommended details to include in your biography:
              </span>
              <ul className="list-disc pl-4 space-y-0.5 text-purple-800 text-[11px]">
                <li>Your personal origin story: What sparked your passion for this career or industry?</li>
                <li>Your proudest career breakthroughs, complex challenges solved, or impactful moments.</li>
                <li>Your core work philosophy, craftsmanship standards, and approach to teamwork.</li>
                <li>The types of missions, technologies, or societal problems that genuinely excite you.</li>
              </ul>
            </div>

            {/* Biography remains an adjustable box per user request */}
            <textarea
              rows={8}
              value={profile.detailedBiography || ''}
              onChange={(e) =>
                onUpdateProfile({ ...profile, detailedBiography: e.target.value })
              }
              className="w-full p-3 text-xs leading-relaxed rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-800 resize-y min-h-[160px]"
              placeholder="Tell your story: Describe your journey, personal motivation, defining experiences, work philosophy, and the unique perspective you bring to engineering and problem solving..."
            />
            <div className="flex justify-between items-center text-[11px] text-slate-400">
              <span>Used by Step 3 (AI Tailoring Engine) when generating custom cover letters.</span>
              <span>{(profile.detailedBiography || '').length} characters</span>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: Work Experience */}
      {activeSection === 'experience' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <span className="text-xs text-slate-500 font-medium">
              List all past roles and achievements. AI prioritizes and sharpens relevant bullets.
            </span>
            <button
              type="button"
              onClick={handleAddExperience}
              className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Position
            </button>
          </div>

          {profile.experiences.map((exp, expIdx) => (
            <div
              key={exp.id || expIdx}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3 relative group"
            >
              <div className="flex justify-between items-start">
                <label className="flex items-center gap-2 mb-2">
                  <input
                    type="checkbox"
                    checked={exp.includedInResume !== false}
                    onChange={(e) =>
                      handleUpdateExperience(expIdx, 'includedInResume', e.target.checked)
                    }
                    className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5 cursor-pointer"
                  />
                  <span className="text-[11px] font-semibold text-slate-700">
                    Include on final resume
                  </span>
                </label>
                <div className="flex items-center gap-1 z-10">
                  <button
                    type="button"
                    disabled={expIdx === 0}
                    onClick={() => handleMoveExperienceUp(expIdx)}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-200"
                    title="Move up"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={expIdx === profile.experiences.length - 1}
                    onClick={() => handleMoveExperienceDown(expIdx)}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-200"
                    title="Move down"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveExperience(expIdx)}
                    className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-red-100"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-start">
                <div className="grid grid-cols-1 gap-3 flex-1 mr-4">
                  {/* Job Title */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      Job Title
                    </label>
                    <input
                      type="text"
                      value={exp.title}
                      onChange={(e) =>
                        handleUpdateExperience(expIdx, 'title', e.target.value)
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                    />
                  </div>
                  
                  {/* Company // Industry */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                        Company
                      </label>
                      <input
                        type="text"
                        value={exp.company}
                        onChange={(e) =>
                          handleUpdateExperience(expIdx, 'company', e.target.value)
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                        Industry
                      </label>
                      <input
                        type="text"
                        value={exp.industry || ''}
                        onChange={(e) =>
                          handleUpdateExperience(expIdx, 'industry', e.target.value)
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                      />
                    </div>
                  </div>

                  {/* Location // Work Mode */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                          City
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. San Francisco"
                          value={exp.city || ''}
                          onChange={(e) =>
                            handleUpdateExperience(expIdx, 'city', e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                          State
                        </label>
                        <select
                          value={exp.state || 'CA'}
                          onChange={(e) =>
                            handleUpdateExperience(expIdx, 'state', e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                        >
                          {US_STATES.map((state) => (
                            <option key={state} value={state}>
                              {state}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                        Work Mode
                      </label>
                      <div className="flex rounded-md border border-slate-300 p-0.5 bg-slate-100 h-[34px] items-center gap-0.5">
                        {(['On-site', 'Hybrid', 'Remote'] as const).map((mode) => {
                          const isSelected = (exp.workMode || 'On-site') === mode;
                          return (
                            <button
                              key={mode}
                              type="button"
                              onClick={() =>
                                handleUpdateExperience(expIdx, 'workMode', mode)
                              }
                              className={`flex-1 py-1 text-xs font-medium rounded transition-all cursor-pointer text-center ${
                                isSelected
                                  ? 'bg-white text-blue-700 shadow-2xs font-semibold'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {mode}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  
                  {/* Dates */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                        Start Date
                      </label>
                      <div className="flex gap-1.5">
                        <select
                          value={exp.startMonth || ''}
                          onChange={(e) => handleUpdateExperience(expIdx, 'startMonth', e.target.value)}
                          className="w-1/2 px-2 py-1 text-xs rounded border border-slate-300 bg-white"
                        >
                          <option value="">Month</option>
                          {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                        <select
                          value={exp.startYear || ''}
                          onChange={(e) => handleUpdateExperience(expIdx, 'startYear', e.target.value)}
                          className="w-1/2 px-2 py-1 text-xs rounded border border-slate-300 bg-white"
                        >
                          <option value="">Year</option>
                          {Array.from({ length: 50 }, (_, i) => new Date().getFullYear() - i).map(y => <option key={y} value={y.toString()}>{y}</option>)}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                        End Date
                      </label>
                      <div className="flex gap-1.5">
                        <select
                          value={exp.endMonth || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            handleUpdateExperience(expIdx, 'endMonth', val);
                            if (val === 'Present') {
                                handleUpdateExperience(expIdx, 'isCurrent', true);
                            } else if (exp.isCurrent) {
                                handleUpdateExperience(expIdx, 'isCurrent', false);
                            }
                          }}
                          className="w-1/2 px-2 py-1 text-xs rounded border border-slate-300 bg-white"
                        >
                          <option value="">Month</option>
                          {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'Present'].map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                        <select
                          value={exp.endYear || ''}
                          onChange={(e) => handleUpdateExperience(expIdx, 'endYear', e.target.value)}
                          className="w-1/2 px-2 py-1 text-xs rounded border border-slate-300 bg-white"
                        >
                          <option value="">Year</option>
                          {Array.from({ length: 50 }, (_, i) => new Date().getFullYear() - i).map(y => <option key={y} value={y.toString()}>{y}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bullet Points */}
              <div className="pt-2 border-t border-slate-200">
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-[11px] font-semibold text-slate-700">
                    Accomplishment Bullets ({exp.bullets?.length || 0})
                  </label>
                  <button
                    type="button"
                    onClick={() => handleAddBullet(expIdx)}
                    className="text-[11px] text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Add Bullet
                  </button>
                </div>

                <div className="space-y-1.5">
                  {(exp.bullets || []).map((bullet, bIdx) => (
                    <div key={bIdx} className="flex items-start gap-2">
                      <span className="text-slate-400 text-xs mt-1.5">•</span>
                      <AutoResizeTextarea
                        minRows={1}
                        value={bullet}
                        onChange={(e) =>
                          handleUpdateBullet(expIdx, bIdx, e.target.value)
                        }
                        className="flex-1 p-2 text-xs leading-normal rounded border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveBullet(expIdx, bIdx)}
                        className="p-1 text-slate-300 hover:text-red-500 transition-colors mt-1 cursor-pointer"
                        title="Delete bullet"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SECTION 4: Skills */}
      {activeSection === 'skills' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-slate-900">Skill Categories</h3>
            <button
              type="button"
              onClick={handleAddSkillsCategory}
              className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Category
            </button>
          </div>

          {(profile.skills.categories || []).map((cat, idx) => (
            <div key={idx} className="space-y-2 p-4 bg-slate-50 border border-slate-200 rounded-xl relative group">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-700">Category Name</label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleMoveSkillsCategoryUp(idx)}
                    disabled={idx === 0}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-200 cursor-pointer"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveSkillsCategoryDown(idx)}
                    disabled={idx === profile.skills.categories.length - 1}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-200 cursor-pointer"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkillsCategory(idx)}
                    className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-red-100 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={cat.category || ''}
                onChange={(e) => {
                  const updated = [...profile.skills.categories];
                  updated[idx].category = e.target.value;
                  onUpdateProfile({ ...profile, skills: { ...profile.skills, categories: updated } });
                }}
                className="w-full p-2 text-xs rounded border border-slate-300"
              />
              <textarea
                rows={3}
                value={(cat.items || []).join(', ')}
                onChange={(e) => {
                  const updated = [...profile.skills.categories];
                  updated[idx].items = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                  onUpdateProfile({ ...profile, skills: { ...profile.skills, categories: updated } });
                }}
                className="w-full p-2.5 text-xs rounded-lg border border-slate-300"
                placeholder="Skill 1, Skill 2, Skill 3..."
              />
            </div>
          ))}
        </div>
      )}

      {/* SECTION 5: Education & Certifications */}
      {activeSection === 'education' && (
        <div className="space-y-6">
          {/* Education Entries */}
          <div className="space-y-4">
            {(profile.education || []).map((edu, idx) => (
              <div key={idx} className="p-3 border border-slate-200 rounded-lg bg-slate-50 relative group">
                <div className="flex justify-between items-start">
                  <label className="flex items-center gap-2 mb-2">
                    <input
                      type="checkbox"
                      checked={edu.includedInResume !== false}
                      onChange={(e) => {
                        const updated = [...profile.education];
                        updated[idx].includedInResume = e.target.checked;
                        onUpdateProfile({ ...profile, education: updated });
                      }}
                      className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5 cursor-pointer"
                    />
                    <span className="text-[11px] font-semibold text-slate-700">
                      Include on final resume
                    </span>
                  </label>
                  <div className="flex items-center gap-1 z-10">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveEducationUp(idx)}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-200"
                      title="Move up"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === profile.education.length - 1}
                      onClick={() => handleMoveEducationDown(idx)}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-200"
                      title="Move down"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = profile.education.filter((_, i) => i !== idx);
                        onUpdateProfile({ ...profile, education: updated });
                      }}
                      className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-red-100"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      School / University
                    </label>
                    <input
                      type="text"
                      value={edu.institution}
                      onChange={(e) => {
                        const updated = [...profile.education];
                        updated[idx].institution = e.target.value;
                        onUpdateProfile({ ...profile, education: updated });
                      }}
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      Degree
                    </label>
                    <input
                      type="text"
                      value={edu.degree || ''}
                      onChange={(e) => {
                        const updated = [...profile.education];
                        updated[idx].degree = e.target.value;
                        onUpdateProfile({ ...profile, education: updated });
                      }}
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      Major
                    </label>
                    <input
                      type="text"
                      value={edu.fieldOfStudy || ''}
                      onChange={(e) => {
                        const updated = [...profile.education];
                        updated[idx].fieldOfStudy = e.target.value;
                        onUpdateProfile({ ...profile, education: updated });
                      }}
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      GPA
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 3.8"
                      value={edu.gpa || ''}
                      onChange={(e) => {
                        const updated = [...profile.education];
                        updated[idx].gpa = e.target.value;
                        onUpdateProfile({ ...profile, education: updated });
                      }}
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      Education Mode
                    </label>
                    <select
                      value={edu.educationMode || 'On-site'}
                      onChange={(e) => {
                        const updated = [...profile.education];
                        updated[idx].educationMode = e.target.value as WorkMode;
                        onUpdateProfile({ ...profile, education: updated });
                      }}
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                    >
                      <option value="On-site">On-site</option>
                      <option value="Hybrid">Hybrid</option>
                      <option value="Remote">Remote</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      Starting Year
                    </label>
                    <select
                      value={edu.startingYear || ''}
                      onChange={(e) => {
                        const updated = [...profile.education];
                        updated[idx].startingYear = e.target.value;
                        onUpdateProfile({ ...profile, education: updated });
                      }}
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                    >
                      <option value="">Year</option>
                      {Array.from({ length: 50 }, (_, i) => new Date().getFullYear() - i).map(y => (
                        <option key={y} value={y.toString()}>{y}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      Graduation Year
                    </label>
                    <select
                      value={edu.graduationDate || ''}
                      onChange={(e) => {
                        const updated = [...profile.education];
                        updated[idx].graduationDate = e.target.value;
                        onUpdateProfile({ ...profile, education: updated });
                      }}
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                    >
                      <option value="">Year</option>
                      {Array.from({ length: 50 }, (_, i) => new Date().getFullYear() - i).map(y => (
                        <option key={y} value={y.toString()}>{y}</option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      Accomplishment Bullets
                    </label>
                    <div className="space-y-1.5">
                      {(edu.bullets || []).map((bullet, bIdx) => (
                        <div key={bIdx} className="flex items-start gap-2">
                          <span className="text-slate-400 text-xs mt-1.5">•</span>
                          <input
                            type="text"
                            value={bullet}
                            onChange={(e) => {
                              const updated = [...profile.education];
                              updated[idx].bullets[bIdx] = e.target.value;
                              onUpdateProfile({ ...profile, education: updated });
                            }}
                            className="flex-1 px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const updated = [...profile.education];
                              updated[idx].bullets.splice(bIdx, 1);
                              onUpdateProfile({ ...profile, education: updated });
                            }}
                            className="text-slate-400 hover:text-red-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...profile.education];
                          if (!updated[idx].bullets) updated[idx].bullets = [];
                          updated[idx].bullets.push('');
                          onUpdateProfile({ ...profile, education: updated });
                        }}
                        className="text-[11px] text-blue-600 hover:underline flex items-center gap-1 cursor-pointer mt-1"
                      >
                        <Plus className="w-3 h-3" /> Add Bullet
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Certifications Section */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Certifications & Licenses ({(profile.certifications || []).length})
                </h4>
                <p className="text-[11px] text-slate-500">
                  Industry certifications, professional licenses, and credentials.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddCertification}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Certification
              </button>
            </div>

            <div className="space-y-2">
              {(profile.certifications || []).map((cert, idx) => (
                <div
                  key={cert.id || idx}
                  className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <input
                    type="text"
                    placeholder="Certification Name (e.g. AWS Solutions Architect)"
                    value={cert.name}
                    onChange={(e) => {
                      const updated = [...profile.certifications];
                      updated[idx].name = e.target.value;
                      onUpdateProfile({ ...profile, certifications: updated });
                    }}
                    className="flex-1 px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white font-medium"
                  />
                  <input
                    type="text"
                    placeholder="Issuer (e.g. Amazon Web Services)"
                    value={cert.issuer}
                    onChange={(e) => {
                      const updated = [...profile.certifications];
                      updated[idx].issuer = e.target.value;
                      onUpdateProfile({ ...profile, certifications: updated });
                    }}
                    className="w-1/3 px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Year"
                    value={cert.year}
                    onChange={(e) => {
                      const updated = [...profile.certifications];
                      updated[idx].year = e.target.value;
                      onUpdateProfile({ ...profile, certifications: updated });
                    }}
                    className="w-20 px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white text-center font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveCertification(idx)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 cursor-pointer transition-colors"
                    title="Remove Certification"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 6: Projects */}
      {activeSection === 'projects' && (
        <div className="space-y-6">
          {/* Projects Card Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Featured Projects ({(profile.projects || []).length})
                </h4>
                <p className="text-[11px] text-slate-500">
                  Showcase open-source libraries, web applications, or data pipelines with direct URLs.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddProject}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Project
              </button>
            </div>


            {(profile.projects || []).length === 0 ? (
              <div className="p-6 border border-dashed border-slate-300 rounded-xl text-center bg-slate-50">
                <FolderGit2 className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-xs text-slate-600 font-medium">No projects added yet.</p>
                <p className="text-[11px] text-slate-400 mb-3">Add open-source tools, live apps, or engineering showcases.</p>
                <button
                  type="button"
                  onClick={handleAddProject}
                  className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg inline-flex items-center gap-1 cursor-pointer hover:bg-blue-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add First Project
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {(profile.projects || []).map((proj, idx) => (
                  <div
                    key={proj.id || idx}
                    className="p-4 border border-slate-200 rounded-xl bg-white space-y-3 shadow-xs hover:border-slate-300 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      {/* Project Name */}
                      <div className="flex-1">
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Project Name
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Chronos Stream Engine"
                          value={proj.name}
                          onChange={(e) => {
                            const updated = [...profile.projects];
                            updated[idx].name = e.target.value;
                            onUpdateProfile({ ...profile, projects: updated });
                          }}
                          className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>

                      {/* Project Hyperlink URL */}
                      <div className="flex-1">
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center justify-between">
                          <span className="flex items-center gap-1">
                            <Link className="w-3 h-3 text-blue-600" />
                            Project Hyperlink URL
                          </span>
                          {proj.link && (
                            <a
                              href={proj.link.startsWith('http') ? proj.link : `https://${proj.link}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] text-blue-600 hover:text-blue-800 flex items-center gap-0.5"
                            >
                              <span>Test Link</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            placeholder="https://github.com/user/repo or https://demo.app"
                            value={proj.link || ''}
                            onChange={(e) => {
                              const updated = [...profile.projects];
                              updated[idx].link = e.target.value;
                              onUpdateProfile({ ...profile, projects: updated });
                            }}
                            className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-800 font-mono text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                        </div>
                      </div>

                      {/* Actions: Reorder and Delete */}
                      <div className="flex items-center gap-1 mt-6">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveProjectUp(idx)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed rounded-lg hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
                          title="Move project up"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === profile.projects.length - 1}
                          onClick={() => handleMoveProjectDown(idx)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed rounded-lg hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
                          title="Move project down"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveProject(idx)}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 border border-slate-200 transition-colors cursor-pointer"
                          title="Delete Project"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Project Subtitle */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Project Subtitle
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. A brief, high-level tag"
                        value={proj.subtitle || ''}
                        onChange={(e) => {
                          const updated = [...profile.projects];
                          updated[idx].subtitle = e.target.value;
                          onUpdateProfile({ ...profile, projects: updated });
                        }}
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>

                    {/* Technologies Used */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Technologies & Tools (comma-separated)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Go, gRPC, Protobuf, Prometheus, React"
                        value={proj.technologies ? proj.technologies.join(', ') : ''}
                        onChange={(e) => {
                          const updated = [...profile.projects];
                          updated[idx].technologies = e.target.value
                            .split(',')
                            .map((t) => t.trim())
                            .filter(Boolean);
                          onUpdateProfile({ ...profile, projects: updated });
                        }}
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>

                    {/* Accomplishment Bullets */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Accomplishment Bullets
                      </label>
                      <div className="space-y-1.5">
                        {(proj.bullets || []).map((bullet, bIdx) => (
                          <div key={bIdx} className="flex items-start gap-2">
                            <span className="text-slate-400 text-xs mt-1.5">•</span>
                            <input
                              type="text"
                              value={bullet}
                              onChange={(e) => {
                                const updated = [...profile.projects];
                                updated[idx].bullets[bIdx] = e.target.value;
                                onUpdateProfile({ ...profile, projects: updated });
                              }}
                              className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const updated = [...profile.projects];
                                updated[idx].bullets.splice(bIdx, 1);
                                onUpdateProfile({ ...profile, projects: updated });
                              }}
                              className="text-slate-400 hover:text-red-500 cursor-pointer p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...profile.projects];
                            if (!updated[idx].bullets) updated[idx].bullets = [];
                            updated[idx].bullets.push('');
                            onUpdateProfile({ ...profile, projects: updated });
                          }}
                          className="text-[11px] text-blue-600 hover:underline flex items-center gap-1 cursor-pointer mt-1"
                        >
                          <Plus className="w-3 h-3" /> Add Bullet
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Certifications Section */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Certifications & Licenses ({(profile.certifications || []).length})
                </h4>
                <p className="text-[11px] text-slate-500">
                  Industry certifications, professional licenses, and credentials.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddCertification}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Certification
              </button>
            </div>

            <div className="space-y-2">
              {(profile.certifications || []).map((cert, idx) => (
                <div
                  key={cert.id || idx}
                  className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <input
                    type="text"
                    placeholder="Certification Name (e.g. AWS Solutions Architect)"
                    value={cert.name}
                    onChange={(e) => {
                      const updated = [...profile.certifications];
                      updated[idx].name = e.target.value;
                      onUpdateProfile({ ...profile, certifications: updated });
                    }}
                    className="flex-1 px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white font-medium"
                  />
                  <input
                    type="text"
                    placeholder="Issuer (e.g. Amazon Web Services)"
                    value={cert.issuer}
                    onChange={(e) => {
                      const updated = [...profile.certifications];
                      updated[idx].issuer = e.target.value;
                      onUpdateProfile({ ...profile, certifications: updated });
                    }}
                    className="w-1/3 px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Year"
                    value={cert.year}
                    onChange={(e) => {
                      const updated = [...profile.certifications];
                      updated[idx].year = e.target.value;
                      onUpdateProfile({ ...profile, certifications: updated });
                    }}
                    className="w-20 px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white text-center font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveCertification(idx)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 cursor-pointer transition-colors"
                    title="Remove Certification"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Footer Next Step */}
      <div className="mt-8 pt-5 border-t border-slate-200 flex justify-end">
        <button
          type="button"
          onClick={onProceedToJob}
          className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-lg shadow-sm flex items-center gap-2 transition-colors cursor-pointer"
        >
          <span>Continue to Target Job Scraper</span>
          <Sparkles className="w-4 h-4" />
        </button>
      </div>

      {/* Import Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-xl w-full p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-sm">
                  Import Your Existing Resume
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Copy and paste the plain text or markdown from your current resume or LinkedIn profile. Gemini AI will automatically extract and organize your experiences, accomplishments, and skills into this master database.
            </p>

            <textarea
              rows={8}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Paste existing resume text here..."
              className="w-full p-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-800"
            />

            {importError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                {importError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleParseResumeText}
                disabled={isParsing || !importText.trim()}
                className="px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg flex items-center gap-2 shadow-sm cursor-pointer"
              >
                {isParsing ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Parsing with AI...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Extract Profile Data
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Google Drive Picker Modal */}
      <GoogleDrivePickerModal
        isOpen={isDrivePickerOpen}
        onClose={() => setIsDrivePickerOpen(false)}
        onProfileImported={(importedProfile) => {
          const mergedProfile = normalizeMasterProfile({
            ...profile,
            ...importedProfile,
            personalInfo: {
              ...profile.personalInfo,
              ...importedProfile.personalInfo,
            },
            experiences: importedProfile.experiences?.length
              ? importedProfile.experiences
              : profile.experiences,
            education: importedProfile.education?.length
              ? importedProfile.education
              : profile.education,
            skills: {
              categories: importedProfile.skills?.categories || profile.skills.categories,
            },
            projects: importedProfile.projects?.length
              ? importedProfile.projects
              : profile.projects,
            certifications: importedProfile.certifications?.length
              ? importedProfile.certifications
              : profile.certifications,
          });
          onUpdateProfile(mergedProfile);
          setSaveToast(true);
          setTimeout(() => setSaveToast(false), 3000);
        }}
      />
    </div>
  );
};
