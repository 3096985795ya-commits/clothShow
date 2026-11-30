<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

import logoGif from '@/assets/img/logo.gif'

/**
 * 首次进入的遮罩开场（仅移动端）：
 * gif 居中展示 → 缩小移动到顶部 logo 位置 → 遮罩整体淡出
 * 支持「跳过」；刷新页面或本次会话已看过则不再播放
 */
const MOBILE_QUERY = '(max-width: 900px)'
const INTRO_SEEN_KEY = 'nanzhi:intro-seen'

function hasSeenIntro() {
  try {
    return Boolean(window.sessionStorage.getItem(INTRO_SEEN_KEY))
  } catch {
    return false
  }
}

function markIntroSeen() {
  try {
    window.sessionStorage.setItem(INTRO_SEEN_KEY, '1')
  } catch {
    // 隐私模式下 sessionStorage 不可用时忽略
  }
}

function isPageReload() {
  const [nav] = performance.getEntriesByType?.('navigation') || []
  if (nav) return nav.type === 'reload'
  return performance.navigation?.type === 1
}

function shouldShowIntro() {
  if (typeof window === 'undefined') return false
  if (!window.matchMedia?.(MOBILE_QUERY).matches) return false
  if (hasSeenIntro() || isPageReload()) return false

  markIntroSeen()
  return true
}

const showIntro = shouldShowIntro()
const active = ref(showIntro)
const fading = ref(false)
const logoRef = ref(null)

const timers = []
function later(fn, delay) {
  timers.push(window.setTimeout(fn, delay))
}

function clearTimers() {
  timers.forEach((timer) => window.clearTimeout(timer))
  timers.length = 0
}

/**
 * 锁定滚动。滚动条位置由全局 `scrollbar-gutter: stable` 预留，
 * 隐藏滚动条时内容宽度不变，不会左右位移。
 */
function lockScroll() {
  document.documentElement.style.overflow = 'hidden'
}

function unlockScroll() {
  document.documentElement.style.overflow = ''
}

function finish() {
  active.value = false
  unlockScroll()
  // 兜底：移动端部分浏览器会在解锁滚动后恢复旧位置
  window.scrollTo(0, 0)
}

function moveToLogo() {
  const el = logoRef.value
  const target = document.querySelector('.brand__logo')
  if (!el || !target) {
    fading.value = true
    later(finish, 800)
    return
  }

  const rect = el.getBoundingClientRect()
  const targetRect = target.getBoundingClientRect()
  if (!rect.width || !targetRect.width) {
    fading.value = true
    later(finish, 800)
    return
  }

  const scale = targetRect.width / rect.width
  const dx = targetRect.left + targetRect.width / 2 - (rect.left + rect.width / 2)
  const dy = targetRect.top + targetRect.height / 2 - (rect.top + rect.height / 2)

  el.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`
}

function skip() {
  if (fading.value) return
  clearTimers()
  fading.value = true
  later(finish, 850)
}

onMounted(() => {
  if (!showIntro) return

  lockScroll()

  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduced) {
    later(() => {
      fading.value = true
    }, 400)
    later(finish, 1200)
    return
  }

  // 等一帧，确保头部（logo 位置）已完成布局
  requestAnimationFrame(() => {
    later(() => {
      moveToLogo()
      later(() => {
        fading.value = true
      }, 950)
      later(finish, 1750)
    }, 8000)
  })
})

onBeforeUnmount(() => {
  clearTimers()
  if (showIntro) unlockScroll()
})
</script>

<template>
  <transition name="intro-fade">
    <div v-if="active" class="intro" :class="{ 'intro--fading': fading }">
      <img ref="logoRef" :src="logoGif" alt="" class="intro__gif" />
      <button class="intro__skip" type="button" @click="skip">跳过</button>
    </div>
  </transition>
</template>

<style scoped>
.intro {
  position: fixed;
  inset: 0;
  z-index: 4000;
  display: grid;
  place-items: center;
  background: var(--nz-bg);
  transition: opacity 0.8s var(--nz-ease);
}

.intro--fading {
  opacity: 0;
}

.intro__gif {
  height: min(65vh, 88vw);
  width: auto;
  aspect-ratio: 1 / 1;
  transform-origin: 50% 50%;
  will-change: transform;
  transition: transform 0.9s cubic-bezier(0.65, 0, 0.35, 1);
  mix-blend-mode: multiply;
  pointer-events: none;
}

.intro__skip {
  position: absolute;
  right: clamp(20px, 5vw, 56px);
  bottom: clamp(20px, 5vh, 48px);
  padding: 6px 2px;
  border: 0;
  background: none;
  color: var(--nz-muted);
  font-size: 12px;
  letter-spacing: 0.2em;
  transition: color 0.3s var(--nz-ease);
}

.intro-fade-leave-active {
  transition: opacity 0.3s var(--nz-ease);
}

.intro-fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .intro,
  .intro__gif {
    transition-duration: 0.4s;
  }
}
</style>
