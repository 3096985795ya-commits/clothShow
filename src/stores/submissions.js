import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'

import { readStorage, uid, writeStorage } from '@/utils'

const STORAGE_KEY = 'nanzhi_submissions'

/**
 * 互动投稿：南枝来信 / 穿着反馈 / 穿着有枝
 * 演示环境仅保存在本地，真实项目替换为接口提交
 */
export const useSubmissionStore = defineStore('submissions', () => {
  const state = readStorage(STORAGE_KEY, { letters: [], feedbacks: [], outfits: [] })

  const rawLetters = Array.isArray(state.letters) ? state.letters : []

  // 清理历史遗留的匿名来信（未登录时代写入、无法归属到任何人的数据）
  const cleanedLetters = rawLetters.filter(
    (item) => !(item && !item.authorPhone && (!item.nickname || item.nickname === '匿名')),
  )

  const letters = ref(cleanedLetters)
  const feedbacks = ref(state.feedbacks || [])
  const outfits = ref(state.outfits || [])

  if (cleanedLetters.length !== rawLetters.length) {
    writeStorage(STORAGE_KEY, {
      letters: letters.value,
      feedbacks: feedbacks.value,
      outfits: outfits.value,
    })
  }

  watch(
    [letters, feedbacks, outfits],
    () => writeStorage(STORAGE_KEY, {
      letters: letters.value,
      feedbacks: feedbacks.value,
      outfits: outfits.value,
    }),
    { deep: true },
  )

  const letterCount = computed(() => letters.value.length)
  const feedbackCount = computed(() => feedbacks.value.length)
  const outfitCount = computed(() => outfits.value.length)

  function addLetter(payload) {
    const record = { id: uid('letter'), createdAt: Date.now(), ...payload }
    letters.value.unshift(record)
    return record
  }

  function updateLetter(id, payload) {
    const index = letters.value.findIndex((item) => item.id === id)
    if (index < 0) return null
    letters.value[index] = { ...letters.value[index], ...payload }
    return letters.value[index]
  }

  function removeLetter(id) {
    letters.value = letters.value.filter((item) => item.id !== id)
  }

  function addFeedback(payload) {
    const record = { id: uid('feedback'), createdAt: Date.now(), ...payload }
    feedbacks.value.unshift(record)
    return record
  }

  function addOutfit(payload) {
    const record = { id: uid('outfit'), createdAt: Date.now(), ...payload }
    outfits.value.unshift(record)
    return record
  }

  function updateOutfit(id, payload) {
    const index = outfits.value.findIndex((item) => item.id === id)
    if (index < 0) return null
    outfits.value[index] = { ...outfits.value[index], ...payload }
    return outfits.value[index]
  }

  function removeOutfit(id) {
    outfits.value = outfits.value.filter((item) => item.id !== id)
  }

  return {
    letters,
    feedbacks,
    outfits,
    letterCount,
    feedbackCount,
    outfitCount,
    addLetter,
    updateLetter,
    removeLetter,
    addFeedback,
    addOutfit,
    updateOutfit,
    removeOutfit,
  }
})
