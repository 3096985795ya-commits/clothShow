import { createRouter, createWebHistory } from 'vue-router'

import { saveScrollPosition, takeScrollReturn } from '@/utils/scrollMemory'

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/HomeView.vue'),
    meta: { title: '首页' },
  },
  {
    path: '/products',
    name: 'products',
    component: () => import('@/views/ProductsView.vue'),
    meta: { title: '全部商品' },
  },
  {
    path: '/products/:id',
    name: 'product-detail',
    component: () => import('@/views/ProductDetailView.vue'),
    meta: { title: '商品详情' },
  },
  {
    path: '/size-guide',
    name: 'size-guide',
    component: () => import('@/views/SizeGuideView.vue'),
    meta: { title: '尺码与版型指南' },
  },
  {
    path: '/care-guide',
    name: 'care-guide',
    component: () => import('@/views/CareGuideView.vue'),
    meta: { title: '洗涤与保养建议' },
  },
  {
    path: '/delivery-guide',
    name: 'delivery-guide',
    component: () => import('@/views/DeliveryGuideView.vue'),
    meta: { title: '配送与退换说明' },
  },
  {
    path: '/brand',
    name: 'brand',
    component: () => import('@/views/BrandStoryView.vue'),
    meta: { title: '品牌故事' },
  },
  {
    path: '/wardrobe',
    name: 'wardrobe',
    component: () => import('@/views/WardrobeView.vue'),
    meta: { title: '南枝衣橱' },
  },
  {
    path: '/letters',
    name: 'letters',
    component: () => import('@/views/LettersView.vue'),
    meta: { title: '南枝来信' },
  },
  {
    path: '/mine',
    name: 'mine',
    component: () => import('@/views/MineView.vue'),
    meta: { title: '登录' },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/404.vue'),
    meta: { title: '页面不存在' },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, savedPosition) {
    // 从商品详情页点“南枝衣橱 / 服装”返回时，恢复列表页原来的滚动位置
    const restored = takeScrollReturn(to.path)
    if (restored !== null) return { top: restored, behavior: 'instant' }

    // 路由切换时立即定位，避免全局 smooth 导致的“页面上移”动画
    if (savedPosition) return { ...savedPosition, behavior: 'instant' }
    if (to.hash) {
      return { el: to.hash, behavior: 'smooth', top: 120 }
    }
    return { top: 0, behavior: 'instant' }
  },
})

// 离开列表页（服装 / 南枝衣橱）时记住滚动位置
router.beforeEach((to, from) => {
  if (from.path === '/products' || from.path === '/wardrobe') {
    saveScrollPosition(from.path)
  }
})

router.afterEach(() => {
  document.title = '南枝 · NANZHI'
})

export default router
