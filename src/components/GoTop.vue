<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

import goHeadUrl from '@/assets/svg/gohead.svg'

const visible = ref(false)

function handleScroll() {
  visible.value = window.scrollY > 40
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
  handleScroll()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<template>
  <transition name="go-top-fade">
    <button
      v-show="visible"
      type="button"
      class="go-top"
      aria-label="回到顶部"
      @click="scrollToTop"
    >
      <img :src="goHeadUrl" alt="" class="go-top__icon" />
    </button>
  </transition>
</template>

<style scoped>
.go-top {
  position: fixed;
  right: clamp(16px, 3vw, 36px);
  bottom: clamp(20px, 4vh, 44px);
  z-index: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  padding: 0;
  border: 1px solid var(--nz-line);
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 10px 26px rgba(74, 59, 50, 0.14);
  cursor: pointer;
  transition:
    box-shadow 0.25s var(--nz-ease),
    transform 0.25s var(--nz-ease);
}

.go-top__icon {
  display: block;
  width: 40px;
  height: 40px;
}

.go-top:hover {
  box-shadow: 0 14px 30px rgba(74, 59, 50, 0.2);
  transform: translateY(-2px);
}

.go-top:focus-visible {
  outline: 1px solid var(--nz-brown);
  outline-offset: 3px;
}

.go-top-fade-enter-active,
.go-top-fade-leave-active {
  transition:
    opacity 0.28s var(--nz-ease),
    transform 0.28s var(--nz-ease);
}

.go-top-fade-enter-from,
.go-top-fade-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@media (max-width: 640px) {
  .go-top {
    right: 14px;
    bottom: 18px;
    width: 42px;
    height: 42px;
  }

  .go-top__icon {
    width: 36px;
    height: 36px;
  }
}
</style>
