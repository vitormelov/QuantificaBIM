import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth'
import { auth, isFirebaseConfigured } from '@/firebase/config'

const LOCAL_USER_KEY = 'qbim_local_user'

export interface AuthUser {
  uid: string
  email: string | null
}

function localUser(): AuthUser {
  const raw = localStorage.getItem(LOCAL_USER_KEY)
  if (raw) return JSON.parse(raw) as AuthUser
  const user: AuthUser = {
    uid: 'local_dev_user',
    email: 'dev@quantifica.local',
  }
  localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user))
  return user
}

export const authService = {
  isConfigured: isFirebaseConfigured,

  async signIn(email: string, password: string): Promise<AuthUser> {
    if (!isFirebaseConfigured || !auth) {
      const user = { uid: 'local_dev_user', email }
      localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user))
      return user
    }
    const cred = await signInWithEmailAndPassword(auth, email, password)
    return { uid: cred.user.uid, email: cred.user.email }
  },

  async signUp(email: string, password: string): Promise<AuthUser> {
    if (!isFirebaseConfigured || !auth) {
      const user = { uid: 'local_dev_user', email }
      localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user))
      return user
    }
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    return { uid: cred.user.uid, email: cred.user.email }
  },

  async signOut(): Promise<void> {
    if (!isFirebaseConfigured || !auth) {
      localStorage.removeItem(LOCAL_USER_KEY)
      return
    }
    await signOut(auth)
  },

  getLocalUser(): AuthUser | null {
    if (isFirebaseConfigured) return null
    return localUser()
  },

  subscribe(callback: (user: AuthUser | null) => void): () => void {
    if (!isFirebaseConfigured || !auth) {
      callback(localUser())
      return () => undefined
    }
    return onAuthStateChanged(auth, (user: User | null) => {
      if (!user) {
        callback(null)
        return
      }
      callback({ uid: user.uid, email: user.email })
    })
  },
}
