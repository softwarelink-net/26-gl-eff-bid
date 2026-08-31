import type { AuthUser } from '@/types'
import { FALLBACK_STATIONS } from './constants'

export function maskIdCard(value: string, enabled = true) {
  if (!enabled || !value) return value
  if (value.length < 8) return '****'
  return `${value.slice(0, 4)}**********${value.slice(-4)}`
}

export function maskPhone(value: string, enabled = true) {
  if (!enabled || !value) return value
  if (value.length < 7) return '****'
  return `${value.slice(0, 3)}****${value.slice(-4)}`
}

export function computeSlaStatus(used: number, standard: number, yellowPct = 80): 'GREEN' | 'YELLOW' | 'RED' {
  if (!standard) return 'GREEN'
  const ratio = (used / standard) * 100
  if (ratio >= 100) return 'RED'
  if (ratio >= yellowPct) return 'YELLOW'
  return 'GREEN'
}

export function filterByStationRole<T>(
  rows: T[],
  user: AuthUser | null,
  stations: Array<{ id: string; station_code: string; station_name: string }> = FALLBACK_STATIONS,
): T[] {
  if (!user || user.role !== 'ROLE_STATION_DIRECTOR') return rows
  const code = user.township_code || ''
  const mine = stations.find((s) => s.station_code === code)
  return rows.filter((row) => {
    const r = row as Record<string, unknown>
    if (mine && (String(r.station_id || '') === mine.id || String(r.station_name || '') === mine.station_name)) return true
    if (mine && String(r.id || '') === mine.id) return true
    return String(r.station_name || r.station_code || '').includes('彰德')
  })
}

export function newId(prefix: string) {
  return `${prefix}-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`
}

export function nowSql() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ')
}

export function round1(n: number) {
  return Math.round(n * 10) / 10
}
