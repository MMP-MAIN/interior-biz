import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { doc, setDoc, onSnapshot, collection, getDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from './AuthContext'

const DataContext = createContext(null)

const COLLECTIONS = [
  'clients', 'projects', 'documents', 'schedules', 'finances',
  'vendors', 'materials', 'activities', 'docExpenses', 'docIncomes',
  'consultLogs', 'conceptBoards'
]

export function DataProvider({ children }) {
  const { user } = useAuth()
  const [data, setData] = useState({})
  const [settings, setSettings] = useState({})
  const [modifiedInfo, setModifiedInfo] = useState({})
  const unsubscribesRef = useRef([])

  // Setup realtime listeners when user logs in
  useEffect(() => {
    if (!user) {
      setData({})
      setSettings({})
      return
    }

    const unsubs = []

    // Listen to each collection
    COLLECTIONS.forEach(k => {
      const docRef = doc(db, 'users', user.uid, 'appData', k)
      const unsub = onSnapshot(docRef, (snap) => {
        if (snap.exists()) {
          const d = snap.data()
          setData(prev => ({ ...prev, [k]: d.items || [] }))
          if (d.lastModifiedBy) {
            setModifiedInfo(prev => ({ ...prev, [k]: { by: d.lastModifiedBy, at: d.lastModifiedAt } }))
          }
        } else {
          setData(prev => ({ ...prev, [k]: [] }))
        }
      })
      unsubs.push(unsub)
    })

    // Listen to settings
    const settingsRef = doc(db, 'users', user.uid, 'appData', 'settings')
    const unsub = onSnapshot(settingsRef, (snap) => {
      if (snap.exists()) {
        setSettings(snap.data().value || {})
      }
    })
    unsubs.push(unsub)

    unsubscribesRef.current = unsubs
    return () => unsubs.forEach(u => u())
  }, [user])

  const get = useCallback((k) => {
    return data[k] || []
  }, [data])

  const set = useCallback(async (k, v) => {
    setData(prev => ({ ...prev, [k]: v }))
    if (user) {
      const docRef = doc(db, 'users', user.uid, 'appData', k)
      await setDoc(docRef, {
        items: v,
        lastModifiedBy: user.displayName || user.email || 'unknown',
        lastModifiedAt: new Date().toISOString()
      }).catch(e => console.error('Sync err:', e))
    }
  }, [user])

  const getSettings = useCallback(() => settings, [settings])

  const saveSettings = useCallback(async (s) => {
    setSettings(s)
    if (user) {
      const docRef = doc(db, 'users', user.uid, 'appData', 'settings')
      await setDoc(docRef, { value: s }).catch(e => console.error('Sync err:', e))
    }
  }, [user])

  const uid = () => Date.now().toString(36) + Math.random().toString(36).substr(2, 5)
  const fmt = (n) => Number(n || 0).toLocaleString('ko-KR')
  const today = () => new Date().toISOString().split('T')[0]

  const addActivity = useCallback((text) => {
    const activities = data.activities || []
    const who = user?.displayName || user?.email || ''
    const updated = [{ text: who ? `[${who}] ${text}` : text, date: new Date().toISOString() }, ...activities].slice(0, 50)
    set('activities', updated)
  }, [data.activities, set, user])

  return (
    <DataContext.Provider value={{ data, get, set, uid, fmt, today, getSettings, saveSettings, addActivity, modifiedInfo }}>
      {children}
    </DataContext.Provider>
  )
}

export function useData() {
  return useContext(DataContext)
}
