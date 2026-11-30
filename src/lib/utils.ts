import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, parseISO, isValid } from 'date-fns'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number, symbol = '$'): string {
  const absVal = Math.abs(amount)
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(absVal)
  return amount < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`
}

export function formatCompactCurrency(amount: number, symbol = '$'): string {
  const abs = Math.abs(amount)
  const sign = amount < 0 ? '-' : ''
  if (abs >= 1_000_000) return `${sign}${symbol}${(abs / 1_000_000).toFixed(2)}M`
  if (abs >= 1_000) return `${sign}${symbol}${(abs / 1_000).toFixed(1)}K`
  return `${sign}${symbol}${abs.toFixed(0)}`
}

export function formatDate(value?: string | null, pattern = 'dd MMM yyyy'): string {
  if (!value) return '—'
  try {
    const parsed = parseISO(value)
    if (isValid(parsed)) return format(parsed, pattern)
    const fallback = new Date(value)
    return isValid(fallback) ? format(fallback, pattern) : value
  } catch {
    return value
  }
}

export function formatDateTime(value?: string | null): string {
  return formatDate(value, 'dd MMM yyyy, HH:mm')
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase()
  const ts = Date.now().toString(36).slice(-4).toUpperCase()
  return `${prefix}-${ts}${rand}`
}

export function exportToCsv(filename: string, rows: Record<string, unknown>[]): void {
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const escapeCell = (val: unknown) => {
    const str = val === null || val === undefined ? '' : String(val)
    const clean = str.replace(/"/g, '""')
    return /[",\n]/.test(clean) ? `"${clean}"` : clean
  }
  const csvContent = [
    headers.join(','),
    ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(',')),
  ].join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}
