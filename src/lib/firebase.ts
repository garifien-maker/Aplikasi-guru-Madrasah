import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User
} from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentSingleTabManager,
  memoryLocalCache,
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDocs,
  getDocFromServer,
  writeBatch
} from "firebase/firestore";
import firebaseConfigData from "../../firebase-applet-config.json";
import { Pengaturan } from "../types";

function cleanEnv(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().replace(/^["']|["']$/g, "");
}

function normalizeDatabaseId(rawValue: string): string {
  const cleaned = cleanEnv(rawValue);
  if (!cleaned) return "";
  const lower = cleaned.toLowerCase();
  // Common Vercel configuration mistake: typing "default" without parentheses
  if (lower === "default" || lower === "(default)" || lower === "null" || lower === "undefined") {
    return "(default)";
  }
  return cleaned;
}

const envApiKey =
  cleanEnv(import.meta.env.VITE_PENGATURAN_FIREBASE_API_KEY) ||
  cleanEnv(import.meta.env.VITE_FIREBASE_API_KEY);
const envAuthDomain =
  cleanEnv(import.meta.env.VITE_PENGATURAN_FIREBASE_AUTH_DOMAIN) ||
  cleanEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN);
const envProjectId =
  cleanEnv(import.meta.env.VITE_PENGATURAN_FIREBASE_PROJECT_ID) ||
  cleanEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID);
const envStorageBucket =
  cleanEnv(import.meta.env.VITE_PENGATURAN_FIREBASE_STORAGE_BUCKET) ||
  cleanEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET);
const envMessagingSenderId =
  cleanEnv(import.meta.env.VITE_PENGATURAN_FIREBASE_MESSAGING_SENDER_ID) ||
  cleanEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID);
const envAppId =
  cleanEnv(import.meta.env.VITE_PENGATURAN_FIREBASE_APP_ID) ||
  cleanEnv(import.meta.env.VITE_FIREBASE_APP_ID);
const envDatabaseId = normalizeDatabaseId(
  cleanEnv(import.meta.env.VITE_PENGATURAN_FIREBASE_DATABASE_ID) ||
    cleanEnv(import.meta.env.VITE_FIREBASE_DATABASE_ID)
);

// Detect if user supplied any custom Firebase env vars (e.g. on Vercel)
const hasAnyCustomEnv = Boolean(
  envApiKey || envAuthDomain || envProjectId || envAppId || envStorageBucket || envMessagingSenderId
);
const isCustomFirebaseProject = Boolean(
  hasAnyCustomEnv && (!envProjectId || envProjectId !== firebaseConfigData.projectId)
);

// Detect partial custom env configuration so two Firebase projects are NEVER silently mixed
const missingCustomEnvVars: string[] = [];
if (isCustomFirebaseProject) {
  if (!envApiKey) missingCustomEnvVars.push("VITE_FIREBASE_API_KEY");
  if (!envAuthDomain) missingCustomEnvVars.push("VITE_FIREBASE_AUTH_DOMAIN");
  if (!envProjectId) missingCustomEnvVars.push("VITE_FIREBASE_PROJECT_ID");
  if (!envAppId) missingCustomEnvVars.push("VITE_FIREBASE_APP_ID");
}

// Resolve Firebase Configuration without silently mixing Project A and Project B keys
const firebaseConfig = isCustomFirebaseProject
  ? {
      apiKey: envApiKey,
      authDomain: envAuthDomain,
      projectId: envProjectId,
      storageBucket: envStorageBucket,
      messagingSenderId: envMessagingSenderId,
      appId: envAppId
    }
  : {
      apiKey: envApiKey || firebaseConfigData.apiKey,
      authDomain: envAuthDomain || firebaseConfigData.authDomain,
      projectId: envProjectId || firebaseConfigData.projectId,
      storageBucket: envStorageBucket || firebaseConfigData.storageBucket,
      messagingSenderId: envMessagingSenderId || firebaseConfigData.messagingSenderId,
      appId: envAppId || firebaseConfigData.appId
    };

// Crucial fix: When using a custom Firebase project on Vercel without an explicit VITE_FIREBASE_DATABASE_ID,
// default to "(default)" instead of falling back to the AI Studio database ID from another project.
const dbId =
  envDatabaseId ||
  (isCustomFirebaseProject
    ? "(default)"
    : normalizeDatabaseId(firebaseConfigData.firestoreDatabaseId || "(default)"));

const isDefaultDatabase = !dbId || dbId === "(default)";

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Firebase Auth & Google Auth Provider
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: "select_account"
});

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write"
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export interface FirestoreSyncError {
  code: string;
  path: string;
  message: string;
}

export interface SnapshotMeta {
  fromCache: boolean;
  hasPendingWrites: boolean;
  exists?: boolean;
}

export interface FirestoreDiagnosticResult {
  ok: boolean;
  latencyMs: number;
  projectId: string;
  databaseId: string;
  errorCode?: string;
  errorMessage?: string;
}

export function getFirebaseDebugInfo() {
  return {
    projectId: firebaseConfig.projectId || "(kosong)",
    databaseId: dbId || "(default)",
    isCustomFirebaseProject,
    missingCustomEnvVars
  };
}

// Structured error helper per Firebase integration best practices
export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL
        })) || []
    },
    operationType,
    path
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Sync Error Pub/Sub so UI can inform user when Rules, Env Vars, or Database ID block writes/reads
const firestoreErrorListeners = new Set<(err: FirestoreSyncError | null) => void>();
let currentFirestoreError: FirestoreSyncError | null =
  missingCustomEnvVars.length > 0
    ? {
        code: "invalid-config",
        path: "firebase-config",
        message: `Konfigurasi Environment Variables Firebase di Vercel belum lengkap. Variabel yang belum terisi: ${missingCustomEnvVars.join(", ")}. Lengkapi di Vercel Settings -> Environment Variables lalu Redeploy.`
      }
    : null;

function reportFirestoreError(err: FirestoreSyncError | null) {
  if (
    currentFirestoreError?.code === err?.code &&
    currentFirestoreError?.message === err?.message
  ) {
    return;
  }
  currentFirestoreError = err;
  firestoreErrorListeners.forEach((listener) => listener(err));
}

export function clearFirestoreError() {
  if (missingCustomEnvVars.length > 0) return;
  reportFirestoreError(null);
}

export function subscribeFirestoreError(
  callback: (err: FirestoreSyncError | null) => void
): () => void {
  firestoreErrorListeners.add(callback);
  callback(currentFirestoreError);
  return () => {
    firestoreErrorListeners.delete(callback);
  };
}

function formatFriendlyFirestoreError(err: any, path: string): FirestoreSyncError {
  const code = String(err?.code || "unknown");
  const rawMessage = String(err?.message || err || "");

  if (code === "permission-denied" || rawMessage.includes("Missing or insufficient permissions")) {
    return {
      code: "permission-denied",
      path,
      message: `Akses Cloud Firestore ditolak (Permission Denied) pada project "${firebaseConfig.projectId}". Buka Firebase Console -> Firestore Database -> Rules, lalu publikasikan aturan yang mengizinkan akses pada path users/{userId}/{document=**} untuk pengguna yang sudah login.`
    };
  }

  if (code === "not-found" || rawMessage.includes("does not exist")) {
    return {
      code: "not-found",
      path,
      message: `Database Firestore "${dbId}" tidak ditemukan di project "${firebaseConfig.projectId}". Pastikan Anda sudah membuat Cloud Firestore Database di Firebase Console dan mengisi VITE_FIREBASE_DATABASE_ID dengan "(default)" (dengan tanda kurung).`
    };
  }

  if (code === "resource-exhausted" || rawMessage.includes("Quota exceeded")) {
    return {
      code: "resource-exhausted",
      path,
      message: `Kuota harian gratis Firestore (Spark Plan) pada project "${firebaseConfig.projectId}" telah habis. Kuota akan direset otomatis besok atau dapat ditingkatkan di Firebase Console.`
    };
  }

  if (
    code === "unavailable" ||
    code === "deadline-exceeded" ||
    rawMessage.includes("client is offline") ||
    rawMessage.includes("Backend didn't respond")
  ) {
    return {
      code: "unavailable",
      path,
      message: `Server Cloud Firestore (${firebaseConfig.projectId} / ${dbId}) tidak merespons. Periksa apakah: (1) Cloud Firestore sudah dibuat di Firebase Console (bukan Realtime Database), (2) VITE_FIREBASE_PROJECT_ID & VITE_FIREBASE_DATABASE_ID sesuai, dan (3) jaringan/Wi-Fi tidak memblokir firestore.googleapis.com.`
    };
  }

  return {
    code,
    path,
    message: rawMessage || "Terjadi kendala saat menyinkronkan data dengan Firebase."
  };
}

/**
 * Recursively strips `undefined` values because Firestore rejects `undefined` fields.
 */
function sanitizeForFirestore<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  if (typeof value === "object" && !(value instanceof Date)) {
    const cleaned: Record<string, any> = {};
    for (const [k, v] of Object.entries(value as Record<string, any>)) {
      if (v !== undefined) {
        cleaned[k] = sanitizeForFirestore(v);
      }
    }
    return cleaned as T;
  }
  return value;
}

/**
 * Get Current Active User UID from Firebase Auth or Local Storage Session
 */
export function getCurrentUserUid(): string {
  if (auth.currentUser?.uid) {
    return auth.currentUser.uid;
  }
  if (typeof window !== "undefined") {
    try {
      const storedUid = localStorage.getItem("edadmin_user_uid");
      if (storedUid) return storedUid;
      const stored = localStorage.getItem("edadmin_user");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.uid) return parsed.uid;
      }
    } catch {}
  }
  return "";
}

let isGoogleSignInInProgress = false;

async function persistGoogleUserSession(user: User): Promise<void> {
  const token = await user.getIdToken();
  localStorage.setItem("edadmin_auth_token", token);
  localStorage.setItem("edadmin_user_uid", user.uid);
  localStorage.setItem(
    "edadmin_user",
    JSON.stringify({
      uid: user.uid,
      email: user.email,
      name: user.displayName || user.email || "Pengguna Google",
      photoURL: user.photoURL || "",
      provider: "google"
    })
  );

  // Trigger storage event for cross-component sync
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("storage"));
  }
}

function clearLocalSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("edadmin_auth_token");
  localStorage.removeItem("edadmin_user");
  localStorage.removeItem("edadmin_user_uid");
  window.dispatchEvent(new Event("storage"));
}

/**
 * Sign in with Google Popup via Firebase Authentication (Spark Plan compatible)
 */
export async function signInWithGoogle(): Promise<User | null> {
  if (isGoogleSignInInProgress) {
    return null;
  }

  isGoogleSignInInProgress = true;
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    await persistGoogleUserSession(user);
    return user;
  } catch (error: any) {
    const code = error?.code as string | undefined;

    // Handle race condition where auth completed just as the popup closed
    if (code === "auth/popup-closed-by-user" && auth.currentUser) {
      await persistGoogleUserSession(auth.currentUser);
      return auth.currentUser;
    }

    // User closed or cancelled the popup — expected interaction, not an application error
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
      return null;
    }

    // Expected environment/user errors that are surfaced cleanly in the UI
    if (code === "auth/popup-blocked" || code === "auth/network-request-failed") {
      console.warn(`Firebase Google Sign-In notice (${code}):`, error?.message || error);
      throw error;
    }

    console.error("Firebase Google Sign-In error:", error);
    throw error;
  } finally {
    isGoogleSignInInProgress = false;
  }
}

/**
 * Sign out from Firebase Auth and clear local credentials
 */
export async function logOut(): Promise<void> {
  try {
    await signOut(auth);
  } catch (err) {
    console.warn("SignOut notice:", err);
  } finally {
    clearLocalSession();
    clearFirestoreError();
  }
}

/**
 * Listen to Firebase Auth state changes.
 * Always fires once on startup after Firebase finishes restoring the persisted session.
 */
export function onAuthUserChanged(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, (user) => {
    if (user) {
      localStorage.setItem("edadmin_user_uid", user.uid);
      localStorage.setItem(
        "edadmin_user",
        JSON.stringify({
          uid: user.uid,
          email: user.email,
          name: user.displayName || user.email || "Pengguna Google",
          photoURL: user.photoURL || "",
          provider: "google"
        })
      );
      user
        .getIdToken()
        .then((token) => {
          localStorage.setItem("edadmin_auth_token", token);
        })
        .catch(() => {});
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("storage"));
      }
    } else {
      clearLocalSession();
    }
    callback(user);
  });
}

/**
 * Kept for backward compatibility. Both AI Studio and Vercel now connect directly
 * to their configured Firestore databases without silent localStorage hijacking.
 */
export function isRemixInstance(): boolean {
  return false;
}

export function checkDatabaseAuthorization(): { authorized: boolean; reason?: string } {
  return { authorized: true };
}

// Always enable experimentalAutoDetectLongPolling so users behind Indonesian school Wi-Fi,
// corporate proxies, or mobile NAT firewalls automatically fall back cleanly instead of hanging 30s+.
// Use persistentSingleTabManager({ forceOwnership: true }) to avoid multi-tab IndexedDB lease stalls
// (4-15s startup hang after tab crashes or hard refreshes) while keeping instant offline cache.
function createFirestoreInstance() {
  const initWithSettings = (settings: Record<string, any>) => {
    return isDefaultDatabase
      ? initializeFirestore(app, settings)
      : initializeFirestore(app, settings, dbId);
  };

  try {
    return initWithSettings({
      experimentalAutoDetectLongPolling: true,
      localCache: persistentLocalCache({
        tabManager: persistentSingleTabManager({ forceOwnership: true })
      })
    });
  } catch {
    try {
      return initWithSettings({
        experimentalAutoDetectLongPolling: true,
        localCache: memoryLocalCache()
      });
    } catch {
      return isDefaultDatabase ? getFirestore(app) : getFirestore(app, dbId);
    }
  }
}

export const firestore = createFirestoreInstance();

// Startup connectivity test per Firebase integration best practices.
// Checks reachability & database ID validity without throwing uncaught errors on strict user rules.
async function testConnection() {
  if (typeof window === "undefined" || missingCustomEnvVars.length > 0) return;
  try {
    await getDocFromServer(doc(firestore, "test", "connection"));
  } catch (error: any) {
    const code = String(error?.code || "");
    const message = String(error?.message || "");
    if (message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
    } else if (code === "not-found" || message.includes("does not exist")) {
      console.error(
        `Firestore database "${dbId}" does not exist in project "${firebaseConfig.projectId}".`
      );
      reportFirestoreError(formatFriendlyFirestoreError(error, "test/connection"));
    }
    // Note: permission-denied on test/connection is expected when owner-scoped rules are active
  }
}
testConnection();

/**
 * Active diagnostic probe for verifying real-time Cloud Firestore connectivity & rules.
 */
export async function runFirestoreDiagnostic(uid?: string): Promise<FirestoreDiagnosticResult> {
  const startedAt = Date.now();
  const base = {
    projectId: firebaseConfig.projectId || "(kosong)",
    databaseId: dbId || "(default)"
  };

  if (missingCustomEnvVars.length > 0) {
    return {
      ...base,
      ok: false,
      latencyMs: 0,
      errorCode: "invalid-config",
      errorMessage: `Variabel Vercel belum lengkap: ${missingCustomEnvVars.join(", ")}`
    };
  }

  const targetUid = uid || auth.currentUser?.uid || getCurrentUserUid();
  if (!targetUid) {
    return {
      ...base,
      ok: false,
      latencyMs: 0,
      errorCode: "unauthenticated",
      errorMessage: "Pengguna belum login ke Firebase Auth."
    };
  }

  const probePath = `users/${targetUid}/${COLLECTIONS.PENGATURAN}/config`;
  let timer: ReturnType<typeof setTimeout> | null = null;

  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        const timeoutErr: any = new Error(
          `Timeout >8 detik saat menghubungi Cloud Firestore (${base.projectId} / ${base.databaseId}).`
        );
        timeoutErr.code = "deadline-exceeded";
        reject(timeoutErr);
      }, 8000);
    });

    await Promise.race([
      getDocFromServer(doc(firestore, "users", targetUid, COLLECTIONS.PENGATURAN, "config")),
      timeoutPromise
    ]);

    clearFirestoreError();
    return {
      ...base,
      ok: true,
      latencyMs: Date.now() - startedAt
    };
  } catch (err: any) {
    const friendly = formatFriendlyFirestoreError(err, probePath);
    reportFirestoreError(friendly);
    return {
      ...base,
      ok: false,
      latencyMs: Date.now() - startedAt,
      errorCode: friendly.code,
      errorMessage: friendly.message
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// Collections references
export const COLLECTIONS = {
  KELAS: "kelas",
  SISWA: "data_siswa",
  MAPEL: "mapel",
  JADWAL: "jadwal",
  LOG_ABSENSI: "log_absensi",
  DATA_NILAI: "data_nilai",
  JURNAL_AGENDA: "jurnal_agenda",
  SISWA_BIMBINGAN: "siswa_bimbingan",
  BIMBINGAN_WALI: "bimbingan_wali",
  PENGATURAN: "pengaturan"
};

// Real-time Sync Status Tracker (tracks in-flight writes, pending Firestore metadata writes, and initial snapshot sync)
export type SyncStatus = "synced" | "syncing";

const syncStatusListeners = new Set<(status: SyncStatus) => void>();
let activeWriteOperations = 0;
const pendingSnapshotKeys = new Set<string>();
const loadingSnapshotKeys = new Set<string>();
let settleTimer: ReturnType<typeof setTimeout> | null = null;
let currentSyncStatus: SyncStatus = "synced";
let snapshotListenerSeq = 0;

function computeRawSyncing(): boolean {
  return (
    activeWriteOperations > 0 ||
    pendingSnapshotKeys.size > 0 ||
    loadingSnapshotKeys.size > 0
  );
}

function notifySyncListeners(nextStatus: SyncStatus) {
  if (currentSyncStatus === nextStatus) return;
  currentSyncStatus = nextStatus;
  syncStatusListeners.forEach((listener) => listener(nextStatus));
}

function updateSyncStatus(minVisibleDelayMs = 0) {
  if (computeRawSyncing()) {
    if (settleTimer) {
      clearTimeout(settleTimer);
      settleTimer = null;
    }
    notifySyncListeners("syncing");
    return;
  }

  if (minVisibleDelayMs > 0 && currentSyncStatus === "syncing") {
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      settleTimer = null;
      if (!computeRawSyncing()) {
        notifySyncListeners("synced");
      }
    }, minVisibleDelayMs);
  } else if (!settleTimer) {
    notifySyncListeners("synced");
  }
}

function beginWriteOperation() {
  activeWriteOperations += 1;
  updateSyncStatus();
}

function endWriteOperation() {
  activeWriteOperations = Math.max(0, activeWriteOperations - 1);
  updateSyncStatus(250);
}

export function getSyncStatus(): SyncStatus {
  return currentSyncStatus;
}

export function subscribeSyncStatus(callback: (status: SyncStatus) => void): () => void {
  syncStatusListeners.add(callback);
  callback(currentSyncStatus);
  return () => {
    syncStatusListeners.delete(callback);
  };
}

function resolveTargetUid(uid?: string): string {
  const resolved = uid || auth.currentUser?.uid || getCurrentUserUid();
  if (!resolved) {
    throw new Error("Sesi pengguna belum aktif. Silakan login kembali dengan akun Google Anda.");
  }
  return resolved;
}

// User-scoped Collection Reference
export function getUserCollectionRef(collectionName: string, uid?: string) {
  const targetUid = resolveTargetUid(uid);
  return collection(firestore, "users", targetUid, collectionName);
}

// User-scoped Document Reference
export function getUserDocRef(collectionName: string, docId: string, uid?: string) {
  const targetUid = resolveTargetUid(uid);
  return doc(firestore, "users", targetUid, collectionName, docId);
}

// Generic Realtime Subscription with IndexedDB persistence & user isolation
export function subscribeCollection<T>(
  collectionName: string,
  callback: (data: T[]) => void,
  uid?: string,
  onMeta?: (meta: SnapshotMeta) => void
) {
  const targetUid = uid || auth.currentUser?.uid || getCurrentUserUid();
  if (!targetUid) {
    return () => {};
  }

  const listenerKey = `${targetUid}:${collectionName}:${++snapshotListenerSeq}`;
  const path = `users/${targetUid}/${collectionName}`;
  let hasEmittedData = false;
  loadingSnapshotKeys.add(listenerKey);
  updateSyncStatus();

  const colRef = collection(firestore, "users", targetUid, collectionName);
  const unsub = onSnapshot(
    colRef,
    { includeMetadataChanges: true },
    (snapshot) => {
      loadingSnapshotKeys.delete(listenerKey);
      if (snapshot.metadata.hasPendingWrites) {
        pendingSnapshotKeys.add(listenerKey);
      } else {
        pendingSnapshotKeys.delete(listenerKey);
      }
      if (!snapshot.metadata.fromCache) {
        clearFirestoreError();
      }
      updateSyncStatus(200);

      if (!hasEmittedData || snapshot.docChanges().length > 0) {
        hasEmittedData = true;
        const items: T[] = [];
        snapshot.forEach((docSnap) => {
          items.push({ id: docSnap.id, ...docSnap.data() } as unknown as T);
        });
        callback(items);
      }
      onMeta?.({
        fromCache: snapshot.metadata.fromCache,
        hasPendingWrites: snapshot.metadata.hasPendingWrites
      });
    },
    (error) => {
      loadingSnapshotKeys.delete(listenerKey);
      pendingSnapshotKeys.delete(listenerKey);
      updateSyncStatus();
      console.error(`Firestore subscription error on ${path}:`, error);
      reportFirestoreError(formatFriendlyFirestoreError(error, path));
    }
  );

  return () => {
    unsub();
    loadingSnapshotKeys.delete(listenerKey);
    pendingSnapshotKeys.delete(listenerKey);
    updateSyncStatus();
  };
}

// Single Document Save/Update with user isolation
export async function saveDocument(
  collectionName: string,
  id: string,
  data: Record<string, any>,
  uid?: string
) {
  const targetUid = resolveTargetUid(uid);
  const path = `users/${targetUid}/${collectionName}/${id}`;
  beginWriteOperation();
  try {
    const docRef = doc(firestore, "users", targetUid, collectionName, id);
    const payload = sanitizeForFirestore({
      ...data,
      id,
      updatedAt: Date.now(),
      userUid: targetUid
    });
    await setDoc(docRef, payload, { merge: true });
    clearFirestoreError();
  } catch (err: any) {
    const friendly = formatFriendlyFirestoreError(err, path);
    reportFirestoreError(friendly);
    try {
      handleFirestoreError(err, OperationType.WRITE, path);
    } catch {
      throw new Error(friendly.message);
    }
  } finally {
    endWriteOperation();
  }
}

// Single Document Delete with user isolation
export async function deleteDocument(collectionName: string, id: string, uid?: string) {
  const targetUid = resolveTargetUid(uid);
  const path = `users/${targetUid}/${collectionName}/${id}`;
  beginWriteOperation();
  try {
    const docRef = doc(firestore, "users", targetUid, collectionName, id);
    await deleteDoc(docRef);
    clearFirestoreError();
  } catch (err: any) {
    if (err?.code === "not-found" || err?.message?.includes("not found")) {
      return;
    }
    const friendly = formatFriendlyFirestoreError(err, path);
    reportFirestoreError(friendly);
    try {
      handleFirestoreError(err, OperationType.DELETE, path);
    } catch {
      throw new Error(friendly.message);
    }
  } finally {
    endWriteOperation();
  }
}

// Batch Save Documents with user isolation & automatic 400-doc chunking
export async function batchSaveDocuments(
  collectionName: string,
  items: Array<{ id: string; [key: string]: any }>,
  uid?: string
) {
  if (!items || items.length === 0) return;
  const targetUid = resolveTargetUid(uid);
  const path = `users/${targetUid}/${collectionName}`;
  beginWriteOperation();
  try {
    const CHUNK_SIZE = 400;
    const now = Date.now();
    for (let i = 0; i < items.length; i += CHUNK_SIZE) {
      const chunk = items.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(firestore);
      chunk.forEach((item) => {
        const docRef = doc(firestore, "users", targetUid, collectionName, item.id);
        const payload = sanitizeForFirestore({
          ...item,
          updatedAt: now,
          userUid: targetUid
        });
        batch.set(docRef, payload, { merge: true });
      });
      await batch.commit();
    }
    clearFirestoreError();
  } catch (err: any) {
    const friendly = formatFriendlyFirestoreError(err, path);
    reportFirestoreError(friendly);
    try {
      handleFirestoreError(err, OperationType.WRITE, path);
    } catch {
      throw new Error(friendly.message);
    }
  } finally {
    endWriteOperation();
  }
}

/**
 * Security guard specifically for Pengaturan Database connection.
 */
export function checkPengaturanDatabaseAuthorization(): { authorized: boolean; reason?: string } {
  return { authorized: true };
}

// Pengaturan special helper (Doc ID: "config") with user isolation
export async function savePengaturan(config: Pengaturan, uid?: string) {
  const targetUid = resolveTargetUid(uid);
  const path = `users/${targetUid}/${COLLECTIONS.PENGATURAN}/config`;
  beginWriteOperation();
  try {
    const sanitized = sanitizeForFirestore(config);
    const docRef = doc(firestore, "users", targetUid, COLLECTIONS.PENGATURAN, "config");
    await setDoc(docRef, { ...sanitized, updatedAt: Date.now(), userUid: targetUid }, { merge: true });
    clearFirestoreError();
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(`edadmin_pengaturan_isolated_${targetUid}`, JSON.stringify(sanitized));
      } catch {}
    }
  } catch (err: any) {
    const friendly = formatFriendlyFirestoreError(err, path);
    reportFirestoreError(friendly);
    try {
      handleFirestoreError(err, OperationType.WRITE, path);
    } catch {
      throw new Error(friendly.message);
    }
  } finally {
    endWriteOperation();
  }
}

export function subscribePengaturan(
  callback: (config: Pengaturan) => void,
  uid?: string,
  onMeta?: (meta: SnapshotMeta) => void
) {
  const targetUid = uid || auth.currentUser?.uid || getCurrentUserUid();
  if (!targetUid) {
    return () => {};
  }

  const listenerKey = `${targetUid}:${COLLECTIONS.PENGATURAN}:config:${++snapshotListenerSeq}`;
  const path = `users/${targetUid}/${COLLECTIONS.PENGATURAN}/config`;
  let lastEmittedJson = "";
  loadingSnapshotKeys.add(listenerKey);
  updateSyncStatus();

  const docRef = doc(firestore, "users", targetUid, COLLECTIONS.PENGATURAN, "config");
  const unsub = onSnapshot(
    docRef,
    { includeMetadataChanges: true },
    (docSnap) => {
      loadingSnapshotKeys.delete(listenerKey);
      if (docSnap.metadata.hasPendingWrites) {
        pendingSnapshotKeys.add(listenerKey);
      } else {
        pendingSnapshotKeys.delete(listenerKey);
      }
      if (!docSnap.metadata.fromCache) {
        clearFirestoreError();
      }
      updateSyncStatus(200);

      if (docSnap.exists()) {
        const data = docSnap.data() as Pengaturan;
        const serialized = JSON.stringify(data);
        if (serialized !== lastEmittedJson) {
          lastEmittedJson = serialized;
          callback(data);
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem(`edadmin_pengaturan_isolated_${targetUid}`, serialized);
            } catch {}
          }
        }
      }
      onMeta?.({
        fromCache: docSnap.metadata.fromCache,
        hasPendingWrites: docSnap.metadata.hasPendingWrites,
        exists: docSnap.exists()
      });
    },
    (error) => {
      loadingSnapshotKeys.delete(listenerKey);
      pendingSnapshotKeys.delete(listenerKey);
      updateSyncStatus();
      console.error(`Firestore pengaturan subscription error for ${path}:`, error);
      reportFirestoreError(formatFriendlyFirestoreError(error, path));
    }
  );

  return () => {
    unsub();
    loadingSnapshotKeys.delete(listenerKey);
    pendingSnapshotKeys.delete(listenerKey);
    updateSyncStatus();
  };
}

// Clear / Wipe All Collections in Database for the logged-in User
export async function clearAllDatabaseCollections(uid?: string) {
  const targetUid = resolveTargetUid(uid);
  localStorage.setItem(`edadmin_database_cleared_${targetUid}`, "true");
  beginWriteOperation();
  try {
    const collectionsToClear = [
      COLLECTIONS.KELAS,
      COLLECTIONS.SISWA,
      COLLECTIONS.MAPEL,
      COLLECTIONS.JADWAL,
      COLLECTIONS.LOG_ABSENSI,
      COLLECTIONS.DATA_NILAI,
      COLLECTIONS.JURNAL_AGENDA,
      COLLECTIONS.SISWA_BIMBINGAN,
      COLLECTIONS.BIMBINGAN_WALI
    ];

    // 1. Set isDatabaseCleared flag in user Firestore configuration
    try {
      const configDocRef = doc(firestore, "users", targetUid, COLLECTIONS.PENGATURAN, "config");
      await setDoc(
        configDocRef,
        { isDatabaseCleared: true, hasSeededInitialData: true, updatedAt: Date.now(), userUid: targetUid },
        { merge: true }
      );
    } catch (err) {
      console.warn(`Could not set isDatabaseCleared flag for users/${targetUid}:`, err);
    }

    // 2. Clear all collections in Firestore under users/{targetUid}
    for (const colName of collectionsToClear) {
      try {
        const colRef = collection(firestore, "users", targetUid, colName);
        const snapshot = await getDocs(colRef);
        if (!snapshot.empty) {
          const docs = snapshot.docs;
          for (let i = 0; i < docs.length; i += 200) {
            const chunk = docs.slice(i, i + 200);
            try {
              const batch = writeBatch(firestore);
              chunk.forEach((docSnap) => {
                batch.delete(docSnap.ref);
              });
              await batch.commit();
            } catch (batchErr) {
              console.warn(
                `Batch delete failed for users/${targetUid}/${colName}, fallback to individual:`,
                batchErr
              );
              for (const docSnap of chunk) {
                try {
                  await deleteDoc(docSnap.ref);
                } catch (singleErr) {
                  console.warn(
                    `Notice: Could not delete doc ${docSnap.id} in users/${targetUid}/${colName}:`,
                    singleErr
                  );
                }
              }
            }
          }
        }
      } catch (err: any) {
        console.warn(`Notice while clearing users/${targetUid}/${colName}:`, err);
      }
    }
  } finally {
    endWriteOperation();
  }
}
