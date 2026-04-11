import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { ref, set as rtdbSet, onValue } from 'firebase/database'
import { rtdb } from '../firebase'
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
    const basePath = `users/${user.uid}`

    // Listen to each collection
    COLLECTIONS.forEach(k => {
      const dbRef = ref(rtdb, `${basePath}/${k}`)
      const unsub = onValue(dbRef, (snapshot) => {
        if (snapshot.exists()) {
          const val = snapshot.val()
          const items = val.items || []
          setData(prev => ({ ...prev, [k]: items }))
          lsSet(k, items)
          if (val.lastModifiedBy) {
            setModifiedInfo(prev => ({ ...prev, [k]: { by: val.lastModifiedBy, at: val.lastModifiedAt } }))
          }
        }
      }, (error) => {
        console.error(`RTDB listener error for ${k}:`, error.message)
      })
      unsubs.push(() => unsub())
    })

    // Listen to settings
    const settingsRef = ref(rtdb, `${basePath}/settings`)
    const unsub = onValue(settingsRef, (snapshot) => {
      if (snapshot.exists()) {
        const s = snapshot.val().value || {}
        setSettings(s)
        lsSet('settings', s)
      }
    }, (error) => {
      console.error('RTDB settings listener error:', error.message)
    })
    unsubs.push(() => unsub())

    unsubscribesRef.current = unsubs
    return () => unsubs.forEach(u => u())
  }, [user])

  const get = useCallback((k) => {
    return data[k] || []
  }, [data])

  const set = useCallback(async (k, v) => {
    setData(prev => ({ ...prev, [k]: v }))
    lsSet(k, v)

    if (user) {
      try {
        const dbRef = ref(rtdb, `users/${user.uid}/${k}`)
        await rtdbSet(dbRef, {
          items: v,
          lastModifiedBy: user.displayName || user.email || 'unknown',
          lastModifiedAt: new Date().toISOString()
        })
      } catch (e) {
        console.error(`RTDB save error for ${k}:`, e.message)
      }
    }
  }, [user])

  const getSettings = useCallback(() => settings, [settings])

  const saveSettings = useCallback(async (s) => {
    setSettings(s)
    lsSet('settings', s)
    if (user) {
      try {
        const dbRef = ref(rtdb, `users/${user.uid}/settings`)
        await rtdbSet(dbRef, { value: s })
      } catch (e) {
        console.error('RTDB settings save error:', e.message)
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
