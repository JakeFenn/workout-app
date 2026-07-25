import { Preferences } from '@capacitor/preferences'
import type { StateStorage } from 'zustand/middleware'

const WRITE_DEBOUNCE_MS = 400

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
