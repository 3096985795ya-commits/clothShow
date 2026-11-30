import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

import 'element-plus/dist/index.css'
import '@/styles/index.css'
import '@/styles/guide.css'

import App from './App.vue'
import router from './router'
import pinia from './stores'
import reveal from './directives/reveal'

const app = createApp(App)

// 全局注册 Element Plus 图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

app.use(pinia)
app.use(router)
app.use(ElementPlus, { locale: zhCn })
app.directive('reveal', reveal)

// 刷新时不让浏览器恢复上一次的滚动位置
if ('scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual'
}

/**
 * 回到页面顶部：临时关闭 scroll-behavior: smooth，
 * 并只用最基础的 scrollTo(x, y) 写法（兼容不支持 behavior: 'instant' 的浏览器）
 */
function resetScroll() {
  const root = document.documentElement
  const prev = root.style.scrollBehavior
  root.style.scrollBehavior = 'auto'
  window.scrollTo(0, 0)
  root.style.scrollBehavior = prev
}

// 用户已经主动滚动/交互后就不再抢回顶部
let userInteracted = false
;['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((type) => {
  window.addEventListener(
    type,
    () => {
      userInteracted = true
    },
    { once: true, passive: true },
  )
})

// 部分移动端浏览器会在 load 之后才恢复旧位置，这里在首屏稳定前多校准几次
function settleScrollTop() {
  ;[0, 60, 200, 450].forEach((delay) => {
    window.setTimeout(() => {
      if (!userInteracted) resetScroll()
    }, delay)
  })
}

app.mount('#app')

resetScroll()
router.isReady().then(resetScroll)
window.addEventListener('load', settleScrollTop, { once: true })
window.addEventListener('pageshow', (event) => {
  if (event.persisted) settleScrollTop()
})
