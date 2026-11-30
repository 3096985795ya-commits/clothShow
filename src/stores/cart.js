import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'

import { readStorage, writeStorage } from '@/utils'

const STORAGE_KEY = 'nanzhi_cart'

/** 购物车：按「商品 + 颜色 + 尺码」区分条目，持久化到 localStorage */
export const useCartStore = defineStore('cart', () => {
  const items = ref(readStorage(STORAGE_KEY, []))
  const drawerOpen = ref(false)

  watch(
    items,
    (value) => writeStorage(STORAGE_KEY, value),
    { deep: true },
  )

  const count = computed(() => items.value.reduce((sum, item) => sum + item.qty, 0))
  const total = computed(() =>
    items.value.reduce((sum, item) => sum + item.price * item.qty, 0),
  )
  const isEmpty = computed(() => items.value.length === 0)

  function entryKey(id, color, size) {
    return `${id}__${color}__${size}`
  }

  function add(product, { color, size, qty = 1 } = {}) {
    const finalColor = color || product.colors?.[0] || '默认'
    const finalSize = size || product.sizes?.[1] || product.sizes?.[0] || '均码'
    const key = entryKey(product.id, finalColor, finalSize)
    const existing = items.value.find((item) => item.key === key)

    if (existing) {
      existing.qty = Math.min(existing.qty + qty, 99)
    } else {
      items.value.unshift({
        key,
        id: product.id,
        name: product.name,
        en: product.en,
        series: product.series,
        price: product.price,
        tone: product.tone,
        visual: product.visual,
        color: finalColor,
        size: finalSize,
        qty,
      })
    }
    return key
  }

  function updateQty(key, qty) {
    const target = items.value.find((item) => item.key === key)
    if (!target) return
    target.qty = Math.min(Math.max(Number(qty) || 1, 1), 99)
  }

  function remove(key) {
    items.value = items.value.filter((item) => item.key !== key)
  }

  function clear() {
    items.value = []
  }

  return { items, drawerOpen, count, total, isEmpty, add, updateQty, remove, clear }
})
