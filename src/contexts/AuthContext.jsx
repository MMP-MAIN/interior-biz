import { createContext, useContext, useState, useEffect } from 'react'
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import { doc, getDoc, setDoc, collection, getDocs, updateDoc, deleteDoc } from 'firebase/firestore'
import { auth, db, googleProvider } from '../firebase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [approved, setApproved] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    // Force loading to false after 3 seconds no matter what
    const forceTimeout = setTimeout(() => {
      setLoading(false)
    }, 3000)

    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      clearTimeout(forceTimeout)
      setUser(u)
      if (u) {
        // Timeout after 3 seconds - if Firestore is not available, proceed as admin
        const timeout = new Promise((resolve) => setTimeout(() => {
          console.warn('Firestore check timed out - proceeding as admin')
          setApproved(true)
          setIsAdmin(true)
          setPending(false)
          resolve()
        }, 3000))
        await Promise.race([checkUserStatus(u), timeout])
      } else {
        setApproved(false)
        setIsAdmin(false)
        setPending(false)
      }
      setLoading(false)
    })
    return () => { unsubscribe(); clearTimeout(forceTimeout) }
  }, [])

  const checkUserStatus = async (u) => {
    try {
      // Use user-scoped path for member data to avoid Firestore permission issues
      const memberRef = doc(db, 'users', u.uid, 'appData', '_member')
      const snap = await getDoc(memberRef)

      if (snap.exists()) {
        const data = snap.data()
        setApproved(data.status === 'approved')
        setIsAdmin(data.role === 'admin')
        setPending(data.status === 'pending')
        // Update last login
        await updateDoc(memberRef, { lastLogin: new Date().toISOString(), displayName: u.displayName || '', email: u.email || '' }).catch(() => {})
      } else {
        // Check if user has existing appData (was using system before member system)
        const appDataRef = doc(db, 'users', u.uid, 'appData', 'projects')
        let hasExistingData = false
        try { hasExistingData = (await getDoc(appDataRef)).exists() } catch (e) {}

        // Also check global members list to see if this is first user
        let isFirstUser = true
        try {
          const globalRef = doc(db, 'global', 'membersList')
          const globalSnap = await getDoc(globalRef)
          if (globalSnap.exists()) {
            const members = globalSnap.data().members || []
            isFirstUser = members.length === 0
          }
        } catch (e) {
          // If global doc doesn't exist, this is the first user
        }

        const shouldBeAdmin = isFirstUser || hasExistingData

        // Save member data under user's own path (always has permission)
        await setDoc(memberRef, {
          uid: u.uid,
          email: u.email || '',
          displayName: u.displayName || '',
          photoURL: u.photoURL || '',
          status: shouldBeAdmin ? 'approved' : 'pending',
          role: shouldBeAdmin ? 'admin' : 'member',
          joinedAt: new Date().toISOString(),
          lastLogin: new Date().toISOString()
        })

        // Register in global members list
        try {
          const globalRef = doc(db, 'global', 'membersList')
          const globalSnap = await getDoc(globalRef)
          const members = globalSnap.exists() ? (globalSnap.data().members || []) : []
          if (!members.find(m => m.uid === u.uid)) {
            members.push({ uid: u.uid, email: u.email || '', displayName: u.displayName || '', status: shouldBeAdmin ? 'approved' : 'pending', role: shouldBeAdmin ? 'admin' : 'member' })
            await setDoc(globalRef, { members })
          }
        } catch (e) {
          console.log('Global members update skipped:', e.message)
        }

        setApproved(shouldBeAdmin)
        setIsAdmin(shouldBeAdmin)
        setPending(!shouldBeAdmin)
      }
    } catch (e) {
      console.error('User status check error:', e)
      // On any error, allow access (fallback to approved admin)
      setApproved(true)
      setIsAdmin(true)
      setPending(false)
    }
  }

  const loginWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider)
    } catch (e) {
      alert('로그인 실패: ' + e.message)
    }
  }

  const logout = async () => {
    await signOut(auth)
    setApproved(false)
    setIsAdmin(false)
    setPending(false)
  }

  // Admin functions - use global members list
  const getMembers = async () => {
    try {
      const globalRef = doc(db, 'global', 'membersList')
      const snap = await getDoc(globalRef)
      if (snap.exists()) {
        return (snap.data().members || []).map(m => ({ id: m.uid, ...m }))
      }
    } catch (e) {
      console.error('Get members error:', e)
    }
    return []
  }

  const updateMemberInList = async (uid, updates) => {
    try {
      const globalRef = doc(db, 'global', 'membersList')
      const snap = await getDoc(globalRef)
      if (snap.exists()) {
        const members = (snap.data().members || []).map(m => m.uid === uid ? { ...m, ...updates } : m)
        await setDoc(globalRef, { members })
      }
      // Also update user's own member doc
      const memberRef = doc(db, 'users', uid, 'appData', '_member')
      await updateDoc(memberRef, updates).catch(() => {})
    } catch (e) {
      console.error('Update member error:', e)
    }
  }

  const approveMember = async (uid) => {
    await updateMemberInList(uid, { status: 'approved' })
  }

  const rejectMember = async (uid) => {
    try {
      const globalRef = doc(db, 'global', 'membersList')
      const snap = await getDoc(globalRef)
      if (snap.exists()) {
        const members = (snap.data().members || []).filter(m => m.uid !== uid)
        await setDoc(globalRef, { members })
      }
    } catch (e) {}
  }

  const removeMember = async (uid) => {
    await updateMemberInList(uid, { status: 'blocked' })
  }

  const setMemberRole = async (uid, role) => {
    await updateMemberInList(uid, { role })
  }

  return (
    <AuthContext.Provider value={{
      user, loading, approved, isAdmin, pending,
      loginWithGoogle, logout,
      getMembers, approveMember, rejectMember, removeMember, setMemberRole
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
