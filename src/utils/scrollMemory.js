const positions = new Map()
let pendingReturn = ''

/** 记住列表页当前的滚动位置 */
export function saveScrollPosition(path) {
  if (!path || typeof window === 'undefined') return
  positions.set(path, window.scrollY || 0)
}

/** 标记“从详情页返回某个列表页”，让路由恢复该列表页的滚动位置 */
export function markScrollReturn(path) {
  pendingReturn = path || ''
}

/** 路由切换时取出需要恢复的位置（只生效一次） */
export function takeScrollReturn(path) {
  if (!pendingReturn || pendingReturn !== path) return null
  pendingReturn = ''
  return positions.get(path) ?? 0
}
