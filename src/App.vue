<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import IntroOverlay from '@/components/IntroOverlay.vue'
import GoTop from '@/components/GoTop.vue'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const user = useUserStore()
const isHome = computed(() => route.path === '/')
// 首页、服装页与品牌故事页：让内容从顶部开始，头部浮在页面上
const headerOverlay = computed(() =>
  isHome.value || ['products', 'brand', 'mine', 'wardrobe', 'letters'].includes(route.name),
)
</script>

<template>
  <div class="layout">
    <IntroOverlay />
    <SiteHeader />
    <main
      class="layout__main"
      :class="{
        'layout__main--offset': !headerOverlay,
        'layout__main--center': route.name === 'not-found',
      }"
    >
      <router-view />
    </main>
    <SiteFooter
      :flush="
        route.name === 'brand' ||
        (route.name === 'mine' && !user.isLogin)
      "
    />
    <GoTop />
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.layout__main {
  flex: 1;
}

/* 404 页：内容在剩余空间内水平垂直居中 */
.layout__main--center {
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 头部为浮层，非首页内容需让出头部高度 */
.layout__main--offset {
  padding-top: var(--nz-header-h);
}
</style>
