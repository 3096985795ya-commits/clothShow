import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'

import { products } from '@/data/products'
import { readStorage, writeStorage } from '@/utils'

const STORAGE_KEY = 'nanzhi_history'
const DAYS_KEY = 'nanzhi_history_days'
const MAX_ITEMS = 24

const DEFAULT_RETENTION_DAYS = 30

/** 用户可选保留天数（0 = 永久） */
export const HISTORY_RETENTION_OPTIONS = [
  { label: '7 天', value: 7 },
  { label: '15 天', value: 15 },
  { label: '30 天', value: 30 },
  { label: '90 天', value: 90 },
  { label: '永久', value: 0 },
]

const productMap = new Map(products.map((item) => [item.id, item]))

/** 商品真实图片 */
function imageOf(id) {
  const product = productMap.get(id)
  return product?.images?.[0] || product?.image || ''
}

/** 浏览记录：进入商品详情页时记录，最多保留 24 条，保留天数由用户选择 */
export const useHistoryStore = defineStore('history', () => {
  const cachedDays = Number(readStorage(DAYS_KEY, DEFAULT_RETENTION_DAYS))
  const retentionDays = ref(
    HISTORY_RETENTION_OPTIONS.some((option) => option.value === cachedDays)
      ? cachedDays
      : DEFAULT_RETENTION_DAYS,
  )

  /**
   * 过滤浏览记录：
   * - 只保留有真实图片的商品
   * - 只保留保留天数内的记录（0 = 永久）
   * - 最多保留 MAX_ITEMS 条
   */
  function prune(list) {
    const days = retentionDays.value
    const minTime = days > 0 ? Date.now() - days * 24 * 60 * 60 * 1000 : 0

    return (Array.isArray(list) ? list : [])
      .filter((item) => item && item.id)
      .map((item) => ({ ...item, image: item.image || imageOf(item.id) }))
      .filter((item) => item.image && (item.viewedAt ?? 0) >= minTime)
      .slice(0, MAX_ITEMS)
  }

  const raw = readStorage(STORAGE_KEY, [])
  const items = ref(prune(raw))

  // 首次读取时就把过期 / 无图记录从本地清掉
  if (Array.isArray(raw) && items.value.length !== raw.length) {
    writeStorage(STORAGE_KEY, items.value)
  }

  watch(
    items,
    (value) => writeStorage(STORAGE_KEY, value),
    { deep: true },
  )

  // 用户切换保留天数：记住选择并立即清理
  watch(retentionDays, (value) => {
    writeStorage(DAYS_KEY, value)
    const next = prune(items.value)
    if (next.length !== items.value.length) items.value = next
  })

  const count = computed(() => items.value.length)

  function add(product) {
    if (!product) return

    const image = product.images?.[0] || product.image || ''
    // 只记录有真实图片的商品
    if (!image) return

    items.value = items.value.filter((item) => item.id !== product.id)
    items.value.unshift({
      id: product.id,
      name: product.name,
      en: product.en,
      series: product.series,
      category: product.category,
      price: product.price,
      tone: product.tone,
      visual: product.visual,
      image,
      viewedAt: Date.now(),
    })
    items.value = prune(items.value)
  }

  function setRetentionDays(days) {
    retentionDays.value = Number(days)
  }

  function remove(id) {
    items.value = items.value.filter((item) => item.id !== id)
  }

  function clear() {
    items.value = []
  }

  return {
    items,
    count,
    retentionDays,
    setRetentionDays,
    add,
    remove,
    clear,
  }
})
