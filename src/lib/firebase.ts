import { initializeApp, getApps, getApp } from 'firebase/app'
import { getFirestore, initializeFirestore, memoryLocalCache } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'
import { getStorage } from 'firebase/storage'

// Non-empty placeholders allow `next build` when env is not filled yet; replace with real values in .env.local.
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'AIzaSyBuildPlaceholder00000000000000000',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'placeholder.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'placeholder-project',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'placeholder-project.appspot.com',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '000000000000',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:000000000000:web:0000000000000000000000',
}

const app = getApps().length ? getApp() : initializeApp(firebaseConfig)

// בדפדפן: מטמון בזיכרון בלבד. המטמון הקבוע (IndexedDB + ניהול כמה לשוניות) גרם לדפים להיתקע על
// "טוען…" (נעילת לשונית ישנה / IndexedDB תקוע אחרי עדכון גרסה) עד רענון. זיהוי אוטומטי של long-polling
// לרשתות/פרוקסי שחוסמים את הערוץ הרגיל. בשרת (SSR): Firestore רגיל.
function createDb() {
  if (typeof window === 'undefined') return getFirestore(app)
  try {
    return initializeFirestore(app, {
      localCache: memoryLocalCache(),
      experimentalAutoDetectLongPolling: true,
    })
  } catch {
    // אם כבר אותחל (למשל hot-reload) — נשתמש בקיים
    return getFirestore(app)
  }
}

export const db = createDb()
export const auth = getAuth(app)
export const storage = getStorage(app)
export default app
