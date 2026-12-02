import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import {
  getAnalytics,
  isSupported,
  logEvent,
  type Analytics,
} from "firebase/analytics";

/**
 * Firebase configuration for the RiVex web app.
 *
 * These values are public client identifiers. Environment variables are
 * supported so each Vercel environment can override them if needed; the
 * project's current Firebase configuration is used as the default.
 */
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? "AIzaSyCwbQFNyS66r6S02CCgA9JY_k1_oH_hw9c",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? "rivex-ebe89.firebaseapp.com",
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ??
    "https://rivex-ebe89-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? "rivex-ebe89",
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? "rivex-ebe89.firebasestorage.app",
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "975752160133",
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ??
    "1:975752160133:web:38e12836f10fffe1199aec",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID ?? "G-XJEN09HDJV",
};

export const firebaseApp: FirebaseApp = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

/** Firebase Authentication instance used by the account layer. */
export const auth = getAuth(firebaseApp);

/** Cloud Firestore database that stores account profiles and roles. */
export const db = getFirestore(firebaseApp);

let analyticsInstance: Analytics | null = null;
let analyticsReady: Promise<Analytics | null> | null = null;

/** Lazily initializes Firebase Analytics when the browser supports it. */
export function initAnalytics(): Promise<Analytics | null> {
  if (analyticsReady) return analyticsReady;

  analyticsReady = isSupported()
    .then((supported) => {
      if (!supported) return null;
      analyticsInstance = getAnalytics(firebaseApp);
      return analyticsInstance;
    })
    .catch(() => null);

  return analyticsReady;
}

/** Fire a Firebase Analytics event; safe to call at any time. */
export function trackEvent(name: string, params: Record<string, unknown> = {}): void {
  if (!analyticsInstance) {
    void initAnalytics();
    return;
  }
  try {
    logEvent(analyticsInstance, name, params);
  } catch {
    // Analytics must never interrupt the user experience.
  }
}

export function trackPageView(path: string, title: string): void {
  trackEvent("page_view", {
    page_path: path,
    page_title: title,
    page_location: window.location.href,
  });
}
