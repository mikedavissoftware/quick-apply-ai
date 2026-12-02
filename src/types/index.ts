export type PhotoMaskShape =
  | 'circle'
  | 'square-rounded-sm'
  | 'square-rounded-md'
  | 'square-rounded-lg'
  | 'square'
  | 'ellipse'
  | 'rounded';

export interface PersonalInfo {
  fullName: string;
  preferredName?: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  linkedin: string;
  github?: string;
  portfolio?: string;
  currentTitle: string;
  pronouns?: string;
  photoUrl?: string;
  showPhoto?: boolean;
  photoShape?: PhotoMaskShape;
}

export type WorkMode = 'On-site' | 'Hybrid' | 'Remote';

export interface Experience {
  id: string;
  company: string;
  title: string;
  industry?: string;
  city?: string;
  state?: string;
  location: string;
  workMode?: WorkMode;
  startDate: string;
  endDate: string;
  isCurrent?: boolean;
  bullets: string[];
  includedInResume?: boolean;
  startMonth?: string;
  startYear?: string;
  endMonth?: string;
  endYear?: string;
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  educationMode?: WorkMode;
  startingYear?: string;
  graduationDate: string;
  honorsOrGpa?: string;
  gpa?: string;
  includedInResume?: boolean;
  bullets: string[];
}

export interface SkillEntry {
  category: string;
  items: string[];
}

export interface SkillsGroup {
  categories: SkillEntry[];
}

export interface ProjectItem {
  id: string;
  name: string;
  subtitle?: string;
  bullets: string[];
  technologies: string[];
  link?: string;
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  year: string;
}

export interface MasterProfile {
  personalInfo: PersonalInfo;
  professionalSummary: string;
  detailedBiography?: string;
  experiences: Experience[];
  education: Education[];
  skills: SkillsGroup;
  projects: ProjectItem[];
  certifications: CertificationItem[];
}

export interface JobPostingData {
  companyName: string;
  jobTitle: string;
  location: string;
  employmentType: string;
  department: string;
  summary: string;
  keyRequirements: string[];
  responsibilities: string[];
  preferredQualifications?: string[];
  companyValuesAndCulture?: string[];
  atsKeywords: string[];
  salaryRange?: string;
  url?: string;
}

export interface TailoredResumeData {
  targetJobTitle: string;
  professionalSummary: string;
  experiences: Array<{
    company: string;
    title: string;
    location: string;
    workMode?: WorkMode;
    startDate: string;
    endDate: string;
    isCurrent?: boolean;
    bullets: string[];
  }>;
  prioritizedSkills: {
    coreCompetencies: string[];
    technologiesAndTools: string[];
    leadershipAndMethodologies?: string[];
  };
  tailoredProjects?: Array<{
    name: string;
    bullets: string[];
    technologies: string[];
    link?: string;
  }>;
}

export interface TailoredCoverLetterData {
  recipient: string;
  companyName: string;
  companyAddressOrLocation?: string;
  date: string;
  subjectLine?: string;
  salutation: string;
  openingParagraph: string;
  bodyParagraphs: string[];
  closingParagraph: string;
  signOff: string;
  senderName?: string;
}

export interface ATSAnalysis {
  matchScore: number;
  matchedKeywords: string[];
  missingOrAdvisedKeywords?: string[];
  keyTailoringHighlights: string[];
  interviewPreparationPoints?: string[];
}

export interface TailoredPackage {
  tailoredResume: TailoredResumeData;
  tailoredCoverLetter: TailoredCoverLetterData;
  atsAnalysis: ATSAnalysis;
}

export type TemplateStyle = 'executive' | 'modern' | 'minimal' | 'compact';

export type LayoutDesign =
  | 'classic-single'
  | 'modern-sidebar'
  | 'executive-band'
  | 'minimal-grid';

export type FontFamilyChoice =
  | 'inter'
  | 'merriweather'
  | 'garamond'
  | 'jetbrains'
  | 'outfit';

export type AccentColor =
  | 'navy'
  | 'slate'
  | 'emerald'
  | 'burgundy'
  | 'indigo'
  | 'charcoal';

export type FontDensity = 'compact' | 'balanced' | 'relaxed';

export interface DesignConfig {
  layout: LayoutDesign;
  font: FontFamilyChoice;
  color: AccentColor;
  density: FontDensity;
  showPhoto: boolean;
  photoShape: PhotoMaskShape;
}

