import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged } from 'firebase/auth';
import { auth, createWorkspaceAuthProvider, isFirebaseConfigured } from './firebase';

const provider = createWorkspaceAuthProvider();

// In-memory token storage (DO NOT store in localStorage or sessionStorage)
let cachedAccessToken = null;
let cachedUser = null;
let isSigningIn = false;
const authListeners = new Set();

function notifyAuthState() {
  for (const listener of authListeners) {
    try {
      listener({ user: cachedUser, accessToken: cachedAccessToken });
    } catch {
      // ignore listener errors
    }
  }
}

if (isFirebaseConfigured && auth) {
  onAuthStateChanged(auth, (user) => {
    cachedUser = user || null;
    if (!user) {
      cachedAccessToken = null;
    }
    notifyAuthState();
  });
}

export const subscribeWorkspaceAuth = (listener) => {
  authListeners.add(listener);
  listener({ user: cachedUser || auth?.currentUser || null, accessToken: cachedAccessToken });
  return () => {
    authListeners.delete(listener);
  };
};

export const getCurrentWorkspaceUser = () => cachedUser || auth?.currentUser || null;

/**
 * Initialize auth listener.
 */
export const initAuth = (onAuthSuccess, onAuthFailure) => {
  if (!isFirebaseConfigured || !auth) {
    if (onAuthFailure) onAuthFailure();
    return () => {};
  }
  return onAuthStateChanged(auth, async (user) => {
    cachedUser = user || null;
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
    notifyAuthState();
  });
};

/**
 * Sign in with Google using popup and obtain Workspace + Drive access token
 */
export const googleSignIn = async () => {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('ยังไม่ได้ตั้งค่า VITE_FIREBASE_API_KEY สำหรับ Google Auth');
  }
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('ไม่สามารถรับ Access Token จาก Google Auth ได้ กรุณาลองใหม่อีกครั้ง');
    }

    cachedUser = result.user;
    cachedAccessToken = credential.accessToken;
    notifyAuthState();
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error) {
    console.error('Google Sign-in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

/**
 * Get the in-memory access token
 */
export const getAccessToken = async () => {
  return cachedAccessToken;
};

/**
 * Sign out and clear in-memory token
 */
export const logout = async () => {
  if (isFirebaseConfigured && auth) {
    await auth.signOut();
  }
  cachedUser = null;
  cachedAccessToken = null;
  notifyAuthState();
};

/**
 * Convert base64 string to Blob safely
 */
export const base64ToBlob = (base64, mimeType = 'application/octet-stream') => {
  const clean = (base64 || '').replace(/^data:[^;]+;base64,/, '');
  const binaryString = atob(clean);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
};

/**
 * Infer MIME type from file name
 */
export const guessMimeType = (fileName = '') => {
  const ext = String(fileName).split('.').pop()?.toLowerCase() || '';
  const map = {
    md: 'text/markdown',
    txt: 'text/plain',
    csv: 'text/csv',
    json: 'application/json',
    js: 'application/javascript',
    jsx: 'application/javascript',
    ts: 'application/typescript',
    tsx: 'application/typescript',
    css: 'text/css',
    html: 'text/html',
    svg: 'image/svg+xml',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
    ico: 'image/x-icon',
    pdf: 'application/pdf',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    woff: 'font/woff',
    woff2: 'font/woff2',
    rules: 'text/plain',
    yml: 'text/yaml',
    yaml: 'text/yaml',
  };
  return map[ext] || 'text/plain';
};

/**
 * Search if folder exists in Google Drive (optionally inside parentId)
 */
export const findDriveFolder = async (token, folderName, parentId = null) => {
  const escapedName = folderName.replace(/'/g, "\\'");
  const parentClause = parentId ? ` and '${parentId}' in parents` : ` and 'root' in parents`;
  const query = encodeURIComponent(
    `name = '${escapedName}' and mimeType = 'application/vnd.google-apps.folder'${parentClause} and trashed = false`
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,webViewLink)&pageSize=1`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`ค้นหาโฟลเดอร์ "${folderName}" ใน Google Drive ล้มเหลว: ${err}`);
  }

  const data = await res.json();
  return data.files && data.files.length > 0 ? data.files[0] : null;
};

/**
 * Create a new folder in Google Drive (at root or inside parentId)
 */
export const createDriveFolder = async (
  token,
  folderName,
  parentId = null,
  description = 'โฟลเดอร์สำรองข้อมูลแยกหมวดหมู่ CRD WORK 1-9 & NATEE Platform'
) => {
  const metadata = {
    name: folderName,
    mimeType: 'application/vnd.google-apps.folder',
    description,
    ...(parentId ? { parents: [parentId] } : {}),
  };

  const res = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(metadata),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`สร้างโฟลเดอร์ "${folderName}" ใน Google Drive ล้มเหลว: ${err}`);
  }

  return await res.json();
};

/**
 * Find or create the root backup folder
 */
export const getOrCreateBackupFolder = async (token, folderName = 'CRD_WORK1_9_BACKUP') => {
  const existing = await findDriveFolder(token, folderName, null);
  if (existing) {
    return existing;
  }
  return await createDriveFolder(token, folderName, null);
};

/**
 * Find or create a categorized subfolder inside a parent folder
 */
export const getOrCreateSubfolder = async (token, parentFolderId, folderName, description = '') => {
  if (!parentFolderId) {
    return await getOrCreateBackupFolder(token, folderName);
  }
  const existing = await findDriveFolder(token, folderName, parentFolderId);
  if (existing) {
    return existing;
  }
  return await createDriveFolder(
    token,
    folderName,
    parentFolderId,
    description || `หมวดหมู่เอกสาร ${folderName}`
  );
};

/**
 * Find an existing file inside a folder to allow clean in-place updates
 */
export const findFileInFolder = async (token, folderId, fileName) => {
  if (!folderId) return null;
  const escapedName = fileName.replace(/'/g, "\\'");
  const query = encodeURIComponent(
    `name = '${escapedName}' and '${folderId}' in parents and mimeType != 'application/vnd.google-apps.folder' and trashed = false`
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,webViewLink)&pageSize=1`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  if (!res.ok) return null;
  const data = await res.json();
  return data.files && data.files.length > 0 ? data.files[0] : null;
};

/**
 * Upload an individual file directly to Google Drive.
 * Uses single-request multipart upload for files <= 4 MB and Resumable Upload for larger files.
 */
export const uploadFileToDrive = async ({
  token,
  folderId,
  name,
  mimeType,
  content,
  description = '',
  overwriteExisting = true,
}) => {
  const resolvedMime = mimeType || guessMimeType(name);

  let blob;
  if (content instanceof Blob) {
    blob = content;
  } else if (content && typeof content === 'object' && typeof content.base64 === 'string') {
    blob = base64ToBlob(content.base64, resolvedMime);
  } else {
    blob = new Blob([content ?? ''], { type: `${resolvedMime}; charset=UTF-8` });
  }

  let existingFile = null;
  if (overwriteExisting && folderId) {
    existingFile = await findFileInFolder(token, folderId, name);
  }

  // Fast single-request multipart upload for files <= 4 MB
  if (blob.size <= 4 * 1024 * 1024) {
    const boundary = `natee_drive_boundary_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const metadata = existingFile
      ? { name, mimeType: resolvedMime, description }
      : {
          name,
          mimeType: resolvedMime,
          description,
          ...(folderId ? { parents: [folderId] } : {}),
        };

    const metaPart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`;
    const mediaHeader = `--${boundary}\r\nContent-Type: ${resolvedMime}\r\n\r\n`;
    const endDelimiter = `\r\n--${boundary}--`;
    const multipartBody = new Blob([metaPart, mediaHeader, blob, endDelimiter], {
      type: `multipart/related; boundary=${boundary}`,
    });

    const url = existingFile
      ? `https://www.googleapis.com/upload/drive/v3/files/${existingFile.id}?uploadType=multipart&fields=id,name,webViewLink,webContentLink,size`
      : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,webContentLink,size`;

    const res = await fetch(url, {
      method: existingFile ? 'PATCH' : 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`อัปโหลดไฟล์ "${name}" ไปยัง Google Drive ไม่สำเร็จ: ${err}`);
    }

    return await res.json();
  }

  // Resumable Upload for files > 4 MB
  const metadata = existingFile
    ? { name, mimeType: resolvedMime, description }
    : {
        name,
        mimeType: resolvedMime,
        description,
        ...(folderId ? { parents: [folderId] } : {}),
      };

  const initUrl = existingFile
    ? `https://www.googleapis.com/upload/drive/v3/files/${existingFile.id}?uploadType=resumable&fields=id,name,webViewLink,webContentLink,size`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,webViewLink,webContentLink,size';

  const initRes = await fetch(initUrl, {
    method: existingFile ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': resolvedMime,
      'X-Upload-Content-Length': String(blob.size),
    },
    body: JSON.stringify(metadata),
  });

  if (!initRes.ok) {
    const err = await initRes.text();
    throw new Error(`เริ่มต้นการส่งไฟล์ "${name}" ไปยัง Google Drive ไม่สำเร็จ: ${err}`);
  }

  const uploadUrl = initRes.headers.get('Location');
  if (!uploadUrl) {
    throw new Error('ไม่สามารถรับ Resumable Upload URL จาก Google Drive ได้');
  }

  const uploadRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': resolvedMime,
    },
    body: blob,
  });

  if (!uploadRes.ok) {
    const err = await uploadRes.text();
    throw new Error(`อัปโหลดเนื้อหาไฟล์ "${name}" (${(blob.size / (1024 * 1024)).toFixed(2)} MB) ไม่สำเร็จ: ${err}`);
  }

  return await uploadRes.json();
};

/**
 * Upload an array of file tasks in controlled parallel batches.
 */
export const uploadFilesInBatches = async ({
  token,
  tasks = [],
  concurrency = 4,
  onProgress,
}) => {
  const results = [];
  const errors = [];
  let completed = 0;
  const total = tasks.length;

  let cursor = 0;
  const worker = async () => {
    while (cursor < tasks.length) {
      const idx = cursor++;
      const task = tasks[idx];
      try {
        const uploaded = await uploadFileToDrive({
          token,
          folderId: task.folderId,
          name: task.name,
          mimeType: task.mimeType,
          content: task.content,
          description: task.description || '',
          overwriteExisting: true,
        });
        results.push({ ...uploaded, folderName: task.folderName, categoryKey: task.categoryKey });
      } catch (err) {
        errors.push({ name: task.name, folderName: task.folderName, error: err.message });
      } finally {
        completed++;
        if (onProgress) {
          onProgress({
            completed,
            total,
            currentFile: task.name,
            currentFolder: task.folderName,
          });
        }
      }
    }
  };

  const workerCount = Math.min(Math.max(1, concurrency), Math.max(1, tasks.length));
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  return { results, errors };
};
