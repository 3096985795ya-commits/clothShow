<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ShoppingBag, ArrowLeft, ArrowRight } from '@element-plus/icons-vue'

import ProductVisual from './ProductVisual.vue'
import { useCartStore } from '@/stores/cart'
import { useUserStore } from '@/stores/user'
import { formatPrice } from '@/utils'

const props = defineProps({
  product: { type: Object, required: true },
  showQuickAdd: { type: Boolean, default: true },
  // 极简模式：只保留图片 / 名称 / 价格，信息区居中（服装页展示区使用）
  minimal: { type: Boolean, default: false },
  // 临时商品图（为空时使用图形占位）
  image: { type: String, default: '' },
  // 商品图集：主图 + detail 细节图，图内左右箭头切换
  images: { type: Array, default: () => [] },
})

const router = useRouter()
const route = useRoute()
const cart = useCartStore()
const user = useUserStore()

const imageIndex = ref(0)

const gallery = computed(() => {
  const list = (props.images || []).filter(Boolean)
  if (list.length) return list
  return props.image ? [props.image] : []
})

const activeImage = computed(() => {
  if (!gallery.value.length) return ''
  const index = Math.min(imageIndex.value, gallery.value.length - 1)
  return gallery.value[index]
})

watch(
  () => gallery.value.length,
  () => {
    imageIndex.value = 0
  },
)

function stepImage(step) {
  const count = gallery.value.length
  if (count < 2) return
  imageIndex.value = (imageIndex.value + step + count) % count
}

const to = computed(() => `/products/${props.product.id}`)
const colorText = computed(() => (props.product.colors || []).join(' / '))

function quickAdd() {
  if (!user.isLogin) {
    ElMessage({ message: '请先登录后再加入购物袋', type: 'warning', duration: 1600 })
    router.push({ path: '/mine', query: { redirect: route.fullPath } })
    return
  }
  cart.add(props.product, {
    color: props.product.colors?.[0],
    size: props.product.sizes?.[1] || props.product.sizes?.[0],
    qty: 1,
  })
  cart.drawerOpen = true
  ElMessage({ message: '已放入购物袋', duration: 1600 })
}

function goDetail() {
  router.push(to.value)
}
</script>

<template>
  <article class="card" :class="{ 'card--minimal': minimal }">
    <router-link :to="to" class="card__media" :aria-label="product.name">
      <ProductVisual
        :tone="product.tone"
        :variant="product.visual"
        :image="activeImage"
        :alt="product.name"
        ratio="3 / 4"
      >
        <div class="card__badges">
          <span v-if="product.isNew" class="card__badge">新品</span>
        </div>
        <div v-if="gallery.length > 1" class="card__gallery">
          <button
            type="button"
            class="card__nav card__nav--prev"
            aria-label="上一张图片"
            @click.prevent.stop="stepImage(-1)"
          >
            <el-icon :size="14"><ArrowLeft /></el-icon>
          </button>
          <button
            type="button"
            class="card__nav card__nav--next"
            aria-label="下一张图片"
            @click.prevent.stop="stepImage(1)"
          >
            <el-icon :size="14"><ArrowRight /></el-icon>
          </button>
        </div>
        <div class="card__hover">
          <span>{{ product.intro }}</span>
        </div>
        <div v-if="showQuickAdd" class="card__actions">
          <button class="card__quick" @click.prevent.stop="quickAdd">
            <el-icon><ShoppingBag /></el-icon>
            加入购物袋
          </button>
          <button class="card__quick card__quick--ghost" @click.prevent.stop="goDetail">
            查看详情
          </button>
        </div>
      </ProductVisual>
    </router-link>

    <div class="card__info" :class="{ 'card__info--minimal': minimal }">
      <p v-if="!minimal" class="card__series">{{ product.series }}系列 · {{ product.fabric }}</p>
      <h3 class="card__name">
        <router-link :to="to">{{ product.name }}</router-link>
      </h3>
      <p v-if="!minimal" class="card__colors">{{ colorText }}</p>
      <p class="card__price">{{ formatPrice(product.price) }}</p>
    </div>
  </article>
</template>

<style scoped>
.card {
  display: flex;
  flex-direction: column;
}

.card__media {
  display: block;
  position: relative;
}

.card__badges {
  position: absolute;
  top: 14px;
  left: 14px;
  display: flex;
  gap: 6px;
}

.card__badge {
  padding: 4px 10px;
  font-size: 11px;
  letter-spacing: 0.16em;
  background: rgba(255, 255, 255, 0.9);
  color: var(--nz-brown);
}

/* 图片内的细节图切换箭头：鼠标移入图片后显示 */
.card__nav {
  position: absolute;
  top: 50%;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--nz-ink-soft);
  transform: translateY(-50%);
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.2s var(--nz-ease);
}

.card__nav--prev {
  left: 10px;
}

.card__nav--next {
  right: 10px;
}

.card__media:hover .card__nav,
.card__media:focus-within .card__nav {
  opacity: 1;
  visibility: visible;
}

@media (hover: none) {
  .card__nav {
    display: none;
  }
}

/* 服装页极简卡片：新品标识用更轻的衬线文字 + 细线，贴合站点风格 */
.card--minimal .card__badge {
  padding: 0;
  background: none;
  font-family: var(--nz-serif);
  font-size: 12.5px;
  line-height: 1.5;
  letter-spacing: 0.26em;
  color: var(--nz-brown);
  text-shadow: 0 0 10px rgba(255, 255, 255, 0.7);
}

.card__hover {
  position: absolute;
  inset: auto 0 0 0;
  padding: 20px 18px;
  font-size: 12px;
  line-height: 1.8;
  letter-spacing: 0.04em;
  color: #fff;
  background: linear-gradient(transparent, rgba(44, 38, 33, 0.72));
  opacity: 0;
  transform: translateY(8px);
  transition: all 0.45s var(--nz-ease);
}

.card__actions {
  position: absolute;
  left: 50%;
  bottom: 18px;
  display: flex;
  gap: 8px;
  width: calc(100% - 36px);
  transform: translate(-50%, 12px);
  opacity: 0;
  transition: all 0.45s var(--nz-ease);
}

.card__quick {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 38px;
  border: 1px solid transparent;
  background: rgba(255, 255, 255, 0.94);
  color: var(--nz-ink);
  font-size: 12px;
  letter-spacing: 0.08em;
  transition: all 0.3s var(--nz-ease);
}

.card__quick--ghost {
  background: rgba(44, 38, 33, 0.55);
  color: #fff;
}

.card__media:hover .card__hover {
  opacity: 0;
}

.card__media:hover .card__actions {
  opacity: 1;
  transform: translate(-50%, 0);
}

.card__info {
  padding-top: 16px;
}

.card__series {
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--nz-muted);
}

.card__name {
  margin-top: 6px;
  font-family: var(--nz-serif);
  font-size: 17px;
  font-weight: 400;
  letter-spacing: 0.04em;
}

.card__name a {
  transition: color 0.3s var(--nz-ease);
}

.card__name a:hover {
  color: var(--nz-brown);
}

.card__colors {
  margin-top: 2px;
  font-size: 12px;
  color: var(--nz-muted);
}

.card__price {
  margin-top: 8px;
  font-size: 14px;
  letter-spacing: 0.06em;
}

/* 极简模式（服装页一行展示） */
.card__info--minimal {
  min-height: 74px;
  padding-top: 13px;
  text-align: center;
}

.card--minimal .card__name {
  margin-top: 0;
  font-size: 15.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card--minimal .card__price {
  margin-top: 4px;
  font-size: 13px;
  color: var(--nz-ink-soft);
}

@media (hover: none) {
  .card__actions {
    left: 0;
    bottom: 0;
    width: 100%;
    padding: 10px;
    transform: none;
    opacity: 1;
  }

  .card__quick {
    height: 34px;
    font-size: 11px;
  }

  .card__quick--ghost {
    display: none;
  }

  .card__hover {
    display: none;
  }

  .card__badge {
    top: 10px;
    left: 10px;
    padding: 3px 8px;
    font-size: 10px;
  }
}
</style>
