import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { ref, set as rtdbSet, get as rtdbGet, onValue } from 'firebase/database'
import { rtdb } from '../firebase'
import { useAuth } from './AuthContext'

const DataContext = createContext(null)

const COLLECTIONS = [
  'clients', 'projects', 'documents', 'schedules', 'finances',
  'vendors', 'materials', 'activities', 'docExpenses', 'docIncomes',
  'consultLogs', 'conceptBoards', 'constructionSchedules', 'cmContracts'
]

const SHARED_PATH = 'shared'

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
  const migrated = useRef(false)

  // Auto-migrate: if shared/ is empty but localStorage has data, upload it
  const autoMigrate = useCallback(async () => {
    if (migrated.current || !user) return
    migrated.current = true

    try {
      // Check if shared path has any data
      const snap = await rtdbGet(ref(rtdb, `${SHARED_PATH}/projects`))
      if (snap.exists()) return // Already has data, no migration needed

      // Check localStorage for data
      const localProjects = lsGet('projects')
      if (localProjects.length === 0) {
        // Also check old user-specific path
        const oldSnap = await rtdbGet(ref(rtdb, `users/${user.uid}/projects`))
        if (!oldSnap.exists()) return // No data anywhere

        // Migrate from old user path
        for (const k of COLLECTIONS) {
          const oldRef = await rtdbGet(ref(rtdb, `users/${user.uid}/${k}`))
          if (oldRef.exists()) {
            const val = oldRef.val()
            await rtdbSet(ref(rtdb, `${SHARED_PATH}/${k}`), val)
            const items = val.items || []
            lsSet(k, items)
            setData(prev => ({ ...prev, [k]: items }))
          }
        }
        // Migrate settings
        const oldSettings = await rtdbGet(ref(rtdb, `users/${user.uid}/settings`))
        if (oldSettings.exists()) {
          await rtdbSet(ref(rtdb, `${SHARED_PATH}/settings`), oldSettings.val())
        }
        console.log('Auto-migrated data from user path to shared path')
        return
      }

      // Upload localStorage data to shared path
      for (const k of COLLECTIONS) {
        const localData = lsGet(k)
        if (localData.length > 0) {
          await rtdbSet(ref(rtdb, `${SHARED_PATH}/${k}`), {
            items: localData,
            lastModifiedBy: user.displayName || user.email || 'auto-migrate',
            lastModifiedAt: new Date().toISOString()
          })
        }
      }
      // Upload settings
      const localSettings = lsGet('settings')
      if (localSettings && Object.keys(localSettings).length > 0) {
        await rtdbSet(ref(rtdb, `${SHARED_PATH}/settings`), { value: localSettings })
      }
      console.log('Auto-migrated localStorage data to shared path')
    } catch (e) {
      console.error('Auto-migrate error:', e.message)
    }
  }, [user])

  // Setup realtime listeners
  useEffect(() => {
    if (!user) return

    // Auto-migrate on first login
    autoMigrate()

    const unsubs = []

    COLLECTIONS.forEach(k => {
      const dbRef = ref(rtdb, `${SHARED_PATH}/${k}`)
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

    const settingsDbRef = ref(rtdb, `${SHARED_PATH}/settings`)
    const unsub = onValue(settingsDbRef, (snapshot) => {
      if (snapshot.exists()) {
        const s = snapshot.val().value || {}
        setSettings(s)
        lsSet('settings', s)
      }
    }, (error) => {
      console.error('RTDB settings listener error:', error.message)
    })
    unsubs.push(() => unsub())

    return () => unsubs.forEach(u => u())
  }, [user, autoMigrate])

  const get = useCallback((k) => {
    return data[k] || []
  }, [data])

  const set = useCallback(async (k, v) => {
    setData(prev => ({ ...prev, [k]: v }))
    lsSet(k, v)

    if (user) {
      try {
        const dbRef = ref(rtdb, `${SHARED_PATH}/${k}`)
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
        await rtdbSet(ref(rtdb, `${SHARED_PATH}/settings`), { value: s })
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
