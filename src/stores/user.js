import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'

import { readStorage, writeStorage } from '@/utils'

const STORAGE_KEY = 'nanzhi_user'

/**
 * 用户：演示环境使用本地 mock 登录
 * 真实项目请替换 login() 内的逻辑为接口请求
 */
export const useUserStore = defineStore('user', () => {
  const cached = readStorage(STORAGE_KEY, { token: '', profile: null })

  const token = ref(cached.token || '')
  const profile = ref(cached.profile || null)

  watch(
    [token, profile],
    ([nextToken, nextProfile]) => {
      writeStorage(STORAGE_KEY, { token: nextToken, profile: nextProfile })
    },
    { deep: true },
  )

  const isLogin = computed(() => !!token.value)

  function login(phone) {
    token.value = `mock-token-${Date.now()}`
    profile.value = {
      phone,
      nickname: `南枝会员 ${phone.slice(-4)}`,
      level: '枝芽会员',
      joinedAt: Date.now(),
    }
    return profile.value
  }

  function logout() {
    token.value = ''
    profile.value = null
  }

  /** 更新个人资料（昵称 / 头像 / 手机号） */
  function updateProfile(payload) {
    if (!profile.value) return null
    profile.value = { ...profile.value, ...payload }
    return profile.value
  }

  return { token, profile, isLogin, login, logout, updateProfile }
})
