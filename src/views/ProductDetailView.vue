<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft } from '@element-plus/icons-vue'

import ProductVisual from '@/components/ProductVisual.vue'
import { products } from '@/data/products'
import { useCartStore } from '@/stores/cart'
import { useHistoryStore } from '@/stores/history'
import { useUserStore } from '@/stores/user'
import { markScrollReturn } from '@/utils/scrollMemory'
import { formatPrice } from '@/utils'

const route = useRoute()
const router = useRouter()
const cart = useCartStore()
const user = useUserStore()
const history = useHistoryStore()

const product = computed(() => products.find((item) => item.id === route.params.id))

const fromWardrobe = computed(() => route.query.from === 'wardrobe')
const backPath = computed(() => (fromWardrobe.value ? '/wardrobe' : '/products'))
const backLabel = computed(() => (fromWardrobe.value ? '南枝衣橱' : '服装'))

function goBackToList() {
  markScrollReturn(backPath.value)
  router.push(backPath.value)
}

const activeVisual = ref(0)
const activePhoto = ref(0)
const selectedColor = ref('')
const selectedSize = ref('')

const photos = computed(() => (product.value?.images?.length ? product.value.images : []))

const visuals = computed(() => {
  if (!product.value) return []
  return [0, 1, 2].map((offset) => (product.value.visual + offset) % 5)
})

watch(
  product,
  (value) => {
    if (!value) return
    activeVisual.value = value.visual
    activePhoto.value = 0
    selectedColor.value = value.colors[0]
    selectedSize.value = value.sizes[1] || value.sizes[0]
    history.add(value)
  },
  { immediate: true },
)

function addToCart() {
  if (!product.value) return
  if (!user.isLogin) {
    ElMessage({ message: '请先登录后再加入购物袋', type: 'warning', duration: 1600 })
    router.push({ path: '/mine', query: { redirect: route.fullPath } })
    return
  }
  cart.add(product.value, {
    color: selectedColor.value,
    size: selectedSize.value,
    qty: 1,
  })
  cart.drawerOpen = true
  ElMessage({ message: '已放入购物袋', duration: 1600 })
}
</script>

<template>
  <div v-if="product" class="detail">
    <div class="detail__inner">
      <nav class="crumbs">
        <a href="#" @click.prevent="goBackToList">{{ backLabel }}</a>
        <span>/</span>
        <em>{{ product.name }}</em>
      </nav>

      <div class="detail__layout">
        <!-- 大图：高度 100%，宽度自适应 -->
        <img
          v-if="photos.length"
          :src="photos[activePhoto]"
          :alt="product.name"
          class="gallery__photo"
        />
        <ProductVisual
          v-else
          class="gallery__visual"
          :tone="product.tone"
          :variant="activeVisual"
          ratio="3 / 4"
        />
        <span v-if="product.isNew" class="gallery__badge">新品</span>

        <!-- 缩略图：距图片 2px，距文字信息 10px -->
        <div class="gallery__thumbs">
          <template v-if="photos.length">
            <button
              v-for="(photo, index) in photos"
              :key="photo"
              class="thumb"
              :class="{ 'thumb--active': activePhoto === index }"
              @click="activePhoto = index"
            >
              <img :src="photo" :alt="`${product.name} 细节图 ${index + 1}`" />
            </button>
          </template>
          <template v-else>
            <button
              v-for="variant in visuals"
              :key="variant"
              class="thumb"
              :class="{ 'thumb--active': activeVisual === variant }"
              @click="activeVisual = variant"
            >
              <ProductVisual :tone="product.tone" :variant="variant" ratio="1 / 1" />
            </button>
          </template>
        </div>

        <!-- 信息（与首页热门展示内容一致） -->
        <div class="info">
          <span class="info__label">{{ product.series }}系列</span>
          <h1 class="nz-serif info__name">{{ product.name }}</h1>

          <hr class="info__rule" />

          <dl class="info__specs">
            <div>
              <dt>面料</dt>
              <dd>{{ product.fabric }}</dd>
            </div>
          </dl>

          <div class="info__option">
            <span class="info__option-label">颜色</span>
            <div class="info__chips">
              <button
                v-for="color in product.colors"
                :key="color"
                type="button"
                class="info__chip"
                :class="{ 'info__chip--on': selectedColor === color }"
                @click="selectedColor = color"
              >
                {{ color }}
              </button>
            </div>
          </div>

          <div class="info__option">
            <span class="info__option-label">尺码</span>
            <div class="info__chips">
              <button
                v-for="size in product.sizes"
                :key="size"
                type="button"
                class="info__chip info__chip--size"
                :class="{ 'info__chip--on': selectedSize === size }"
                @click="selectedSize = size"
              >
                {{ size }}
              </button>
            </div>
          </div>

          <div class="info__foot">
            <p class="info__price">{{ formatPrice(product.price) }}</p>
            <button type="button" class="nz-btn info__buy" @click="addToCart">购买</button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div v-else class="nz-container not-found">
    <el-empty description="这件衣服可能已经下架了">
      <router-link to="/products" class="nz-btn nz-btn--ghost nz-btn--sm">
        <el-icon><ArrowLeft /></el-icon>
        回到全部商品
      </router-link>
    </el-empty>
  </div>
</template>

<style scoped>
.detail {
  height: calc(100vh - var(--nz-header-h));
  padding-top: clamp(16px, 2.6vw, 30px);
  overflow: hidden;
}

@supports (height: 100dvh) {
  .detail {
    height: calc(100dvh - var(--nz-header-h));
  }
}

.detail__inner {
  display: flex;
  flex-direction: column;
  width: 1000px;
  max-width: 90vw;
  margin-inline: auto;
  height: 100%;
  min-height: 0;
}

.crumbs {
  flex: 0 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding-bottom: clamp(12px, 1.8vw, 20px);
  font-size: 11.5px;
  letter-spacing: 0.08em;
  color: var(--nz-muted);
}

.crumbs a {
  transition: color 0.3s var(--nz-ease);
}

.crumbs a:hover {
  color: var(--nz-brown);
}

.crumbs em {
  font-style: normal;
  color: var(--nz-ink-soft);
}

.detail__layout {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: stretch;
}

/* 大图 */
.gallery__photo {
  display: block;
  flex: 0 0 auto;
  height: 100%;
  width: auto;
}

.gallery__visual {
  flex: 0 0 auto;
  height: 100%;
  width: auto !important;
  aspect-ratio: 3 / 4 !important;
}

.gallery__badge {
  position: absolute;
  top: 16px;
  left: 16px;
  z-index: 2;
  font-family: var(--nz-serif);
  font-size: 12.5px;
  line-height: 1.5;
  letter-spacing: 0.26em;
  color: var(--nz-brown);
  text-shadow: 0 0 10px rgba(255, 255, 255, 0.7);
}

.gallery__thumbs {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  align-self: flex-start;
  gap: 10px;
  margin-left: 12px;
  margin-right: clamp(24px, 2.6vw, 40px);
  max-height: 100%;
  overflow-y: auto;
}

.thumb {
  flex: 0 0 auto;
  width: 66px;
  height: 66px;
  padding: 0;
  border: 1px solid transparent;
  background: none;
  overflow: hidden;
}

.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.thumb :deep(.visual) {
  height: 100%;
  aspect-ratio: auto !important;
}

.thumb--active {
  border-color: var(--nz-brown);
}

/* 信息（参考首页热门展示面板） */
.info {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: 4px 4px 0 0;
  overflow-y: auto;
}

.info__label {
  font-size: 11px;
  letter-spacing: 0.24em;
  color: var(--nz-ink-soft);
}

.info__name {
  margin-top: 8px;
  font-size: clamp(24px, 2.6vw, 34px);
  letter-spacing: 0.06em;
  line-height: 1.35;
}

.info__rule {
  width: 56px;
  height: 1px;
  margin: clamp(14px, 2vw, 20px) 0;
  border: 0;
  background: var(--nz-brown);
  opacity: 0.6;
}

.info__specs {
  margin: 0;
  display: flex;
  flex-direction: column;
}

.info__specs > div {
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr);
  gap: 14px;
  padding: 8px 0;
  border-bottom: 1px solid rgba(74, 59, 50, 0.14);
}

.info__specs dt {
  padding-top: 2px;
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--nz-muted);
}

.info__specs dd {
  margin: 0;
  font-size: 13px;
  line-height: 1.8;
  color: var(--nz-ink-soft);
}

.info__option {
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr);
  gap: 14px;
  padding: 8px 0;
  border-bottom: 1px solid rgba(74, 59, 50, 0.14);
}

.info__option:last-of-type {
  border-bottom: 0;
}

.info__option-label {
  padding-top: 6px;
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--nz-muted);
}

.info__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.info__chip {
  min-width: 48px;
  padding: 5px 12px;
  border: 1px solid rgba(74, 59, 50, 0.28);
  background: transparent;
  font-size: 12px;
  letter-spacing: 0.06em;
  color: var(--nz-ink);
}

.info__chip--size {
  min-width: 40px;
}

.info__chip--on {
  background: #5d4a3b;
  border-color: #5d4a3b;
  color: #fff;
}

.info__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: clamp(18px, 2.4vw, 28px);
}

.info__price {
  font-family: var(--nz-serif);
  font-size: clamp(22px, 2.2vw, 28px);
  letter-spacing: 0.04em;
}

.info__buy {
  min-height: 42px;
  padding: 0 32px;
  background: #5d4a3b;
  border-color: #5d4a3b;
  color: #fff;
}

.not-found {
  padding: 80px 0;
}

@media (max-width: 900px) {
  .detail {
    height: calc(100vh - var(--nz-header-h));
    overflow: hidden;
  }

  .detail__inner {
    height: 100%;
  }

  .detail__layout {
    display: block;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .gallery__photo,
  .gallery__visual {
    height: auto;
    width: 100% !important;
  }

  .gallery__visual {
    aspect-ratio: 3 / 4 !important;
  }

  .gallery__thumbs {
    flex-direction: row;
    align-self: stretch;
    margin: 10px 0 22px;
    max-height: none;
    overflow-x: auto;
    overflow-y: hidden;
  }

  .info {
    overflow: visible;
    padding-right: 0;
  }
}
</style>
