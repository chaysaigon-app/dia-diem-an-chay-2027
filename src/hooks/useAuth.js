'use client'
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
} from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { ensureUserProfile, getUserProfile, updateUserSafe } from '@/lib/db'
import { isAdminAccount } from '@/lib/constants'

const AuthContext = createContext({
  user: null,
  profile: null,
  loading: true,
  isAdmin: false,
})

function friendlyAuthError(err) {
  const code = err?.code || ''
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return new Error('Email hoặc mật khẩu chưa đúng. Vui lòng kiểm tra lại.')
  }
  if (code === 'auth/email-already-in-use') return new Error('Email này đã được đăng ký. Hãy chuyển sang Đăng nhập.')
  if (code === 'auth/weak-password') return new Error('Mật khẩu quá yếu (cần tối thiểu 6 ký tự).')
  if (code === 'auth/invalid-email') return new Error('Địa chỉ Email không hợp lệ.')
  if (code === 'auth/popup-closed-by-user') return new Error('Bạn đã đóng cửa sổ đăng nhập Google.')
  if (code === 'auth/too-many-requests') return new Error('Thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.')
  return err instanceof Error ? err : new Error(String(err || 'Lỗi xác thực'))
}

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const refreshProfile = useCallback(async (u = auth.currentUser) => {
    if (!u) { setProfile(null); return null }
    try {
      const p = await ensureUserProfile(u)
      setProfile(p)
      return p
    } catch {
      const fallback = await getUserProfile(u.uid).catch(() => null)
      setProfile(fallback)
      return fallback
    }
  }, [])

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u)
      if (u) {
        await refreshProfile(u)
      } else {
        setProfile(null)
      }
      setLoading(false)
    })
    return () => unsub()
  }, [refreshProfile])

  async function loginEmail(email, password) {
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password)
      await refreshProfile(cred.user)
      return cred.user
    } catch (e) { throw friendlyAuthError(e) }
  }

  async function registerEmail({ displayName, phone = '', email, password }) {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password)
      if (displayName) await updateProfile(cred.user, { displayName }).catch(() => {})
      const p = await ensureUserProfile(cred.user, { displayName, phone })
      setProfile(p)
      return cred.user
    } catch (e) { throw friendlyAuthError(e) }
  }

  async function loginGoogle() {
    try {
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      const cred = await signInWithPopup(auth, provider)
      await refreshProfile(cred.user)
      return cred.user
    } catch (e) { throw friendlyAuthError(e) }
  }

  async function resetPassword(email) {
    try {
      await sendPasswordResetEmail(auth, email)
    } catch (e) { throw friendlyAuthError(e) }
  }

  async function updateMyProfile(data) {
    if (!auth.currentUser) return
    await updateUserSafe(auth.currentUser.uid, data)
    if (data.displayName) {
      await updateProfile(auth.currentUser, { displayName: data.displayName }).catch(() => {})
    }
    await refreshProfile(auth.currentUser)
  }

  async function logout() {
    await signOut(auth)
    setUser(null)
    setProfile(null)
  }

  const isAdmin = isAdminAccount(user, profile)

  return (
    <AuthContext.Provider value={{
      user, profile, loading, isAdmin,
      loginEmail, registerEmail, loginGoogle, resetPassword,
      updateMyProfile, refreshProfile, logout,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
