import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { doc, setDoc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from './AuthContext'

const DataContext = createContext(null)

const COLLECTIONS = [
  'clients', 'projects', 'documents', 'schedules', 'finances',
  'vendors', 'materials', 'activities', 'docExpenses', 'docIncomes',
  'consultLogs', 'conceptBoards'
]

// localStorage helpers for backup
const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k)) || [] } catch { return [] } }
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }

export function DataProvider({ children }) {
  const { user } = useAuth()
  const [data, setData] = useState(() => {
    // Initialize from localStorage on first load
    const initial = {}
    COLLECTIONS.forEach(k => { initial[k] = lsGet(k) })
    return initial
  })
  const [settings, setSettings] = useState(() => {
    try { return JSON.parse(localStorage.getItem('settings')) || {} } catch { return {} }
  })
  const [modifiedInfo, setModifiedInfo] = useState({})
  const unsubscribesRef = useRef([])

  // Setup realtime listeners when user logs in
  useEffect(() => {
    if (!user) return

    const unsubs = []

    // Listen to each collection
    COLLECTIONS.forEach(k => {
      const docRef = doc(db, 'users', user.uid, 'appData', k)
      const unsub = onSnapshot(docRef, (snap) => {
        if (snap.exists()) {
          const d = snap.data()
          const items = d.items || []
          setData(prev => ({ ...prev, [k]: items }))
          lsSet(k, items) // Backup to localStorage
          if (d.lastModifiedBy) {
            setModifiedInfo(prev => ({ ...prev, [k]: { by: d.lastModifiedBy, at: d.lastModifiedAt } }))
          }
        }
        // Don't reset to empty if doc doesn't exist - keep localStorage data
      }, (error) => {
        console.error(`Firestore listener error for ${k}:`, error.message)
      })
      unsubs.push(unsub)
    })

    // Listen to settings
    const settingsRef = doc(db, 'users', user.uid, 'appData', 'settings')
    const unsub = onSnapshot(settingsRef, (snap) => {
      if (snap.exists()) {
        const s = snap.data().value || {}
        setSettings(s)
        lsSet('settings', s)
      }
    }, (error) => {
      console.error('Firestore settings listener error:', error.message)
    })
    unsubs.push(unsub)

    unsubscribesRef.current = unsubs
    return () => unsubs.forEach(u => u())
  }, [user])

  const get = useCallback((k) => {
    return data[k] || []
  }, [data])

  const set = useCallback(async (k, v) => {
    // Always update state and localStorage immediately
    setData(prev => ({ ...prev, [k]: v }))
    lsSet(k, v)

    // Then sync to Firestore
    if (user) {
      try {
        const docRef = doc(db, 'users', user.uid, 'appData', k)
        await setDoc(docRef, {
          items: v,
          lastModifiedBy: user.displayName || user.email || 'unknown',
          lastModifiedAt: new Date().toISOString()
        })
      } catch (e) {
        console.error(`Firestore save error for ${k}:`, e.message)
        // Data is still safe in localStorage
      }
    }
  }, [user])

  const getSettings = useCallback(() => settings, [settings])

  const saveSettings = useCallback(async (s) => {
    setSettings(s)
    lsSet('settings', s)
    if (user) {
      try {
        const docRef = doc(db, 'users', user.uid, 'appData', 'settings')
        await setDoc(docRef, { value: s })
      } catch (e) {
        console.error('Firestore settings save error:', e.message)
      }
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
