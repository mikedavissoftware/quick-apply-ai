import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  DriveItem,
  listDriveFiles,
  downloadDriveFile,
  SUPPORTED_IMPORT_MIMES,
  GOOGLE_FOLDER_MIME,
} from '../services/googleDriveService';
import { MasterProfile } from '../types';
import {
  Folder,
  FileText,
  Search,
  ArrowLeft,
  X,
  Upload,
  Check,
  Loader2,
  HardDrive,
  ExternalLink,
  ChevronRight,
  Sparkles,
  FileCode,
} from 'lucide-react';

interface GoogleDrivePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProfileImported: (profile: MasterProfile) => void;
}

export const GoogleDrivePickerModal: React.FC<GoogleDrivePickerModalProps> = ({
  isOpen,
  onClose,
  onProfileImported,
}) => {
  const { user, ensureDriveToken } = useAuth();
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Folder navigation state
  const [currentFolderId, setCurrentFolderId] = useState<string>('root');
  const [breadcrumbs, setBreadcrumbs] = useState<{ id: string; name: string }[]>([
    { id: 'root', name: 'My Drive' },
  ]);

  const [items, setItems] = useState<DriveItem[]>([]);
  const [selectedFile, setSelectedFile] = useState<DriveItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string | null>(null);

  // Initialize token and fetch root items
  useEffect(() => {
    if (isOpen) {
      setSelectedFile(null);
      setErrorMsg(null);
      loadFolder('root', [{ id: 'root', name: 'My Drive' }]);
    }
  }, [isOpen]);

  const loadFolder = async (folderId: string, crumbs: { id: string; name: string }[]) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const activeToken = await ensureDriveToken();
      if (!activeToken) {
        setErrorMsg('Please grant Google Drive permissions to access your files.');
        setLoading(false);
        return;
      }
      setToken(activeToken);

      const files = await listDriveFiles(activeToken, folderId, searchQuery);
      setItems(files);
      setCurrentFolderId(folderId);
      setBreadcrumbs(crumbs);
    } catch (err: any) {
      console.error('Failed to load drive items:', err);
      setErrorMsg(err.message || 'Unable to access Google Drive. Please verify permissions.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadFolder(currentFolderId, breadcrumbs);
  };

  const handleFolderClick = (folder: DriveItem) => {
    const nextCrumbs = [...breadcrumbs, { id: folder.id, name: folder.name }];
    setSelectedFile(null);
    loadFolder(folder.id, nextCrumbs);
  };

  const handleBreadcrumbClick = (idx: number) => {
    const target = breadcrumbs[idx];
    const nextCrumbs = breadcrumbs.slice(0, idx + 1);
    setSelectedFile(null);
    loadFolder(target.id, nextCrumbs);
  };

  const handleSelectFile = (file: DriveItem) => {
    if (file.mimeType === GOOGLE_FOLDER_MIME) {
      handleFolderClick(file);
      return;
    }
    setSelectedFile(file);
  };

  const handleImport = async () => {
    if (!selectedFile || !token) return;

    setIsProcessing(true);
    setProcessingStatus(`Downloading "${selectedFile.name}" from Google Drive...`);

    try {
      const downloaded = await downloadDriveFile(token, selectedFile);

      setProcessingStatus('AI is extracting your experience, skills, and projects...');

      let response: Response;
      if (downloaded.text) {
        // Text-based parsing (Google Docs / plain text)
        response = await fetch('/api/parse-resume-text', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resumeText: downloaded.text }),
        });
      } else {
        // Binary-based parsing (PDF, DOCX)
        response = await fetch('/api/parse-resume-file', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileData: downloaded.base64,
            mimeType: downloaded.mimeType,
          }),
        });
      }

      const result = await response.json();
      if (!result.success || !result.profile) {
        throw new Error(result.message || 'Failed to parse resume into master profile.');
      }

      setProcessingStatus('Master Profile successfully populated!');
      onProfileImported(result.profile);

      setTimeout(() => {
        setIsProcessing(false);
        onClose();
      }, 700);
    } catch (err: any) {
      console.error('Import failed:', err);
      setErrorMsg(err.message || 'Failed to import document from Google Drive.');
      setIsProcessing(false);
      setProcessingStatus(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shadow-xs">
              <HardDrive className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                Import Resume from Google Drive
              </h3>
              <p className="text-xs text-slate-500">
                Choose a Google Doc, PDF, or Word (.docx) file from your Drive to import into your Master Template.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Breadcrumbs */}
        <div className="px-5 py-3 border-b border-slate-100 bg-white space-y-2.5">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-1.5 text-xs text-slate-600 overflow-x-auto py-1">
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={crumb.id}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                <button
                  type="button"
                  onClick={() => handleBreadcrumbClick(idx)}
                  className={`px-2 py-0.5 rounded-md hover:bg-slate-100 transition-colors cursor-pointer truncate max-w-[140px] font-medium ${
                    idx === breadcrumbs.length - 1 ? 'text-blue-700 font-bold bg-blue-50' : ''
                  }`}
                >
                  {crumb.name}
                </button>
              </React.Fragment>
            ))}
          </div>

          {/* Search bar */}
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search documents in this folder..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-slate-50/50"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>

        {/* Content Explorer List */}
        <div className="flex-1 overflow-y-auto p-5">
          {errorMsg && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2">
              <span className="font-bold">Error:</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {isProcessing ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-100">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              </div>
              <h4 className="text-sm font-bold text-slate-900">{processingStatus}</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Please wait while Gemini analyzes and organizes your document structure...
              </p>
            </div>
          ) : loading ? (
            <div className="py-16 text-center space-y-2 text-xs text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600 mx-auto" />
              <p>Fetching files from Google Drive...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400 space-y-1">
              <Folder className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="font-semibold text-slate-600">No files found in this folder</p>
              <p>Try navigating to another folder or uploading documents to Drive.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {items.map((item) => {
                const isFolder = item.mimeType === GOOGLE_FOLDER_MIME;
                const isSupportedDoc = SUPPORTED_IMPORT_MIMES.includes(item.mimeType);
                const isSelected = selectedFile?.id === item.id;

                let icon = <FileText className="w-4 h-4 text-slate-400" />;
                if (isFolder) {
                  icon = <Folder className="w-4 h-4 text-amber-500" />;
                } else if (item.mimeType === 'application/vnd.google-apps.document') {
                  icon = <FileText className="w-4 h-4 text-blue-600" />;
                } else if (item.mimeType === 'application/pdf') {
                  icon = <FileCode className="w-4 h-4 text-red-500" />;
                } else if (item.mimeType.includes('word')) {
                  icon = <FileText className="w-4 h-4 text-sky-600" />;
                }

                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelectFile(item)}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 transition-all cursor-pointer select-none ${
                      isSelected
                        ? 'bg-blue-50 border-blue-400 shadow-2xs ring-1 ring-blue-400'
                        : isFolder
                        ? 'bg-amber-50/40 border-slate-200 hover:border-amber-300 hover:bg-amber-50/80'
                        : isSupportedDoc
                        ? 'bg-white border-slate-200 hover:border-blue-300 hover:bg-slate-50'
                        : 'bg-slate-50/50 border-slate-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="shrink-0">{icon}</div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 truncate">
                          {item.name}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {isFolder
                            ? 'Folder'
                            : item.mimeType === 'application/vnd.google-apps.document'
                            ? 'Google Doc'
                            : item.mimeType === 'application/pdf'
                            ? 'PDF Document'
                            : 'Word Document'}
                        </p>
                      </div>
                    </div>

                    {isFolder ? (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    ) : (
                      isSelected && <Check className="w-4 h-4 text-blue-600 shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            {selectedFile ? (
              <span className="font-semibold text-slate-800">
                Selected: <span className="text-blue-700">{selectedFile.name}</span>
              </span>
            ) : (
              <span>Select a Google Doc, PDF, or Word document to import</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-800 rounded-xl hover:bg-slate-200/60 cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleImport}
              disabled={!selectedFile || isProcessing}
              className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Importing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Import Selected File</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
