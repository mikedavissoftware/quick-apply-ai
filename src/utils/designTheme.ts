import {
  FontFamilyChoice,
  LayoutDesign,
  AccentColor,
  FontDensity,
  DesignConfig,
  PhotoMaskShape,
} from '../types';

export interface FontOption {
  id: FontFamilyChoice;
  label: string;
  category: string;
  fontClass: string;
  sampleText: string;
}

export const FONT_OPTIONS: FontOption[] = [
  {
    id: 'inter',
    label: 'Inter (Modern Sans)',
    category: 'Clean & Contemporary',
    fontClass: 'font-inter',
    sampleText: 'The quick brown fox jumps over the lazy dog',
  },
  {
    id: 'merriweather',
    label: 'Merriweather (Executive Serif)',
    category: 'Authoritative & Academic',
    fontClass: 'font-merriweather',
    sampleText: 'The quick brown fox jumps over the lazy dog',
  },
  {
    id: 'garamond',
    label: 'EB Garamond (Editorial Serif)',
    category: 'Prestigious & Literary',
    fontClass: 'font-garamond',
    sampleText: 'The quick brown fox jumps over the lazy dog',
  },
  {
    id: 'outfit',
    label: 'Outfit (Geometric Sans)',
    category: 'Design-Forward & Bold',
    fontClass: 'font-outfit',
    sampleText: 'The quick brown fox jumps over the lazy dog',
  },
  {
    id: 'jetbrains',
    label: 'JetBrains (Tech Monospace)',
    category: 'Engineering & ATS-First',
    fontClass: 'font-jetbrains',
    sampleText: 'The quick brown fox jumps over the lazy dog',
  },
];

export interface LayoutOption {
  id: LayoutDesign;
  label: string;
  description: string;
  badge: string;
}

export const LAYOUT_OPTIONS: LayoutOption[] = [
  {
    id: 'classic-single',
    label: 'Classic Single-Column',
    description: 'Universal single-flow hierarchy with maximum ATS readability and clear dividers.',
    badge: 'Most Popular',
  },
  {
    id: 'modern-sidebar',
    label: 'Modern Split Sidebar',
    description: 'Two-column layout with left sidebar for photo, contact & skills, and right main column for experience.',
    badge: 'Modern',
  },
  {
    id: 'executive-band',
    label: 'Executive Top Banner',
    description: 'Header accent band highlighting your photo, name and executive headline with structured sections.',
    badge: 'Executive',
  },
  {
    id: 'minimal-grid',
    label: 'Minimalist Clean Grid',
    description: 'Quiet, high-density typographical grid focusing on pure metrics and zero ornamentation.',
    badge: 'ATS-Optimized',
  },
];

export interface ColorOption {
  id: AccentColor;
  label: string;
  hex: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
  headerBgClass: string;
}

export const ACCENT_COLOR_OPTIONS: ColorOption[] = [
  {
    id: 'navy',
    label: 'Deep Navy',
    hex: '#1e3a8a',
    textClass: 'text-blue-900',
    bgClass: 'bg-blue-900',
    borderClass: 'border-blue-900',
    headerBgClass: 'bg-blue-950 text-white',
  },
  {
    id: 'slate',
    label: 'Executive Slate',
    hex: '#0f172a',
    textClass: 'text-slate-900',
    bgClass: 'bg-slate-900',
    borderClass: 'border-slate-900',
    headerBgClass: 'bg-slate-900 text-white',
  },
  {
    id: 'emerald',
    label: 'Forest Emerald',
    hex: '#065f46',
    textClass: 'text-emerald-800',
    bgClass: 'bg-emerald-800',
    borderClass: 'border-emerald-800',
    headerBgClass: 'bg-emerald-900 text-white',
  },
  {
    id: 'burgundy',
    label: 'Classic Burgundy',
    hex: '#831843',
    textClass: 'text-rose-900',
    bgClass: 'bg-rose-900',
    borderClass: 'border-rose-900',
    headerBgClass: 'bg-rose-950 text-white',
  },
  {
    id: 'indigo',
    label: 'Royal Indigo',
    hex: '#3730a3',
    textClass: 'text-indigo-900',
    bgClass: 'bg-indigo-900',
    borderClass: 'border-indigo-900',
    headerBgClass: 'bg-indigo-950 text-white',
  },
  {
    id: 'charcoal',
    label: 'Carbon Charcoal',
    hex: '#18181b',
    textClass: 'text-zinc-900',
    bgClass: 'bg-zinc-900',
    borderClass: 'border-zinc-900',
    headerBgClass: 'bg-zinc-900 text-white',
  },
];

export const DEFAULT_DESIGN_CONFIG: DesignConfig = {
  layout: 'classic-single',
  font: 'inter',
  color: 'navy',
  density: 'balanced',
  showPhoto: true,
  photoShape: 'circle',
};

export interface PhotoMaskOption {
  id: PhotoMaskShape;
  label: string;
  description: string;
  previewClass: string;
}

export const PHOTO_MASK_OPTIONS: PhotoMaskOption[] = [
  {
    id: 'circle',
    label: 'Circle',
    description: 'Classic circular frame',
    previewClass: 'rounded-full aspect-square',
  },
  {
    id: 'square-rounded-sm',
    label: 'Square (Sm Radius)',
    description: 'Subtle soft rounded corners',
    previewClass: 'rounded-md aspect-square',
  },
  {
    id: 'square-rounded-md',
    label: 'Square (Md Radius)',
    description: 'Modern rounded corners',
    previewClass: 'rounded-xl aspect-square',
  },
  {
    id: 'square-rounded-lg',
    label: 'Square (Lg Radius)',
    description: 'Expressive squircle corners',
    previewClass: 'rounded-3xl aspect-square',
  },
  {
    id: 'ellipse',
    label: 'Ellipse',
    description: 'Elegant vertical oval portrait',
    previewClass: 'rounded-[50%] aspect-[4/5]',
  },
  {
    id: 'square',
    label: 'Square (Sharp)',
    description: 'Crisp geometric sharp corners',
    previewClass: 'rounded-none aspect-square',
  },
];

export function getPhotoMaskClass(shape: PhotoMaskShape | undefined): string {
  switch (shape) {
    case 'circle':
      return 'rounded-full aspect-square';
    case 'square-rounded-sm':
      return 'rounded-md aspect-square';
    case 'square-rounded-md':
    case 'rounded':
      return 'rounded-xl aspect-square';
    case 'square-rounded-lg':
      return 'rounded-3xl aspect-square';
    case 'ellipse':
      return 'rounded-[50%] aspect-[4/5]';
    case 'square':
      return 'rounded-none aspect-square';
    default:
      return 'rounded-full aspect-square';
  }
}

