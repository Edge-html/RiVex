import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type UserRole = "admin" | "viewer";

interface StoredUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  passwordHash: string;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

const USERS_KEY = "rivex_users";
const SESSION_KEY = "rivex_session";

const DEFAULT_USERS: StoredUser[] = [
  {
    id: "usr_admin",
    name: "RiVex Administrator",
    email: "admin@rivex.local",
    role: "admin",
    // SHA-256 of "RiVexAdmin2026!"
    passwordHash: "af162eeae827e47a67f989612c65be56b3223eb6094d4cdee3e7d4128365217d",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "usr_viewer",
    name: "RiVex Viewer",
    email: "viewer@rivex.local",
    role: "viewer",
    // SHA-256 of "RiVexViewer2026!"
    passwordHash: "a6988fdc87793f74e65a0c4dd53f318ef3271ace16d7971dd144bfb17e82eedf",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

function readUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return DEFAULT_USERS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_USERS;
    const users = parsed.filter(
      (user): user is StoredUser =>
        Boolean(user) &&
        typeof user.id === "string" &&
        typeof user.email === "string" &&
        typeof user.passwordHash === "string" &&
        (user.role === "admin" || user.role === "viewer"),
    );
    // Keep the built-in administrator available even if browser storage is partial.
    const hasAdmin = users.some((user) => user.email.toLowerCase() === "admin@rivex.local");
    return hasAdmin ? users : [DEFAULT_USERS[0], ...users];
  } catch {
    return DEFAULT_USERS;
  }
}

function writeUsers(users: StoredUser[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function toPublicUser(user: StoredUser): AuthUser {
  const { passwordHash: _passwordHash, ...publicUser } = user;
  return publicUser;
}

async function hashPassword(password: string): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Secure hashing is unavailable in this browser context.");
  }
  const data = new TextEncoder().encode(password);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function getCurrentUser(): AuthUser | null {
  const id = localStorage.getItem(SESSION_KEY);
  if (!id) return null;
  const stored = readUsers().find((user) => user.id === id);
  return stored ? toPublicUser(stored) : null;
}

export function listUsers(): AuthUser[] {
  return readUsers().map(toPublicUser);
}

export async function signIn(email: string, password: string): Promise<AuthUser> {
  const normalizedEmail = email.trim().toLowerCase();
  const user = readUsers().find((entry) => entry.email.toLowerCase() === normalizedEmail);
  if (!user) throw new Error("No account matches that email address.");
  const passwordHash = await hashPassword(password);
  if (passwordHash !== user.passwordHash) throw new Error("Incorrect password.");
  localStorage.setItem(SESSION_KEY, user.id);
  return toPublicUser(user);
}

export function signOut(): void {
  localStorage.removeItem(SESSION_KEY);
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

  const users = readUsers();
  if (users.some((user) => user.email.toLowerCase() === email)) {
    throw new Error("An account already uses that email address.");
  }

  const user: StoredUser = {
    id: `usr_${Date.now().toString(36)}`,
    name,
    email,
    role: "viewer",
    passwordHash: await hashPassword(input.password),
    createdAt: new Date().toISOString(),
  };
  writeUsers([...users, user]);
  return toPublicUser(user);
}

export function removeViewer(id: string): void {
  const users = readUsers();
  const target = users.find((user) => user.id === id);
  if (!target || target.role === "admin") return;
  writeUsers(users.filter((user) => user.id !== id));
  if (localStorage.getItem(SESSION_KEY) === id) signOut();
}

interface AuthContextValue {
  user: AuthUser | null;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => void;
  addViewer: (input: { name: string; email: string; password: string }) => Promise<AuthUser>;
  deleteViewer: (id: string) => void;
  refreshUsers: () => AuthUser[];
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => getCurrentUser());

  const login = useCallback(async (email: string, password: string) => {
    const next = await signIn(email, password);
    setUser(next);
    return next;
  }, []);

  const logout = useCallback(() => {
    signOut();
    setUser(null);
  }, []);

  const addViewer = useCallback(
    async (input: { name: string; email: string; password: string }) => {
      const next = await createViewer(input);
      return next;
    },
    [],
  );

  const deleteViewer = useCallback((id: string) => {
    removeViewer(id);
    setUser(getCurrentUser());
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAdmin: user?.role === "admin",
      login,
      logout,
      addViewer,
      deleteViewer,
      refreshUsers: listUsers,
    }),
    [user, login, logout, addViewer, deleteViewer],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
