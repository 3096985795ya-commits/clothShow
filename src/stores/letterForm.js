import { reactive, ref, watch } from 'vue'
import { defineStore } from 'pinia'

import { readStorage, writeStorage } from '@/utils'

const STORAGE_KEY = 'nanzhi_letter_form'

const LETTER_TYPES = ['穿衣困扰', '服装建议', '合作咨询', '其他想说的']

/**
 * 南枝来信 / 服装反馈表单草稿
 * 放在 Pinia 中，未登录跳转登录后回来仍保留填写内容。
 */
export const useLetterFormStore = defineStore('letterForm', () => {
  const cached = readStorage(STORAGE_KEY, {})

  // blob: 预览地址只在当前页面会话内有效，刷新后不再可用
  const cachedPhotos = (Array.isArray(cached.photos) ? cached.photos : []).filter(
    (photo) => photo?.url && !String(photo.url).startsWith('blob:'),
  )

  const form = reactive({
    type: LETTER_TYPES.includes(cached.type) ? cached.type : '',
    productId: typeof cached.productId === 'string' ? cached.productId : '',
    content: typeof cached.content === 'string' ? cached.content : '',
    photos: cachedPhotos,
    allowPublic: !!cached.allowPublic,
  })

  const editingId = ref(cached.editingId || '')

  function persist() {
    writeStorage(STORAGE_KEY, {
      type: form.type,
      productId: form.productId,
      content: form.content,
      photos: form.photos,
      allowPublic: form.allowPublic,
      editingId: editingId.value,
    })
  }

  watch([form, editingId], persist, { deep: true })

  function resetForm() {
    form.type = LETTER_TYPES[0]
    form.productId = ''
    form.content = ''
    form.photos = []
    form.allowPublic = false
    editingId.value = ''
  }

  return {
    form,
    editingId,
    resetForm,
  }
})
