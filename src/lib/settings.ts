import { useSyncExternalStore } from 'react'

export type Provider = 'anthropic' | 'openai'

export type Settings = {
  provider: Provider
  keys: Record<Provider, string>
  models: Record<Provider, string>
}

export const DEFAULT_MODELS: Record<Provider, string> = {
  anthropic: 'claude-haiku-5-5',
  openai: 'gpt-5.4-mini',
}

const STORAGE_KEY = 'promptcode.settings'

const defaults: Settings = {
  provider: 'anthropic',
  keys: { anthropic: '', openai: '' },
  models: { ...DEFAULT_MODELS },
}

// Keys live only in this browser. Storage can be unavailable (private mode), so failures fall back to defaults.
function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaults
    const saved = JSON.parse(raw) as Partial<Settings>
    return {
      provider: saved.provider ?? defaults.provider,
      keys: { ...defaults.keys, ...saved.keys },
      models: { ...defaults.models, ...saved.models },
    }
  } catch {
    return defaults
  }
}

let current = loadSettings()
const listeners = new Set<() => void>()

export function useSettings(): Settings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
}

export function saveSettings(settings: Settings) {
  current = settings
  listeners.forEach((l) => l())
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Settings still apply for this session.
  }
}
