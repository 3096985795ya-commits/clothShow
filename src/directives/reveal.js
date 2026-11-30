/**
 * 滚动进入视口时淡入上浮
 * 用法：v-reveal 或 v-reveal="{ delay: 120 }"
 */
const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default {
  mounted(el, binding) {
    if (typeof window === 'undefined') return

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      el.classList.add('is-revealed')
      return
    }

    const delay = Number(binding.value?.delay ?? binding.value ?? 0)
    el.classList.add('reveal')
    if (delay > 0) el.style.transitionDelay = `${delay}ms`

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          el.classList.add('is-revealed')
          observer.disconnect()
        })
      },
      { threshold: 0.1, rootMargin: '0px 0px -60px 0px' },
    )

    observer.observe(el)
    el._revealObserver = observer
  },
  unmounted(el) {
    el._revealObserver?.disconnect()
  },
}
