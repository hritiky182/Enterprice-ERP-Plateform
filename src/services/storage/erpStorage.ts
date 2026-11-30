import type { ErpDatabase } from '@/types/erp'
import { safeJsonParse } from '@/lib/utils'
import { createSeedDatabase } from '@/data/seed/seedData'

export const STORAGE_KEY = 'nexora_erp_db_v1'
export const SESSION_KEY = 'nexora_erp_session_v1'
export const DB_VERSION = 1

export interface DemoSession {
  userId: string
  loginAt: string
}

export function loadDatabase(): ErpDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const seed = createSeedDatabase()
      saveDatabase(seed)
      return seed
    }
    const parsed = safeJsonParse<ErpDatabase | null>(raw, null)
    if (!parsed || parsed.version !== DB_VERSION || !Array.isArray(parsed.employees)) {
      const seed = createSeedDatabase()
      saveDatabase(seed)
      return seed
    }
    return parsed
  } catch {
    const seed = createSeedDatabase()
    return seed
  }
}

export function saveDatabase(db: ErpDatabase): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
    return true
  } catch {
    return false
  }
}

export function resetDatabase(): ErpDatabase {
  const seed = createSeedDatabase()
  saveDatabase(seed)
  return seed
}

export function loadSession(): DemoSession | null {
  try {
    return safeJsonParse<DemoSession | null>(localStorage.getItem(SESSION_KEY), null)
  } catch {
    return null
  }
}

export function saveSession(session: DemoSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(SESSION_KEY)
    } else {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    }
  } catch {
    // Ignore storage quota errors in session persistence
  }
}

export function getStorageStats(): { bytesUsed: number; kbUsed: number } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || ''
    const bytes = new Blob([raw]).size
    return { bytesUsed: bytes, kbUsed: Math.round(bytes / 1024) }
  } catch {
    return { bytesUsed: 0, kbUsed: 0 }
  }
}
