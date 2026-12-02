import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getApps, initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
  type UserCredential,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { auth, db, firebaseConfig } from "./firebase";

export type UserRole = "admin" | "viewer";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

const USERS_COLLECTION = "users";
const BOOTSTRAP_COLLECTION = "rivex_meta";
const BOOTSTRAP_DOCUMENT = "bootstrap";
const PROVISIONING_APP = "rivex-viewer-provisioning";
const LEGACY_USERS_KEY = "rivex_users";
const LEGACY_SESSION_KEY = "rivex_session";

function toAuthUser(id: string, data: Record<string, unknown>): AuthUser {
  const createdAt = data.createdAt as { toDate?: () => Date } | undefined;
  return {
    id,
    name: typeof data.name === "string" && data.name.trim() ? data.name : "RiVex User",
    email: typeof data.email === "string" ? data.email : "",
    role: data.role === "admin" ? "admin" : "viewer",
    createdAt:
      createdAt && typeof createdAt.toDate === "function"
        ? createdAt.toDate().toISOString()
        : "",
  };
}

function errorCode(error: unknown): string {
  return typeof error === "object" && error !== null && "code" in error
    ? String((error as { code?: unknown }).code ?? "")
    : "";
}

/** Converts Firebase errors into messages that make sense in the UI. */
export function toFriendlyError(error: unknown): Error {
  if (error instanceof Error && !errorCode(error)) return error;
  const code = errorCode(error);
  const messages: Record<string, string> = {
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/invalid-login-credentials": "Incorrect email or password.",
    "auth/wrong-password": "Incorrect email or password.",
    "auth/user-not-found": "Incorrect email or password.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/missing-password": "Enter your password.",
    "auth/email-already-in-use": "An account already uses that email address.",
    "auth/weak-password": "Use a password with at least 8 characters.",
    "auth/too-many-requests": "Too many attempts. Wait a moment, then try again.",
    "auth/network-request-failed": "Network error. Check your connection and try again.",
    "auth/operation-not-allowed":
      "Email/password sign-in is not enabled in Firebase Authentication.",
    "auth/user-disabled": "This account has been disabled.",
    "permission-denied":
      "Firestore denied this request. Deploy the included firestore.rules file to the Firebase project.",
    unavailable: "Cloud Firestore is unavailable. Check your connection and try again.",
    "failed-precondition":
      "Cloud Firestore is not ready. Confirm that the database is enabled for this project.",
  };
  if (messages[code]) return new Error(messages[code]);
  if (error instanceof Error && error.message) return error;
  return new Error("Something went wrong. Please try again.");
}

async function fetchProfile(uid: string): Promise<AuthUser | null> {
  const snapshot = await getDoc(doc(db, USERS_COLLECTION, uid));
  if (!snapshot.exists()) return null;
  const data = snapshot.data();
  if (data.disabled === true) return null;
  return toAuthUser(snapshot.id, data);
}

async function createProfile(user: User, name: string, email: string): Promise<AuthUser> {
  const bootstrapRef = doc(db, BOOTSTRAP_COLLECTION, BOOTSTRAP_DOCUMENT);
  const profileRef = doc(db, USERS_COLLECTION, user.uid);

  const role = await runTransaction(db, async (transaction) => {
    const bootstrap = await transaction.get(bootstrapRef);
    const isFirstAccount = !bootstrap.exists();
    const assignedRole: UserRole = isFirstAccount ? "admin" : "viewer";

    if (isFirstAccount) {
      transaction.set(bootstrapRef, {
        adminUid: user.uid,
        adminEmail: email,
        createdAt: serverTimestamp(),
      });
    }

    transaction.set(profileRef, {
      name,
      email,
      role: assignedRole,
      disabled: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return assignedRole;
  });

  return {
    id: user.uid,
    name,
    email,
    role,
    createdAt: new Date().toISOString(),
  };
}

export async function signIn(email: string, password: string): Promise<AuthUser> {
  let credential: UserCredential | null = null;
  try {
    credential = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
    const profile = await fetchProfile(credential.user.uid);
    if (!profile) {
      await signOut(auth).catch(() => undefined);
      throw new Error(
        "This account does not have a RiVex workspace profile. Contact an administrator.",
      );
    }
    return profile;
  } catch (error) {
    if (credential) await signOut(auth).catch(() => undefined);
    throw toFriendlyError(error);
  }
}

export async function signUp(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthUser> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (name.length < 2) throw new Error("Enter your full name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid email address.");
  }
  if (input.password.length < 8) {
    throw new Error("Use a password with at least 8 characters.");
  }

  let credential: UserCredential | null = null;
  try {
    credential = await createUserWithEmailAndPassword(auth, email, input.password);
    await updateProfile(credential.user, { displayName: name });
    return await createProfile(credential.user, name, email);
  } catch (error) {
    if (credential) await deleteUser(credential.user).catch(() => undefined);
    throw toFriendlyError(error);
  }
}

export function signOutUser(): void {
  void signOut(auth);
}

export async function requestPasswordReset(email: string): Promise<void> {
  const address = email.trim().toLowerCase();
  if (!address) throw new Error("Enter your email address first.");
  try {
    await sendPasswordResetEmail(auth, address);
  } catch (error) {
    throw toFriendlyError(error);
  }
}

function provisioningAuth() {
  const existing = getApps().find((app) => app.name === PROVISIONING_APP);
  const app = existing ?? initializeApp(firebaseConfig, PROVISIONING_APP);
  return getAuth(app);
}

export async function createViewer(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthUser> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (name.length < 2) throw new Error("Enter the user's full name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
  if (input.password.length < 8) throw new Error("Use a password with at least 8 characters.");

  const secondaryAuth = provisioningAuth();
  let credential: UserCredential | null = null;
  try {
    credential = await createUserWithEmailAndPassword(secondaryAuth, email, input.password);
    await updateProfile(credential.user, { displayName: name });
    await setDoc(doc(db, USERS_COLLECTION, credential.user.uid), {
      name,
      email,
      role: "viewer",
      disabled: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: credential.user.uid,
      name,
      email,
      role: "viewer",
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    if (credential) await deleteUser(credential.user).catch(() => undefined);
    throw toFriendlyError(error);
  } finally {
    await signOut(secondaryAuth).catch(() => undefined);
  }
}

/**
 * Removes the Firestore profile that grants workspace access. The Firebase
 * Authentication identity remains and must be removed with the Admin SDK or
 * Firebase console to free the email address.
 */
export async function removeViewer(id: string): Promise<void> {
  if (auth.currentUser?.uid === id) {
    throw new Error("You cannot remove your own account.");
  }
  try {
    await deleteDoc(doc(db, USERS_COLLECTION, id));
  } catch (error) {
    throw toFriendlyError(error);
  }
}

export async function listUsers(): Promise<AuthUser[]> {
  try {
    const snapshot = await getDocs(collection(db, USERS_COLLECTION));
    return snapshot.docs
      .map((entry) => toAuthUser(entry.id, entry.data()))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  } catch (error) {
    throw toFriendlyError(error);
  }
}

interface AuthContextValue {
  user: AuthUser | null;
  isAdmin: boolean;
  loading: boolean;
  sessionError: string;
  login: (email: string, password: string) => Promise<AuthUser>;
  signup: (input: { name: string; email: string; password: string }) => Promise<AuthUser>;
  logout: () => void;
  resetPassword: (email: string) => Promise<void>;
  addViewer: (input: { name: string; email: string; password: string }) => Promise<AuthUser>;
  deleteViewer: (id: string) => Promise<void>;
  refreshUsers: () => Promise<AuthUser[]>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AuthUser | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [sessionError, setSessionError] = useState("");
  const [interactiveAuth, setInteractiveAuth] = useState(false);

  // Clear credentials left behind by the previous localStorage-based build.
  useEffect(() => {
    localStorage.removeItem(LEGACY_USERS_KEY);
    localStorage.removeItem(LEGACY_SESSION_KEY);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setFirebaseUser(nextUser);
      setInitialized(true);
      if (!nextUser) setProfile(null);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;

    let active = true;
    let missingProfileTimer: number | undefined;
    const profileRef = doc(db, USERS_COLLECTION, firebaseUser.uid);

    const unsubscribe = onSnapshot(
      profileRef,
      (snapshot) => {
        if (!active) return;
        if (missingProfileTimer !== undefined) {
          window.clearTimeout(missingProfileTimer);
          missingProfileTimer = undefined;
        }

        if (snapshot.exists()) {
          const data = snapshot.data();
          if (data.disabled === true) {
            setSessionError("This account has been disabled.");
            setProfile(null);
            void signOut(auth);
            return;
          }
          setProfile(toAuthUser(snapshot.id, data));
          setSessionError("");
          return;
        }

        // A freshly created account writes its profile just after the Auth
        // user appears. Give that write a moment before revoking the session.
        missingProfileTimer = window.setTimeout(async () => {
          if (!active) return;
          const fresh = await getDoc(profileRef).catch(() => null);
          if (!active) return;
          if (!fresh?.exists()) {
            setSessionError("This account no longer has access to RiVex.");
            setProfile(null);
            await signOut(auth).catch(() => undefined);
          }
        }, 4000);
      },
      (error) => {
        if (active) setSessionError(toFriendlyError(error).message);
      },
    );

    return () => {
      active = false;
      if (missingProfileTimer !== undefined) window.clearTimeout(missingProfileTimer);
      unsubscribe();
    };
  }, [firebaseUser]);

  const login = useCallback(async (email: string, password: string) => {
    // Keep the landing page mounted while Firebase switches auth state so a
    // failed attempt can display its error instead of being unmounted.
    setInteractiveAuth(true);
    try {
      const next = await signIn(email, password);
      setProfile(next);
      setSessionError("");
      return next;
    } finally {
      setInteractiveAuth(false);
    }
  }, []);

  const signup = useCallback(
    async (input: { name: string; email: string; password: string }) => {
      setInteractiveAuth(true);
      try {
        const next = await signUp(input);
        setProfile(next);
        setSessionError("");
        return next;
      } finally {
        setInteractiveAuth(false);
      }
    },
    [],
  );

  const logout = useCallback(() => {
    setSessionError("");
    setProfile(null);
    setFirebaseUser(null);
    signOutUser();
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    await requestPasswordReset(email);
  }, []);

  const addViewer = useCallback(
    async (input: { name: string; email: string; password: string }) => createViewer(input),
    [],
  );

  const deleteViewer = useCallback(async (id: string) => {
    await removeViewer(id);
  }, []);

  const refreshUsers = useCallback(async () => {
    if (profile?.role !== "admin") return [];
    return listUsers();
  }, [profile]);

  const loading =
    !initialized ||
    (Boolean(firebaseUser) && !profile && !sessionError && !interactiveAuth);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: profile,
      isAdmin: profile?.role === "admin",
      loading,
      sessionError,
      login,
      signup,
      logout,
      resetPassword,
      addViewer,
      deleteViewer,
      refreshUsers,
    }),
    [
      profile,
      loading,
      sessionError,
      login,
      signup,
      logout,
      resetPassword,
      addViewer,
      deleteViewer,
      refreshUsers,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
