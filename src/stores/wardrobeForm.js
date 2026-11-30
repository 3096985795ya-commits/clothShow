import { reactive, ref, watch } from 'vue'
import { defineStore } from 'pinia'

import { readStorage, writeStorage } from '@/utils'

const STORAGE_KEY = 'nanzhi_wardrobe_form'

/**
 * 南枝衣橱投稿表单草稿
 * 放在 Pinia 中，切换页面（例如未登录跳转登录页）后回来仍保留填写内容。
 */
export const useWardrobeFormStore = defineStore('wardrobeForm', () => {
  const cached = readStorage(STORAGE_KEY, {})

  // blob: 预览地址只在当前页面会话内有效，刷新后不再可用
  const cachedPhotos = (Array.isArray(cached.photos) ? cached.photos : []).filter(
    (photo) => photo?.url && !String(photo.url).startsWith('blob:'),
  )

  const form = reactive({
    photos: cachedPhotos,
    story: typeof cached.story === 'string' ? cached.story : '',
    items: Array.isArray(cached.items) ? cached.items : [],
    allowPublic: !!cached.allowPublic,
  })

  const editingId = ref(cached.editingId || '')

  function persist() {
    writeStorage(STORAGE_KEY, {
      photos: form.photos,
      story: form.story,
      items: form.items,
      allowPublic: form.allowPublic,
      editingId: editingId.value,
    })
  }

  watch([form, editingId], persist, { deep: true })

  function resetForm() {
    form.photos = []
    form.story = ''
    form.items = []
    form.allowPublic = false
    editingId.value = ''
  }

  return {
    form,
    editingId,
    resetForm,
  }
})
