import React, { useRef, useState } from 'react';
import {
  DesignConfig,
  LayoutDesign,
  FontFamilyChoice,
  AccentColor,
  FontDensity,
  PhotoMaskShape,
} from '../types';
import {
  FONT_OPTIONS,
  LAYOUT_OPTIONS,
  ACCENT_COLOR_OPTIONS,
  PHOTO_MASK_OPTIONS,
  getPhotoMaskClass,
} from '../utils/designTheme';
import { ImageCropModal } from './ImageCropModal';
import {
  Layout,
  Type,
  Palette,
  Camera,
  Image as ImageIcon,
  Trash2,
  Sliders,
  Check,
  Upload,
} from 'lucide-react';

interface DesignCustomizerProps {
  config: DesignConfig;
  onChangeConfig: (newConfig: DesignConfig) => void;
  photoUrl?: string;
  onUpdatePhoto: (photoUrl: string | undefined, showPhoto: boolean) => void;
}

export const DesignCustomizer: React.FC<DesignCustomizerProps> = ({
  config,
  onChangeConfig,
  photoUrl,
  onUpdatePhoto,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCropComplete = (croppedDataUrl: string) => {
    onUpdatePhoto(croppedDataUrl, true);
    onChangeConfig({ ...config, showPhoto: true });
  };

  const handleRemovePhoto = () => {
    onUpdatePhoto(undefined, false);
    onChangeConfig({ ...config, showPhoto: false });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-5">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-blue-600" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
            Document Styling, Layout & Typography
          </h3>
        </div>
        <span className="text-[11px] text-slate-400">
          Live Real-Time Re-rendering
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Layout Design Selector */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
            <Layout className="w-3.5 h-3.5 text-blue-600" />
            Layout Architecture
          </label>
          <div className="space-y-1.5">
            {LAYOUT_OPTIONS.map((layout) => {
              const isSelected = config.layout === layout.id;
              return (
                <button
                  key={layout.id}
                  type="button"
                  onClick={() => onChangeConfig({ ...config, layout: layout.id })}
                  className={`w-full text-left p-2 rounded-lg border text-xs transition-all cursor-pointer ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/70 text-blue-950 font-semibold ring-1 ring-blue-600'
                      : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span>{layout.label}</span>
                    {isSelected && <Check className="w-3 h-3 text-blue-600" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Typography Font Selector */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
            <Type className="w-3.5 h-3.5 text-blue-600" />
            Font Family
          </label>
          <div className="space-y-1.5">
            {FONT_OPTIONS.map((f) => {
              const isSelected = config.font === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onChangeConfig({ ...config, font: f.id })}
                  className={`w-full text-left p-2 rounded-lg border text-xs transition-all cursor-pointer ${f.fontClass} ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/70 text-blue-950 font-semibold ring-1 ring-blue-600'
                      : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span>{f.label}</span>
                    {isSelected && <Check className="w-3 h-3 text-blue-600" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Accent Color Theme */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-blue-600" />
            Accent Palette
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {ACCENT_COLOR_OPTIONS.map((c) => {
              const isSelected = config.color === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onChangeConfig({ ...config, color: c.id })}
                  className={`p-2 rounded-lg border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                    isSelected
                      ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full shadow-xs border border-white"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span className="text-[10px] font-medium text-slate-700 truncate w-full">
                    {c.label.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Density Selector */}
          <div className="mt-3 pt-3 border-t border-slate-100">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Spacing Density
            </label>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-center">
              {(['compact', 'balanced', 'relaxed'] as FontDensity[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onChangeConfig({ ...config, density: d })}
                  className={`py-1 text-[11px] font-medium rounded capitalize cursor-pointer transition-colors ${
                    config.density === d
                      ? 'bg-white text-blue-700 shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4. Profile Picture Controls */}
        <div className="space-y-3">
          <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
            <Camera className="w-3.5 h-3.5 text-blue-600" />
            Profile Picture
          </label>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-3">
            {/* Thumbnail & Toggle */}
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt="Candidate Profile"
                    className={`w-12 h-12 object-cover border-2 border-white shadow-xs ${getPhotoMaskClass(
                      config.photoShape
                    )}`}
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center text-slate-400">
                    <ImageIcon className="w-6 h-6" />
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showPhoto}
                    onChange={(e) => {
                      const show = e.target.checked;
                      onChangeConfig({ ...config, showPhoto: show });
                      onUpdatePhoto(photoUrl, show);
                    }}
                    className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-slate-800">
                    Show Photo on Resume
                  </span>
                </label>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Rendered crisp on exported PDF
                </p>
              </div>
            </div>

            {/* Shape selection */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Avatar Mask Shape
                </label>
                <span className="text-[10px] text-blue-600 font-medium capitalize">
                  {PHOTO_MASK_OPTIONS.find((o) => o.id === config.photoShape)?.label ||
                    config.photoShape}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200">
                {PHOTO_MASK_OPTIONS.map((mask) => {
                  const isSelected =
                    config.photoShape === mask.id ||
                    (mask.id === 'square-rounded-md' && config.photoShape === 'rounded');
                  return (
                    <button
                      key={mask.id}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, photoShape: mask.id })}
                      className={`p-1.5 text-[10px] font-medium rounded flex flex-col items-center gap-1 cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-white text-blue-700 font-bold shadow-xs border border-blue-400 ring-1 ring-blue-500'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                      }`}
                      title={mask.description}
                    >
                      <div
                        className={`w-4 h-4 bg-slate-400 ${
                          isSelected ? 'bg-blue-600' : ''
                        } ${mask.previewClass}`}
                      />
                      <span className="truncate w-full text-center">{mask.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Upload & Remove buttons */}
            <div className="flex gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded border border-blue-200 flex items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                Upload New
              </button>

              {photoUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded border border-slate-200 hover:bg-red-50 transition-colors cursor-pointer"
                  title="Remove photo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
