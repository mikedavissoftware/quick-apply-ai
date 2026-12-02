import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { MasterProfile } from '../types';
import {
  Cloud,
  CloudCheck,
  LogOut,
  History,
  Check,
  ChevronDown,
  User as UserIcon,
  Sparkles,
  HardDrive,
  ShieldCheck,
} from 'lucide-react';

interface UserAccountMenuProps {
  currentProfile: MasterProfile;
  onOpenHistory: () => void;
  onOpenDriveImport?: () => void;
  onOpenSecurity?: () => void;
}

export const UserAccountMenu: React.FC<UserAccountMenuProps> = ({
  currentProfile,
  onOpenHistory,
  onOpenDriveImport,
  onOpenSecurity,
}) => {
  const { user, loading, signInWithGoogle, logout, saveCurrentProfile, isSaving, lastSavedAt } =
    useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [saveToast, setSaveToast] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleManualSave = async () => {
    const ok = await saveCurrentProfile(currentProfile);
    if (ok) {
      setSaveToast(true);
      setTimeout(() => setSaveToast(false), 2000);
    }
  };

  if (loading) {
    return <div className="h-8 w-24 bg-slate-100 rounded-lg animate-pulse" />;
  }

  if (!user) {
    return (
      <button
        type="button"
        onClick={signInWithGoogle}
        className="px-3.5 py-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 hover:border-slate-400 rounded-xl inline-flex items-center gap-2 shadow-2xs transition-all cursor-pointer"
        title="Sign in or create account with Google"
      >
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
          />
        </svg>
        <span>Sign in with Google</span>
      </button>
    );
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="flex items-center gap-2 p-1.5 pl-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs"
      >
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName || 'User'}
            className="w-6 h-6 rounded-full object-cover border border-slate-200"
          />
        ) : (
          <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">
            {user.displayName?.[0] || user.email?.[0] || 'U'}
          </div>
        )}

        <div className="text-left hidden sm:block">
          <div className="text-xs font-bold text-slate-800 leading-none">
            {user.displayName || user.email?.split('@')[0]}
          </div>
          <div className="text-[10px] text-emerald-600 font-medium flex items-center gap-0.5 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Cloud Synced
          </div>
        </div>

        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>

      {/* Dropdown Menu */}
      {dropdownOpen && (
        <div className="absolute right-0 mt-1.5 w-64 bg-white rounded-xl shadow-xl border border-slate-200 z-50 p-2 space-y-1 animate-in fade-in zoom-in-95 duration-100">
          <div className="px-3 py-2 border-b border-slate-100">
            <p className="text-xs font-bold text-slate-900 truncate">
              {user.displayName || 'Google Account'}
            </p>
            <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
          </div>

          <button
            type="button"
            onClick={handleManualSave}
            disabled={isSaving}
            className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-lg flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-blue-600" />
              <span>Save Master Profile</span>
            </div>
            {saveToast && <Check className="w-3.5 h-3.5 text-emerald-600" />}
          </button>

          {onOpenDriveImport && (
            <button
              type="button"
              onClick={() => {
                setDropdownOpen(false);
                onOpenDriveImport();
              }}
              className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-2 cursor-pointer"
            >
              <HardDrive className="w-4 h-4 text-emerald-600" />
              <span>Import from Google Drive</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setDropdownOpen(false);
              onOpenHistory();
            }}
            className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <History className="w-4 h-4 text-purple-600" />
            <span>Generation History</span>
          </button>

          {onOpenSecurity && (
            <button
              type="button"
              onClick={() => {
                setDropdownOpen(false);
                onOpenSecurity();
              }}
              className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Security & Encryption</span>
            </button>
          )}

          <div className="pt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setDropdownOpen(false);
                logout();
              }}
              className="w-full px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-red-500" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
