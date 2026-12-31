'use client'
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { auth, googleProvider } from '@/lib/firebase'
import { ensureUserProfile, getUserProfile } from '@/lib/db'

const AuthContext = createContext({})

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const refreshProfile = useCallback(async (u = auth.currentUser) => {
    if (!u) { setProfile(null); return null }
    const p = await getUserProfile(u.uid)
    setProfile(p)
    return p
  }, [])

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u)
      if (u) {
        try {
          const p = await ensureUserProfile(u)
          setProfile(p)
        } catch {
          setProfile(null)
        }
      } else {
        setProfile(null)
      }
      setLoading(false)
    })
    return () => unsub()
  }, [])

  async function loginEmail(email, password) {
    const cred = await signInWithEmailAndPassword(auth, email, password)
    const p = await ensureUserProfile(cred.user)
    setProfile(p)
    return cred.user
  }

  async function registerEmail({ email, password, displayName, phone }) {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    if (displayName) await updateProfile(cred.user, { displayName })
    const p = await ensureUserProfile(cred.user, { displayName, phone })
    setProfile(p)
    return cred.user
  }

  async function loginGoogle() {
    const cred = await signInWithPopup(auth, googleProvider)
    const p = await ensureUserProfile(cred.user)
    setProfile(p)
    return cred.user
  }

  async function logout() {
    await signOut(auth)
    setUser(null)
    setProfile(null)
  }

  return (
    <AuthContext.Provider value={{
      user, profile, loading,
      isAdmin: profile?.role === 'admin',
      loginEmail, registerEmail, loginGoogle, logout, refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
