import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, OperationType, handleFirestoreError } from './firebase';

export interface FirestoreAiMessage {
  id: string;
  ownerId: string;
  role: 'user' | 'assistant';
  mode: 'auto' | 'fast' | 'smart' | 'deep';
  model: string;
  workId: number;
  content: string;
  createdAt?: Timestamp | null;
}

export interface FirestoreWorkNote {
  id: string;
  ownerId: string;
  workId: number;
  title: string;
  body: string;
  status: 'open' | 'pinned' | 'done';
  color: 'white' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky';
  workspaceLink?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

/**
 * Ensure the signed-in user's profile document exists in /users/{uid}.
 * Required by Master Gate rules before creating subcollection documents.
 */
export async function ensureUserProfile(
  user: User,
  theme: 'light' | 'dark' = 'light'
): Promise<void> {
  if (!user?.uid || !db) return;
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  try {
    const snap = await getDoc(userRef);
    const displayName = (user.displayName || user.email?.split('@')[0] || 'CRD Operator').slice(0, 120);
    const email = (user.email || 'operator@crd.local').slice(0, 254);
    const photoURL = user.photoURL ? user.photoURL.slice(0, 1024) : '';

    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        email,
        theme,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) {
        payload.photoURL = photoURL;
      }
      await setDoc(userRef, payload);
    } else {
      const updatePayload: Record<string, unknown> = {
        displayName,
        theme,
        updatedAt: serverTimestamp(),
      };
      if (photoURL) {
        updatePayload.photoURL = photoURL;
      }
      await updateDoc(userRef, updatePayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function subscribeAiMessages(
  uid: string,
  onMessages: (messages: FirestoreAiMessage[]) => void,
  onError?: (err: Error) => void
) {
  if (!db || !uid) {
    onMessages([]);
    return () => {};
  }
  const path = `users/${uid}/aiMessages`;
  const q = query(
    collection(db, 'users', uid, 'aiMessages'),
    where('ownerId', '==', uid),
    orderBy('createdAt', 'asc'),
    limit(60)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: FirestoreAiMessage[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FirestoreAiMessage, 'id'>),
      }));
      onMessages(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) onError(wrapped as Error);
      }
    }
  );
}

export async function saveAiMessage(
  uid: string,
  input: {
    role: 'user' | 'assistant';
    mode: 'auto' | 'fast' | 'smart' | 'deep';
    model: string;
    workId: number;
    content: string;
  }
): Promise<string> {
  const id = makeDocId('msg');
  if (!db || !uid) return id;
  const path = `users/${uid}/aiMessages/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'aiMessages', id), {
      ownerId: uid,
      role: input.role,
      mode: input.mode,
      model: input.model.slice(0, 80),
      workId: Math.max(0, Math.min(9, Math.trunc(input.workId || 0))),
      content: input.content.slice(0, 16000),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAiMessage(uid: string, messageId: string): Promise<void> {
  if (!db || !uid) return;
  const path = `users/${uid}/aiMessages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'aiMessages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeWorkNotes(
  uid: string,
  onNotes: (notes: FirestoreWorkNote[]) => void,
  onError?: (err: Error) => void
) {
  if (!db || !uid) {
    onNotes([]);
    return () => {};
  }
  const path = `users/${uid}/workNotes`;
  const q = query(
    collection(db, 'users', uid, 'workNotes'),
    where('ownerId', '==', uid),
    orderBy('updatedAt', 'desc'),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: FirestoreWorkNote[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FirestoreWorkNote, 'id'>),
      }));
      onNotes(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) onError(wrapped as Error);
      }
    }
  );
}

export async function createWorkNote(
  uid: string,
  input: {
    workId: number;
    title: string;
    body: string;
    color?: FirestoreWorkNote['color'];
    workspaceLink?: string;
  }
): Promise<string> {
  const id = makeDocId('note');
  if (!db || !uid) return id;
  const path = `users/${uid}/workNotes/${id}`;
  const payload: Record<string, unknown> = {
    ownerId: uid,
    workId: Math.max(0, Math.min(9, Math.trunc(input.workId || 0))),
    title: input.title.trim().slice(0, 160),
    body: (input.body || '').trim().slice(0, 4000),
    status: 'open',
    color: input.color || 'white',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.workspaceLink && input.workspaceLink.trim()) {
    payload.workspaceLink = input.workspaceLink.trim().slice(0, 1024);
  }

  try {
    await setDoc(doc(db, 'users', uid, 'workNotes', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWorkNoteStatus(
  uid: string,
  noteId: string,
  status: 'open' | 'pinned' | 'done'
): Promise<void> {
  if (!db || !uid) return;
  const path = `users/${uid}/workNotes/${noteId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'workNotes', noteId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWorkNote(uid: string, noteId: string): Promise<void> {
  if (!db || !uid) return;
  const path = `users/${uid}/workNotes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'workNotes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
