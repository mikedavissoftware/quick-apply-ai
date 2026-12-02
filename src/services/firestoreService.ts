import {
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  getDocs,
  deleteDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import { MasterProfile, JobPostingData, TailoredPackage } from '../types';

export interface SavedGeneration {
  id: string;
  userId: string;
  title: string;
  job: JobPostingData | null;
  tailoredPackage: TailoredPackage;
  createdAt: string;
  updatedAt: string;
}

export async function saveUserProfile(
  userId: string,
  profile: MasterProfile,
  meta?: { email?: string | null; displayName?: string | null; photoURL?: string | null }
): Promise<void> {
  const userRef = doc(db, 'users', userId);
  const now = new Date().toISOString();
  await setDoc(
    userRef,
    {
      userId,
      email: meta?.email || '',
      displayName: meta?.displayName || profile.personalInfo.fullName || '',
      photoURL: meta?.photoURL || profile.personalInfo.photoUrl || '',
      profile,
      updatedAt: now,
    },
    { merge: true }
  );
}

export async function getUserProfile(userId: string): Promise<MasterProfile | null> {
  try {
    const userRef = doc(db, 'users', userId);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      return (data.profile as MasterProfile) || null;
    }
    return null;
  } catch (error: any) {
    if (error?.message?.includes('client is offline')) {
      console.warn('Firestore offline or connecting, will sync when online.');
    } else {
      console.error('Error fetching user profile from Firestore:', error);
    }
    return null;
  }
}

export async function saveGenerationRecord(
  userId: string,
  record: {
    id?: string;
    title: string;
    job: JobPostingData | null;
    tailoredPackage: TailoredPackage;
  }
): Promise<string> {
  const id = record.id || `gen_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const docRef = doc(db, 'users', userId, 'generations', id);
  const now = new Date().toISOString();

  const data: SavedGeneration = {
    id,
    userId,
    title: record.title,
    job: record.job,
    tailoredPackage: record.tailoredPackage,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(docRef, data);
  return id;
}

export async function getGenerationHistory(userId: string): Promise<SavedGeneration[]> {
  try {
    const colRef = collection(db, 'users', userId, 'generations');
    const q = query(colRef);
    const snap = await getDocs(q);
    const items: SavedGeneration[] = [];
    snap.forEach((d) => {
      items.push(d.data() as SavedGeneration);
    });
    // Sort client-side by createdAt descending
    return items.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch (error: any) {
    if (error?.message?.includes('client is offline')) {
      console.warn('Firestore offline or connecting, will load history once connected.');
    } else {
      console.error('Error fetching generation history:', error);
    }
    return [];
  }
}

export async function deleteGenerationRecord(
  userId: string,
  generationId: string
): Promise<void> {
  const docRef = doc(db, 'users', userId, 'generations', generationId);
  await deleteDoc(docRef);
}
