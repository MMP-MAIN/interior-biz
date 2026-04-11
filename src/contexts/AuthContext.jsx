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
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u)
      if (u) {
        await checkUserStatus(u)
      } else {
        setApproved(false)
        setIsAdmin(false)
        setPending(false)
      }
      setLoading(false)
    })
    return unsubscribe
  }, [])

  const checkUserStatus = async (u) => {
    try {
      const userRef = doc(db, 'members', u.uid)
      const snap = await getDoc(userRef)

      if (snap.exists()) {
        const data = snap.data()
        setApproved(data.status === 'approved')
        setIsAdmin(data.role === 'admin')
        setPending(data.status === 'pending')
        // Update last login
        await updateDoc(userRef, { lastLogin: new Date().toISOString(), displayName: u.displayName || '', email: u.email || '', photoURL: u.photoURL || '' })
      } else {
        // First user becomes admin, rest become pending
        const membersSnap = await getDocs(collection(db, 'members'))
        const isFirstUser = membersSnap.empty

        await setDoc(userRef, {
          uid: u.uid,
          email: u.email || '',
          displayName: u.displayName || '',
          photoURL: u.photoURL || '',
          status: isFirstUser ? 'approved' : 'pending',
          role: isFirstUser ? 'admin' : 'member',
          joinedAt: new Date().toISOString(),
          lastLogin: new Date().toISOString()
        })

        if (isFirstUser) {
          setApproved(true)
          setIsAdmin(true)
          setPending(false)
        } else {
          setApproved(false)
          setIsAdmin(false)
          setPending(true)
        }
      }
    } catch (e) {
      console.error('User status check error:', e)
      setApproved(false)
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

  // Admin functions
  const getMembers = async () => {
    const snap = await getDocs(collection(db, 'members'))
    return snap.docs.map(d => ({ id: d.id, ...d.data() }))
  }

  const approveMember = async (uid) => {
    await updateDoc(doc(db, 'members', uid), { status: 'approved' })
  }

  const rejectMember = async (uid) => {
    await deleteDoc(doc(db, 'members', uid))
  }

  const removeMember = async (uid) => {
    await updateDoc(doc(db, 'members', uid), { status: 'blocked' })
  }

  const setMemberRole = async (uid, role) => {
    await updateDoc(doc(db, 'members', uid), { role })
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
