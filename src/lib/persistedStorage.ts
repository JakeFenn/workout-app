import { Preferences } from '@capacitor/preferences'
import type { StateStorage } from 'zustand/middleware'

const WRITE_DEBOUNCE_MS = 400

// Shared by every persisted store, keyed by storage name, so a write from one
// store queued just before another's debounce timer fires can't clobber it —
// a single unkeyed slot would drop whichever write arrived first.
const pendingWrites = new Map<string, string>()
let writeTimer: number | undefined

const flushWrites = async () => {
  if (writeTimer !== undefined) {
    clearTimeout(writeTimer)
    writeTimer = undefined
  }
  const writes = [...pendingWrites.entries()]
  pendingWrites.clear()
  await Promise.all(writes.map(([key, value]) => Preferences.set({ key, value })))
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flushWrites()
  })
  window.addEventListener('pagehide', () => void flushWrites())
}

// UserDefaults on iOS (backed up, not evicted under pressure, unlike WKWebView
// localStorage); falls back to localStorage on web.
export const capacitorStorage: StateStorage = {
  getItem: async (name) => (await Preferences.get({ key: name })).value,
  setItem: (name, value) => {
    pendingWrites.set(name, value)
    if (writeTimer !== undefined) clearTimeout(writeTimer)
    writeTimer = window.setTimeout(() => void flushWrites(), WRITE_DEBOUNCE_MS)
  },
  removeItem: async (name) => {
    pendingWrites.delete(name)
    await Preferences.remove({ key: name })
  },
}
