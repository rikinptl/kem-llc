import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithRedirect,
  signOut as firebaseSignOut,
} from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import {
  auth,
  db,
  googleProvider,
  isFirebaseConfigured,
} from '../lib/firebase'
import { friendlyAuthError, shouldHandleRedirectResult } from '../lib/authSignIn'
import { signInWithGoogleCredential } from '../lib/googleSignIn'
import { fetchPortalSession } from '../lib/portalSession'

const AuthContext = createContext(null)

async function persistUserProfile(firebaseUser) {
  if (!firebaseUser || !db) return

  try {
    await setDoc(
      doc(db, 'users', firebaseUser.uid),
      {
        email: firebaseUser.email,
        name: firebaseUser.displayName || '',
        photoURL: firebaseUser.photoURL || '',
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      },
      { merge: true }
    )
  } catch {
    // Non-blocking
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [access, setAccess] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false)
      return undefined
    }

    let active = true
    let redirectHandled = false

    const redirectResultPromise = shouldHandleRedirectResult()
      ? getRedirectResult(auth)
          .then((result) => {
            redirectHandled = true
            return result
          })
          .catch((err) => {
            redirectHandled = true
            if (err?.code === 'auth/no-auth-event') return null
            console.error('Redirect sign-in failed:', err)
            if (active) setError(friendlyAuthError(err))
            return null
          })
      : Promise.resolve(null).finally(() => {
          redirectHandled = true
        })

    const timeout = window.setTimeout(() => {
      if (active) setLoading(false)
    }, 8000)

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      await redirectResultPromise

      if (!active) return

      window.clearTimeout(timeout)
      setError(null)

      if (!firebaseUser) {
        setUser(null)
        setAccess(null)
        setLoading(false)
        return
      }

      if (!firebaseUser.email) {
        await firebaseSignOut(auth)
        setUser(null)
        setAccess(null)
        setError('This Google account does not include an email address.')
        setLoading(false)
        return
      }

      try {
        const session = await fetchPortalSession(firebaseUser)
        if (!active) return
        setUser(firebaseUser)
        setAccess(session)
        persistUserProfile(firebaseUser)
      } catch (err) {
        if (!active) return
        if (err?.status === 403 && err.message === 'Email verification required') {
          await firebaseSignOut(auth)
          setUser(null)
          setAccess(null)
          setError('Verify this account email before signing in.')
        } else {
          // Keep the signed-in client session, but fail closed on admin.
          setUser(firebaseUser)
          setAccess({
            email: firebaseUser.email,
            roles: [],
            isOwner: false,
            isSales: false,
            isAllowed: true,
            destination: '/portal',
          })
          persistUserProfile(firebaseUser)
        }
      } finally {
        if (active) setLoading(false)
      }
    })

    redirectResultPromise.finally(() => {
      if (!redirectHandled || !active) return
    })

    return () => {
      active = false
      window.clearTimeout(timeout)
      unsubscribe()
    }
  }, [])

  const signInWithGoogle = async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setError('Sign-in is not configured yet.')
      return
    }

    setError(null)

    try {
      await signInWithGoogleCredential(auth)
      return
    } catch (err) {
      if (err?.code === 'popup_closed_by_user') return
      console.warn('GIS sign-in failed, trying redirect:', err)
    }

    try {
      await signInWithRedirect(auth, googleProvider)
    } catch (redirectErr) {
      console.error('Redirect sign-in error:', redirectErr)
      setError(friendlyAuthError(redirectErr))
    }
  }

  const signInWithEmail = async (email, password) => {
    if (!isFirebaseConfigured || !auth) {
      setError('Sign-in is not configured yet.')
      return
    }
    setError(null)
    try {
      await signInWithEmailAndPassword(auth, email, password)
    } catch (err) {
      setError(friendlyAuthError(err))
    }
  }

  const signUpWithEmail = async (email, password) => {
    if (!isFirebaseConfigured || !auth) {
      setError('Sign-in is not configured yet.')
      return
    }
    setError(null)
    try {
      const credential = await createUserWithEmailAndPassword(auth, email, password)
      if (credential.user && !credential.user.emailVerified) {
        await sendEmailVerification(credential.user)
        await firebaseSignOut(auth)
        setError('Check your email to verify this account, then sign in.')
      }
    } catch (err) {
      setError(friendlyAuthError(err))
    }
  }

  const signOut = async () => {
    if (!auth) return
    await firebaseSignOut(auth)
    setUser(null)
    setAccess(null)
  }

  const value = useMemo(
    () => ({
      user,
      access,
      loading,
      error,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      signOut,
      isConfigured: isFirebaseConfigured,
    }),
    [user, access, loading, error]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
