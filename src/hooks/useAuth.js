'use client'
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import {
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signInWithPopup, signOut, updateProfile, sendPasswordResetEmail,
} from 'firebase/auth'
import { auth, googleProvider } from '@/lib/firebase'
import { ensureUserProfile, getUserProfile, updateUserSafe } from '@/lib/db'
import { friendlyAuthError } from '@/lib/constants'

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
    return onAuthStateChanged(auth, async (u) => {
      setUser(u)
      if (u) {
        try { setProfile(await ensureUserProfile(u)) } catch { setProfile(null) }
      } else {
        setProfile(null)
      }
      setLoading(false)
    })
  }, [])

  async function loginEmail(email, password) {
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password)
      setProfile(await ensureUserProfile(cred.user))
      return cred.user
    } catch (e) {
      throw new Error(friendlyAuthError(e))
    }
  }

  async function registerEmail({ email, password, displayName, phone, defaultAddress = '' }) {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password)
      if (displayName) await updateProfile(cred.user, { displayName })
      setProfile(await ensureUserProfile(cred.user, { displayName, phone, defaultAddress }))
      return cred.user
    } catch (e) {
      throw new Error(friendlyAuthError(e))
    }
  }

  async function loginGoogle() {
    try {
      const cred = await signInWithPopup(auth, googleProvider)
      setProfile(await ensureUserProfile(cred.user))
      return cred.user
    } catch (e) {
      throw new Error(friendlyAuthError(e))
    }
  }

  async function resetPassword(email) {
    try {
      await sendPasswordResetEmail(auth, email)
    } catch (e) {
      throw new Error(friendlyAuthError(e))
    }
  }

  async function updateMyProfile(data) {
    if (!auth.currentUser) throw new Error('Chưa đăng nhập')
    if (data.displayName || data.photoURL !== undefined) {
      await updateProfile(auth.currentUser, {
        displayName: data.displayName ?? auth.currentUser.displayName,
        photoURL: data.photoURL ?? auth.currentUser.photoURL,
      }).catch(() => {})
    }
    await updateUserSafe(auth.currentUser.uid, data)
    return refreshProfile(auth.currentUser)
  }

  async function logout() {
    await signOut(auth)
    setUser(null); setProfile(null)
  }

  return (
    <AuthContext.Provider value={{
      user, profile, loading,
      isAdmin: profile?.role === 'admin',
      loginEmail, registerEmail, loginGoogle, resetPassword, updateMyProfile, logout, refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() { return useContext(AuthContext) }
