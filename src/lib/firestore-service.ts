import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_SETTINGS } from '@/src/lib/constants';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import {
  BLUEPRINT_LIMITS,
  clampInt,
  sanitizeHttpUrl,
  sanitizeId,
  truncate,
} from '@/src/lib/validation';
import type {
  AnalysisResponse,
  ProblemPlatform,
  StoredAnalysis,
  SupportedLanguage,
  UserSettings,
} from '@/src/types/dsa';

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

export async function ensureUserProfile(user: User): Promise<UserSettings> {
  const uid = sanitizeId(user.uid);
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        theme:
          data.theme === 'light' || data.theme === 'dark' || data.theme === 'system'
            ? data.theme
            : DEFAULT_SETTINGS.theme,
        defaultLanguage:
          data.defaultLanguage === 'python' ||
          data.defaultLanguage === 'java' ||
          data.defaultLanguage === 'cpp' ||
          data.defaultLanguage === 'javascript'
            ? data.defaultLanguage
            : DEFAULT_SETTINGS.defaultLanguage,
        editorFontSize: clampInt(
          Number(data.editorFontSize ?? DEFAULT_SETTINGS.editorFontSize),
          BLUEPRINT_LIMITS.FONT_SIZE_MIN,
          BLUEPRINT_LIMITS.FONT_SIZE_MAX
        ),
        runnerTimeoutMs: clampInt(
          Number(data.runnerTimeoutMs ?? DEFAULT_SETTINGS.runnerTimeoutMs),
          BLUEPRINT_LIMITS.TIMEOUT_MS_MIN,
          BLUEPRINT_LIMITS.TIMEOUT_MS_MAX
        ),
        runnerMemoryMb: clampInt(
          Number(data.runnerMemoryMb ?? DEFAULT_SETTINGS.runnerMemoryMb),
          BLUEPRINT_LIMITS.MEMORY_MB_MIN,
          BLUEPRINT_LIMITS.MEMORY_MB_MAX
        ),
      };
    }

    await setDoc(ref, {
      uid,
      displayName: truncate(user.displayName ?? 'Developer', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
      email: truncate(user.email ?? '', BLUEPRINT_LIMITS.EMAIL_MAX),
      photoURL: sanitizeHttpUrl(user.photoURL ?? ''),
      theme: DEFAULT_SETTINGS.theme,
      defaultLanguage: DEFAULT_SETTINGS.defaultLanguage,
      editorFontSize: DEFAULT_SETTINGS.editorFontSize,
      runnerTimeoutMs: DEFAULT_SETTINGS.runnerTimeoutMs,
      runnerMemoryMb: DEFAULT_SETTINGS.runnerMemoryMb,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ...DEFAULT_SETTINGS };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserSettings(uidRaw: string, settings: UserSettings): Promise<void> {
  const uid = sanitizeId(uidRaw);
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    await updateDoc(ref, {
      theme: settings.theme,
      defaultLanguage: settings.defaultLanguage,
      editorFontSize: clampInt(
        settings.editorFontSize,
        BLUEPRINT_LIMITS.FONT_SIZE_MIN,
        BLUEPRINT_LIMITS.FONT_SIZE_MAX
      ),
      runnerTimeoutMs: clampInt(
        settings.runnerTimeoutMs,
        BLUEPRINT_LIMITS.TIMEOUT_MS_MIN,
        BLUEPRINT_LIMITS.TIMEOUT_MS_MAX
      ),
      runnerMemoryMb: clampInt(
        settings.runnerMemoryMb,
        BLUEPRINT_LIMITS.MEMORY_MB_MIN,
        BLUEPRINT_LIMITS.MEMORY_MB_MAX
      ),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listUserAnalyses(uidRaw: string): Promise<StoredAnalysis[]> {
  const uid = sanitizeId(uidRaw);
  const path = `users/${uid}/analyses`;

  try {
    const q = query(
      collection(db, 'users', uid, 'analyses'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        title: String(data.title ?? 'Untitled Problem'),
        platform: (data.platform as ProblemPlatform) ?? 'Custom',
        problemUrl: String(data.problemUrl ?? ''),
        problemText: String(data.problemText ?? ''),
        language: (data.language as SupportedLanguage) ?? 'python',
        saved: Boolean(data.saved),
        topics: Array.isArray(data.topics) ? data.topics.map(String) : [],
        optimalTimeComplexity: String(data.optimalTimeComplexity ?? ''),
        optimalSpaceComplexity: String(data.optimalSpaceComplexity ?? ''),
        notes: String(data.notes ?? ''),
        activeCode: String(data.activeCode ?? ''),
        analysisData: data.analysisData as AnalysisResponse,
        createdAt: tsToIso(data.createdAt),
        updatedAt: tsToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createAnalysisRecord(params: {
  uid: string;
  id: string;
  title: string;
  platform: ProblemPlatform;
  problemUrl: string;
  problemText: string;
  language: SupportedLanguage;
  saved: boolean;
  notes: string;
  activeCode: string;
  analysisData: AnalysisResponse;
}): Promise<void> {
  const uid = sanitizeId(params.uid);
  const analysisId = sanitizeId(params.id);
  const path = `users/${uid}/analyses/${analysisId}`;

  const boundedTopics = params.analysisData.topics
    .map((t) => truncate(String(t.name ?? '').trim(), BLUEPRINT_LIMITS.TOPIC_NAME_MAX))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.TOPICS_MAX_COUNT);

  try {
    await setDoc(doc(db, 'users', uid, 'analyses', analysisId), {
      id: analysisId,
      ownerId: uid,
      title: truncate(params.title.trim() || 'Untitled Problem', BLUEPRINT_LIMITS.TITLE_MAX),
      platform: params.platform,
      problemUrl: sanitizeHttpUrl(params.problemUrl),
      problemText: truncate(params.problemText.trim() || 'Problem', BLUEPRINT_LIMITS.PROBLEM_TEXT_MAX),
      language: params.language,
      saved: Boolean(params.saved),
      topics: boundedTopics,
      optimalTimeComplexity: truncate(
        params.analysisData.approaches.optimal.timeComplexity || params.analysisData.complexity.worst || '',
        BLUEPRINT_LIMITS.COMPLEXITY_MAX
      ),
      optimalSpaceComplexity: truncate(
        params.analysisData.approaches.optimal.spaceComplexity || params.analysisData.complexity.space || '',
        BLUEPRINT_LIMITS.COMPLEXITY_MAX
      ),
      notes: truncate(params.notes, BLUEPRINT_LIMITS.NOTES_MAX),
      activeCode: truncate(params.activeCode, BLUEPRINT_LIMITS.ACTIVE_CODE_MAX),
      analysisData: params.analysisData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleSavedFlag(
  uidRaw: string,
  analysisIdRaw: string,
  saved: boolean
): Promise<void> {
  const uid = sanitizeId(uidRaw);
  const analysisId = sanitizeId(analysisIdRaw);
  const path = `users/${uid}/analyses/${analysisId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'analyses', analysisId), {
      saved: Boolean(saved),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAnalysisNotes(
  uidRaw: string,
  analysisIdRaw: string,
  notes: string
): Promise<void> {
  const uid = sanitizeId(uidRaw);
  const analysisId = sanitizeId(analysisIdRaw);
  const path = `users/${uid}/analyses/${analysisId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'analyses', analysisId), {
      notes: truncate(notes, BLUEPRINT_LIMITS.NOTES_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAnalysisCode(
  uidRaw: string,
  analysisIdRaw: string,
  activeCode: string,
  language: SupportedLanguage
): Promise<void> {
  const uid = sanitizeId(uidRaw);
  const analysisId = sanitizeId(analysisIdRaw);
  const path = `users/${uid}/analyses/${analysisId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'analyses', analysisId), {
      activeCode: truncate(activeCode, BLUEPRINT_LIMITS.ACTIVE_CODE_MAX),
      language,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAnalysisRecord(uidRaw: string, analysisIdRaw: string): Promise<void> {
  const uid = sanitizeId(uidRaw);
  const analysisId = sanitizeId(analysisIdRaw);
  const path = `users/${uid}/analyses/${analysisId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'analyses', analysisId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearUnsavedHistory(uidRaw: string, ids: string[]): Promise<void> {
  const uid = sanitizeId(uidRaw);
  const path = `users/${uid}/analyses`;
  if (ids.length === 0) return;

  try {
    const batch = writeBatch(db);
    for (const rawId of ids.slice(0, 50)) {
      const id = sanitizeId(rawId);
      batch.delete(doc(db, 'users', uid, 'analyses', id));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
