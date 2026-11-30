/**
 * 通用工具函数
 */

/** 价格格式化：1299 -> ¥1,299 */
export function formatPrice(value) {
  const num = Number(value) || 0
  return `¥${num.toLocaleString('zh-CN')}`
}

/** 日期格式化：2026-02-18 -> 2026.02.18 */
export function formatDate(value, separator = '.') {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return [y, m, d].join(separator)
}

/** 日期时间格式化：2026-02-18 09:05 -> 2026.02.18 09:05 */
export function formatDateTime(value, separator = '.') {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)

  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `${formatDate(date, separator)} ${hh}:${mm}`
}

/** 手机号脱敏：13812345678 -> 138****5678 */
export function maskPhone(phone = '') {
  return phone.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2')
}

/** 本地存储读取（带容错） */
export function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

/** 本地存储写入（带容错） */
export function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* 忽略隐私模式等写入失败场景 */
  }
}

/** 生成简单唯一 id */
export function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}
