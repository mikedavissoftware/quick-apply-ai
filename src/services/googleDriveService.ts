export interface DriveItem {
  id: string;
  name: string;
  mimeType: string;
  iconLink?: string;
  modifiedTime?: string;
  size?: string;
}

export const SUPPORTED_IMPORT_MIMES = [
  'application/vnd.google-apps.document', // Google Doc
  'application/pdf',                      // PDF
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // DOCX
  'application/msword',                   // DOC
  'text/plain',                           // Plain text
];

export const GOOGLE_FOLDER_MIME = 'application/vnd.google-apps.folder';

/**
 * List files and folders in Google Drive
 */
export async function listDriveFiles(
  token: string,
  folderId: string = 'root',
  searchQuery?: string
): Promise<DriveItem[]> {
  try {
    let q = `trashed = false and '${folderId}' in parents`;
    if (searchQuery && searchQuery.trim()) {
      const sanitized = searchQuery.replace(/'/g, "\\'");
      q += ` and name contains '${sanitized}'`;
    }

    const url = new URL('https://www.googleapis.com/drive/v3/files');
    url.searchParams.set('q', q);
    url.searchParams.set('fields', 'files(id, name, mimeType, iconLink, modifiedTime, size)');
    url.searchParams.set('pageSize', '100');
    url.searchParams.set('orderBy', 'folder,name_natural');

    const res = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Drive list failed (${res.status}): ${errorText}`);
    }

    const data = await res.json();
    return (data.files as DriveItem[]) || [];
  } catch (error: any) {
    console.error('Error listing Drive files:', error);
    throw error;
  }
}

/**
 * Download or export file content from Google Drive
 */
export async function downloadDriveFile(
  token: string,
  item: DriveItem
): Promise<{ text?: string; base64?: string; mimeType: string; filename: string }> {
  // If it's a Google Doc, export directly to clean plain text
  if (item.mimeType === 'application/vnd.google-apps.document') {
    const exportUrl = `https://www.googleapis.com/drive/v3/files/${item.id}/export?mimeType=text/plain`;
    const res = await fetch(exportUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      throw new Error(`Failed to export Google Doc (${res.status})`);
    }
    const text = await res.text();
    return {
      text,
      mimeType: 'text/plain',
      filename: `${item.name}.txt`,
    };
  }

  // Otherwise, download file binary stream
  const downloadUrl = `https://www.googleapis.com/drive/v3/files/${item.id}?alt=media`;
  const res = await fetch(downloadUrl, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`Failed to download Drive file (${res.status})`);
  }

  const arrayBuffer = await res.arrayBuffer();

  // Convert arrayBuffer to Base64
  let binary = '';
  const bytes = new Uint8Array(arrayBuffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);

  return {
    base64,
    mimeType: item.mimeType || 'application/octet-stream',
    filename: item.name,
  };
}

/**
 * Creates a folder in Google Drive
 */
export async function createDriveFolder(
  token: string,
  folderName: string,
  parentFolderId: string = 'root'
): Promise<DriveItem> {

  const metadata = {
    name: folderName,
    mimeType: GOOGLE_FOLDER_MIME,
    parents: [parentFolderId],
  };

  const res = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(metadata),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Failed to create Drive folder: ${err}`);
  }

  return (await res.json()) as DriveItem;
}

/**
 * Upload a binary Blob or Text content to a Google Drive folder via multipart upload
 */
export async function uploadFileToDrive(
  token: string,
  options: {
    name: string;
    mimeType: string;
    content: Blob | string;
    parentFolderId: string;
    query?: string;
  }
): Promise<DriveItem> {
  const metadata = {
    name: options.name,
    mimeType: options.mimeType,
    parents: [options.parentFolderId],
  };

  const boundary = '-------QuickApplyMultipartBoundary' + Math.random().toString(36).substring(2);
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  let contentBlob: Blob;
  if (typeof options.content === 'string') {
    contentBlob = new Blob([options.content], { type: options.mimeType });
  } else {
    contentBlob = options.content;
  }

  // Construct multipart body
  const metadataPart = new Blob([JSON.stringify(metadata)], { type: 'application/json' });

  const multipartBody = new Blob(
    [
      delimiter,
      'Content-Type: application/json; charset=UTF-8\r\n\r\n',
      metadataPart,
      delimiter,
      `Content-Type: ${options.mimeType}\r\n\r\n`,
      contentBlob,
      closeDelimiter,
    ],
    { type: `multipart/related; boundary=${boundary}` }
  );

  const url = options.query
    ? `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&${options.query}`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Failed to upload file to Drive: ${err}`);
  }

  return (await res.json()) as DriveItem;
}

/**
 * Creates a URL shortcut in the Google Drive folder.
 * Produces both an HTML redirect file and an Internet Shortcut (.url) file.
 */
/**
 * Creates a new Google Doc from HTML content in Google Drive.
 */
export async function createUrlShortcutInDrive(
  token: string,
  options: {
    name?: string;
    targetUrl: string;
    parentFolderId: string;
    companyName?: string;
    jobTitle?: string;
  }
): Promise<DriveItem> {
  const cleanUrl = options.targetUrl.trim();
  const title = `${options.jobTitle || 'Position'} at ${options.companyName || 'Company'}`;

  // HTML page that instantly navigates to the application URL
  const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta http-equiv="refresh" content="0; url=${cleanUrl}">
  <title>Application Link - ${title}</title>
  <style>
    body { font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f8fafc; color: #1e293b; }
    .card { background: white; padding: 2rem; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.08); text-align: center; max-width: 480px; }
    a { color: #2563eb; text-decoration: none; font-weight: 600; }
  </style>
</head>
<body>
  <div class="card">
    <h2>Opening Application Link...</h2>
    <p>Redirecting you to the job posting for <strong>${title}</strong>.</p>
    <p><a href="${cleanUrl}" target="_blank">Click here if you are not redirected automatically &rarr;</a></p>
  </div>
</body>
</html>`;

  return await uploadFileToDrive(token, {
    name: options.name || 'Job_Application_Link.html',
    mimeType: 'text/html',
    content: htmlContent,
    parentFolderId: options.parentFolderId,
  });
}

/**
 * Creates a new Google Doc from HTML content in Google Drive.
 */
export async function createGoogleDoc(
  token: string,
  options: {
    name: string;
    htmlContent: string;
    parentFolderId: string;
  }
): Promise<DriveItem> {
  // To create a Google Doc from HTML, we upload the HTML content
  // with 'text/html' mime type and convert=true parameter.
  return await uploadFileToDrive(token, {
    name: options.name,
    mimeType: 'text/html',
    content: options.htmlContent,
    parentFolderId: options.parentFolderId,
    query: 'convert=true',
  });
}


