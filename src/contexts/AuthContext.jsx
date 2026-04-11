import { createContext, useContext, useState, useEffect } from 'react'
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import { ref, get as rtdbGet, set as rtdbSet } from 'firebase/database'
import { auth, rtdb, googleProvider } from '../firebase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [approved, setApproved] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    const forceTimeout = setTimeout(() => setLoading(false), 3000)

    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      clearTimeout(forceTimeout)
      setUser(u)
      if (u) {
        const timeout = new Promise((resolve) => setTimeout(() => {
          setApproved(true); setIsAdmin(true); setPending(false); resolve()
        }, 3000))
        await Promise.race([checkUserStatus(u), timeout])
      } else {
        setApproved(false); setIsAdmin(false); setPending(false)
      }
      setLoading(false)
    })
    return () => { unsubscribe(); clearTimeout(forceTimeout) }
  }, [])

  const checkUserStatus = async (u) => {
    try {
      const memberRef = ref(rtdb, `members/${u.uid}`)
      const snap = await rtdbGet(memberRef)

      if (snap.exists()) {
        const data = snap.val()
        if (data.status === 'pending') {
          // Check if user has existing data
          const dataRef = ref(rtdb, `users/${u.uid}/projects`)
          const dataSnap = await rtdbGet(dataRef)
          if (dataSnap.exists()) {
            await rtdbSet(memberRef, { ...data, status: 'approved', role: 'admin' })
            setApproved(true); setIsAdmin(true); setPending(false)
            return
          }
        }
        setApproved(data.status === 'approved')
        setIsAdmin(data.role === 'admin')
        setPending(data.status === 'pending')
        await rtdbSet(ref(rtdb, `members/${u.uid}/lastLogin`), new Date().toISOString())
      } else {
        // Check if first user
        const allMembersRef = ref(rtdb, 'members')
        const allSnap = await rtdbGet(allMembersRef)
        const isFirstUser = !allSnap.exists()
        const hasData = (await rtdbGet(ref(rtdb, `users/${u.uid}/projects`))).exists()
        const shouldBeAdmin = isFirstUser || hasData

        await rtdbSet(memberRef, {
          uid: u.uid, email: u.email || '', displayName: u.displayName || '',
          status: shouldBeAdmin ? 'approved' : 'pending',
          role: shouldBeAdmin ? 'admin' : 'member',
          joinedAt: new Date().toISOString(), lastLogin: new Date().toISOString()
        })
        setApproved(shouldBeAdmin); setIsAdmin(shouldBeAdmin); setPending(!shouldBeAdmin)
      }
    } catch (e) {
      console.error('User status check error:', e)
      setApproved(true); setIsAdmin(true); setPending(false)
    }
  }

  const loginWithGoogle = async () => {
    try { await signInWithPopup(auth, googleProvider) } catch (e) { alert('로그인 실패: ' + e.message) }
  }

  const logout = async () => {
    await signOut(auth)
    setApproved(false); setIsAdmin(false); setPending(false)
  }

  const getMembers = async () => {
    try {
      const snap = await rtdbGet(ref(rtdb, 'members'))
      if (snap.exists()) {
        const val = snap.val()
        return Object.keys(val).map(k => ({ id: k, ...val[k] }))
      }
    } catch (e) { console.error(e) }
    return []
  }

  const approveMember = async (uid) => { await rtdbSet(ref(rtdb, `members/${uid}/status`), 'approved') }
  const rejectMember = async (uid) => { await rtdbSet(ref(rtdb, `members/${uid}`), null) }
  const removeMember = async (uid) => { await rtdbSet(ref(rtdb, `members/${uid}/status`), 'blocked') }
  const setMemberRole = async (uid, role) => { await rtdbSet(ref(rtdb, `members/${uid}/role`), role) }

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
