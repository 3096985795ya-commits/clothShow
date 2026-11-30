<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue'

import ProductVisual from '@/components/ProductVisual.vue'
import { lookWall } from '@/data/brand'
import { products, newArrivalIds, hotProductIds } from '@/data/products'
import { formatPrice } from '@/utils'
import { useCartStore } from '@/stores/cart'
import { useSubmissionStore } from '@/stores/submissions'
import { useUserStore } from '@/stores/user'
import bannerFigure from '@/assets/img/banner1.webp'
import wardrobeBg from '@/assets/img/banner2.webp'
import lettersBg from '@/assets/img/banner3.webp'

const carouselRef = ref(null)
const current = ref(0)
const submissions = useSubmissionStore()
const newSectionRef = ref(null)
const hotSectionRef = ref(null)
// 板块可见高度从视窗的 50% → 100% 时，配图从原始大小缓慢放大
const newSectionProgress = ref(0)
const hotSectionProgress = ref(0)
const FEATURE_MAX_GROWTH = 0.06
let sectionResizeObserver
let clipFrame = 0

function sectionProgress(el) {
  const viewportHeight = window.innerHeight || 0
  if (!el || !viewportHeight) return 0
  const rect = el.getBoundingClientRect()
  // 板块在视窗内的可见高度
  const visibleHeight =
    Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, 0)
  const ratio = visibleHeight / viewportHeight
  // 可见高度不足一半时不放大，超过一半后按比例递增至满格
  return Math.min(Math.max((ratio - 0.5) / 0.5, 0), 1)
}

function toScale(progress) {
  return (1 + FEATURE_MAX_GROWTH * progress).toFixed(3)
}

const newSectionScale = computed(() => toScale(newSectionProgress.value))
const hotSectionScale = computed(() => toScale(hotSectionProgress.value))

function updateSectionClip() {
  newSectionProgress.value = sectionProgress(newSectionRef.value)
  hotSectionProgress.value = sectionProgress(hotSectionRef.value)
}

function scheduleSectionClipUpdate() {
  if (clipFrame) cancelAnimationFrame(clipFrame)
  clipFrame = requestAnimationFrame(() => {
    clipFrame = 0
    updateSectionClip()
  })
}

onMounted(() => {
  updateSectionClip()
  window.addEventListener('resize', scheduleSectionClipUpdate)
  window.addEventListener('scroll', scheduleSectionClipUpdate, { passive: true })

  if ('ResizeObserver' in window) {
    sectionResizeObserver = new ResizeObserver(scheduleSectionClipUpdate)
    if (newSectionRef.value) sectionResizeObserver.observe(newSectionRef.value)
    if (hotSectionRef.value) sectionResizeObserver.observe(hotSectionRef.value)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', scheduleSectionClipUpdate)
  window.removeEventListener('scroll', scheduleSectionClipUpdate)
  sectionResizeObserver?.disconnect()
  if (clipFrame) cancelAnimationFrame(clipFrame)
})

const slides = [
  {
    key: 'brand',
    label: '品牌理念',
    title: '向阳而生\n因你而丰盛',
    desc: '南枝有自己的方向，也愿意倾听来自不同方向的声音。',
    bg: 'radial-gradient(70% 80% at 76% 42%, #fffdf9 0%, #f1e9de 62%, #e8dfd2 100%)',
    actions: [
      { label: '浏览服装', to: '/products' },
      { label: '走进品牌故事', to: '/brand', ghost: true },
    ],
  },
  {
    key: 'wardrobe',
    label: '穿着有枝',
    title: '穿着有枝',
    desc: '分享你的南枝穿搭，\n留下生活中的灵感与美好，\n让不同的风格相遇，\n让每一种表达都被看见。',
    bg: 'transparent',
    photo: true,
    bgPos: 'center',
    actions: [{ label: '上传你的穿搭', to: '/wardrobe', arrow: true }],
  },
  {
    key: 'letters',
    label: '南枝来信',
    title: '南枝来信',
    desc: '无论是穿衣困扰，\n还是对版型、实际穿着体验的反馈，\n亦或是真诚的建议，\n都欢迎写下你的心意。\n南枝，愿意倾听每一个声音。',
    bg: `linear-gradient(90deg, rgba(250, 248, 245, 0.96) 0%, rgba(250, 248, 245, 0.78) 30%, rgba(250, 248, 245, 0.12) 62%, rgba(250, 248, 245, 0) 100%), url(${lettersBg})`,
    photo: true,
    actions: [{ label: '写下你的来信', to: '/letters', arrow: true }],
  },
]

function goTo(index) {
  carouselRef.value?.setActiveItem(index)
}

// 本期衣橱公开作品：按点赞数从高到低，取前三名放在 banner 相框里
const publicLooks = computed(() => {
  const mine = submissions.outfits
    .filter((item) => item.allowPublic)
    .map((item) => ({
      id: item.id,
      name: item.author || '我',
      quote: item.story || '分享一套南枝穿搭。',
      likes: item.likes ?? 0,
      images: item.photoUrls || [],
    }))
  return [...lookWall.map((look) => ({ ...look, allowPublic: true })), ...mine].sort(
    (a, b) => (b.likes ?? 0) - (a.likes ?? 0),
  )
})

// 相框从左到右：第二名、第一名、第三名
const podiumLooks = computed(() => {
  const [first, second, third] = publicLooks.value
  return [second, first, third].filter(Boolean)
})

const productById = (id) => products.find((item) => item.id === id)

const newArrivals = computed(() => newArrivalIds.map(productById).filter(Boolean))
const currentNew = ref(0)

const featuredNew = computed(
  () => newArrivals.value[currentNew.value] || newArrivals.value[0],
)

function stepNew(step) {
  const total = newArrivals.value.length
  if (!total) return
  flipDir.value = step > 0 ? 'next' : 'prev'
  currentNew.value = (currentNew.value + step + total) % total
}

const hotProducts = computed(() => hotProductIds.map(productById).filter(Boolean))

const currentHot = ref(0)

const featuredHot = computed(
  () => hotProducts.value[currentHot.value] || hotProducts.value[0],
)

function stepHot(step) {
  const total = hotProducts.value.length
  if (!total) return
  flipDir.value = step > 0 ? 'next' : 'prev'
  currentHot.value = (currentHot.value + step + total) % total
}

const cart = useCartStore()
const user = useUserStore()
const route = useRoute()
const router = useRouter()

const selectedColor = ref('')
const selectedSize = ref('')
const selectedColorHot = ref('')
const selectedSizeHot = ref('')
const flipDir = ref('next')

watch(
  featuredNew,
  (product) => {
    if (!product) return
    selectedColor.value = product.colors?.[0] || ''
    selectedSize.value = product.sizes?.[1] || product.sizes?.[0] || ''
  },
  { immediate: true },
)

watch(
  featuredHot,
  (product) => {
    if (!product) return
    selectedColorHot.value = product.colors?.[0] || ''
    selectedSizeHot.value = product.sizes?.[1] || product.sizes?.[0] || ''
  },
  { immediate: true },
)

function buy(product, color, size) {
  if (!user.isLogin) {
    ElMessage({ message: '请先登录后再加入购物袋', type: 'warning', duration: 1600 })
    router.push({ path: '/mine', query: { redirect: route.fullPath } })
    return
  }
  cart.add(product, {
    color: color || product.colors?.[0],
    size: size || product.sizes?.[0],
    qty: 1,
  })
  cart.drawerOpen = true
  ElMessage({ message: '已放入购物袋', duration: 1600 })
}
</script>

<template>
  <div class="home">
    <!-- ============ Banner ============ -->
    <section class="hero-banner">
      <el-carousel
        ref="carouselRef"
        height="100svh"
        :autoplay="true"
        :interval="6000"
        arrow="never"
        indicator-position="none"
        @change="current = $event"
      >
        <el-carousel-item v-for="slide in slides" :key="slide.key">
          <div
            class="slide"
            :class="{
              'slide--photo': slide.photo,
              'slide--wardrobe': slide.key === 'wardrobe',
            }"
            :style="{
              background: slide.bg,
              backgroundSize: slide.photo ? 'cover' : 'auto',
              backgroundPosition: slide.photo ? slide.bgPos || 'center right' : 'center',
            }"
          >
            <div
              v-if="slide.key === 'wardrobe'"
              class="wardrobe-canvas"
              :style="{ backgroundImage: `url(${wardrobeBg})` }"
            >
              <img
                v-for="(look, index) in podiumLooks"
                :key="look.id || look.name"
                :src="look.images?.[0] || ''"
                :alt="look.quote || look.name"
                class="wardrobe-photo"
                :class="`wardrobe-photo--${index}`"
              />
            </div>

            <div
              class="slide__inner nz-container"
              :class="{ 'slide__inner--center': slide.key === 'brand' }"
            >
              <div class="slide__text">
                <span
                  class="nz-eyebrow"
                  v-if="slide.eyebrow"
                >{{ slide.eyebrow }}</span>
                <h1
                  class="nz-serif slide__title"
                  :class="{ 'slide__title--sm': slide.key !== 'brand' }"
                >
                  {{ slide.title }}
                </h1>
                <p v-if="slide.theme" class="slide__theme">{{ slide.theme }}</p>
                <p class="slide__desc">{{ slide.desc }}</p>                <div class="slide__actions">
                  <router-link
                    v-for="action in slide.actions"
                    :key="action.label"
                    :to="action.to"
                    class="slide__btn"
                    :class="{ 'slide__btn--ghost': action.ghost }"
                  >
                    {{ action.label }}
                    <el-icon v-if="action.arrow"><ArrowRight /></el-icon>
                  </router-link>
                </div>
              </div>

              <div v-if="slide.key === 'brand'" class="slide__figure">
                <img :src="bannerFigure" alt="南枝 2026 春夏系列穿搭" />
              </div>

              <div v-else-if="!slide.photo" class="slide__pic">
                <ProductVisual :tone="slide.tone" :variant="slide.variant" ratio="4 / 3" />
                <span class="slide__pic-caption">NANZHI · 2026 SS</span>
              </div>
            </div>

            <div class="slide__nav">
              <div class="nz-container slide__nav-inner">
                <button
                  v-for="(item, index) in slides"
                  :key="item.key"
                  class="dot"
                  :class="{ 'dot--active': current === index }"
                  :aria-label="item.label"
                  @click="goTo(index)"
                >
                  0{{ index + 1 }}
                </button>
                <span class="dots__label">{{ slide.label }}</span>
              </div>
            </div>
          </div>
        </el-carousel-item>
      </el-carousel>
    </section>

    <!-- ============ 新品 ============ -->
    <section ref="newSectionRef" class="new-section">
      <div class="nz-container">
        <header class="new-section__head" v-reveal>
          <span class="nz-eyebrow">新品</span>
          <router-link
            :to="{ path: '/products', query: { onlyNew: '1' } }"
            class="new-section__all"
          >
            查看全部
          </router-link>
        </header>
      </div>

      <div class="new-feature-shell" v-reveal>
        <button
          type="button"
          class="new-feature__arrow new-feature__arrow--prev"
          aria-label="上一个新品"
          @click="stepNew(-1)"
        >
          <el-icon :size="18"><ArrowLeft /></el-icon>
        </button>

        <div class="nz-container new-feature-stage">
          <transition :name="`flip-${flipDir}`" mode="out-in">
          <article
            class="new-feature new-feature--animated"
            :key="featuredNew.id"
            :style="{
              '--feature-bg': featuredNew.photoBg,
              '--feature-scale': newSectionScale,
            }"
          >
            <img
              :src="featuredNew.image"
              :alt="featuredNew.name"
              class="new-feature__img"
            />

            <div class="new-feature__panel new-feature__panel--animated">
                <span class="new-feature__label">{{ featuredNew.series }}系列</span>
                <h3 class="nz-serif new-feature__title">{{ featuredNew.name }}</h3>

                <hr class="new-feature__rule" />

                <dl class="new-feature__specs">
                  <div>
                    <dt>面料</dt>
                    <dd>{{ featuredNew.fabric }}</dd>
                  </div>
                </dl>

                <div class="new-feature__option">
                  <span class="new-feature__option-label">颜色</span>
                  <div class="new-feature__chips">
                    <button
                      v-for="color in featuredNew.colors"
                      :key="color"
                      type="button"
                      class="new-feature__chip"
                      :class="{ 'new-feature__chip--on': selectedColor === color }"
                      @click="selectedColor = color"
                    >
                      {{ color }}
                    </button>
                  </div>
                </div>

                <div class="new-feature__option">
                  <span class="new-feature__option-label">尺码</span>
                  <div class="new-feature__chips">
                    <button
                      v-for="size in featuredNew.sizes"
                      :key="size"
                      type="button"
                      class="new-feature__chip new-feature__chip--size"
                      :class="{ 'new-feature__chip--on': selectedSize === size }"
                      @click="selectedSize = size"
                    >
                      {{ size }}
                    </button>
                  </div>
                </div>

                <div class="new-feature__foot">
                  <p class="new-feature__price">{{ formatPrice(featuredNew.price) }}</p>
                  <button
                    type="button"
                    class="nz-btn new-feature__buy"
                    @click="buy(featuredNew, selectedColor, selectedSize)"
                  >
                    购买
                  </button>
                </div>
              </div>
            </article>
          </transition>
        </div>

        <button
          type="button"
          class="new-feature__arrow new-feature__arrow--next"
          aria-label="下一个新品"
          @click="stepNew(1)"
        >
          <el-icon :size="18"><ArrowRight /></el-icon>
        </button>
      </div>
    </section>

    <!-- ============ 热门商品 ============ -->
    <section ref="hotSectionRef" class="new-section new-section--hot">
      <div class="nz-container">
        <header class="new-section__head" v-reveal>
          <span class="nz-eyebrow">热门|{{ currentHot + 1 }}</span>
          <router-link
            :to="{ path: '/products', query: { sort: 'hot' } }"
            class="new-section__all"
          >
            查看全部
          </router-link>
        </header>
      </div>

      <div class="new-feature-shell" v-reveal>
        <button
          type="button"
          class="new-feature__arrow new-feature__arrow--prev"
          aria-label="上一个热门"
          @click="stepHot(-1)"
        >
          <el-icon :size="18"><ArrowLeft /></el-icon>
        </button>

        <div class="nz-container new-feature-stage">
          <transition :name="`flip-${flipDir}`" mode="out-in">
            <article
              class="new-feature new-feature--animated"
              :key="featuredHot.id"
              :style="{
                '--feature-bg': featuredHot.photoBg || '#f0eae2',
                '--feature-scale': hotSectionScale,
              }"
            >
              <img
                v-if="featuredHot.image"
                :src="featuredHot.image"
                :alt="featuredHot.name"
                class="new-feature__img"
              />

              <div class="new-feature__panel new-feature__panel--animated">
                <span class="new-feature__label">{{ featuredHot.series }}系列</span>
                <h3 class="nz-serif new-feature__title">{{ featuredHot.name }}</h3>

                <hr class="new-feature__rule" />

                <dl class="new-feature__specs">
                  <div>
                    <dt>面料</dt>
                    <dd>{{ featuredHot.fabric }}</dd>
                  </div>
                </dl>

                <div class="new-feature__option">
                  <span class="new-feature__option-label">颜色</span>
                  <div class="new-feature__chips">
                    <button
                      v-for="color in featuredHot.colors"
                      :key="color"
                      type="button"
                      class="new-feature__chip"
                      :class="{ 'new-feature__chip--on': selectedColorHot === color }"
                      @click="selectedColorHot = color"
                    >
                      {{ color }}
                    </button>
                  </div>
                </div>

                <div class="new-feature__option">
                  <span class="new-feature__option-label">尺码</span>
                  <div class="new-feature__chips">
                    <button
                      v-for="size in featuredHot.sizes"
                      :key="size"
                      type="button"
                      class="new-feature__chip new-feature__chip--size"
                      :class="{ 'new-feature__chip--on': selectedSizeHot === size }"
                      @click="selectedSizeHot = size"
                    >
                      {{ size }}
                    </button>
                  </div>
                </div>

                <div class="new-feature__foot">
                  <p class="new-feature__price">{{ formatPrice(featuredHot.price) }}</p>
                  <button
                    type="button"
                    class="nz-btn new-feature__buy"
                    @click="buy(featuredHot, selectedColorHot, selectedSizeHot)"
                  >
                    购买
                  </button>
                </div>
              </div>
            </article>
          </transition>
        </div>

        <button
          type="button"
          class="new-feature__arrow new-feature__arrow--next"
          aria-label="下一个热门"
          @click="stepHot(1)"
        >
          <el-icon :size="18"><ArrowRight /></el-icon>
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* ================= Banner ================= */
.hero-banner {
  position: relative;
  padding-bottom: 0;
}

.slide {
  position: relative;
  height: 100%;
}

.slide__inner {
  display: grid;
  grid-template-columns: minmax(0, 1.02fr) minmax(0, 0.98fr);
  align-items: center;
  gap: clamp(24px, 5vw, 72px);
  height: 100%;
}

/* 品牌理念屏：固定中间内容宽度并居中（左下角切换键仍按原容器对齐） */
.slide__inner--center {
  width: min(1080px, 90vw);
  margin-inline: auto;
}

.slide__title {
  margin-top: 22px;
  font-size: clamp(38px, 5.2vw, 76px);
  line-height: 1.24;
  letter-spacing: 0.06em;
  white-space: pre-line;
}

.slide__title--sm {
  font-size: clamp(30px, 3.8vw, 50px);
  letter-spacing: 0.05em;
}

.slide__desc {
  max-width: 460px;
  margin-top: 22px;
  font-size: 13.5px;
  line-height: 2.1;
  color: var(--nz-ink-soft);
}

.slide__theme {
  margin-top: 30px;
  font-size: clamp(16px, 1.6vw, 21px);
  letter-spacing: 0.08em;
  color: var(--nz-ink);
}

.slide__theme + .slide__desc {
  margin-top: 26px;
}

/* 南枝来信：背景图屏 */
.slide--photo {
  background-repeat: no-repeat;
}

/* 穿着有枝 banner：前三名放进右侧三个相框 */
.slide--wardrobe {
  background: #f8f1e8;
}

.slide--wardrobe::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background: linear-gradient(
    90deg,
    rgba(250, 248, 245, 0.95) 0%,
    rgba(250, 248, 245, 0.72) 30%,
    rgba(250, 248, 245, 0.1) 62%,
    rgba(250, 248, 245, 0) 100%
  );
}

.slide--wardrobe .slide__inner {
  position: relative;
  z-index: 2;
}

.slide--wardrobe .slide__nav {
  z-index: 3;
}

.wardrobe-canvas {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 100%;
  height: calc(100vw * 893 / 1760);
  background-repeat: no-repeat;
  background-position: center;
  background-size: 100% 100%;
  transform: translate(-50%, -50%);
  z-index: 0;
}

@media (max-width: 900px) {
  .wardrobe-canvas {
    width: max(100%, calc(100svh * 1760 / 893));
    height: max(100%, calc(100vw * 893 / 1760));
  }
}

.wardrobe-photo {
  position: absolute;
  object-fit: cover;
}

/* 从左到右：第二名、第一名、第三名 */
.wardrobe-photo--0 {
  top: 30%;
  left: 47%;
  width: 15%;
  height: 35.5%;
  transform: rotate(-8deg);
}

.wardrobe-photo--1 {
  top: 17.5%;
  left: 66%;
  width: 16%;
  height: 61%;
  transform: rotate(5deg);
  z-index: 2;
}

.wardrobe-photo--2 {
  top: 33%;
  left: 85%;
  width: 12.8%;
  height: 34%;
  transform: rotate(-5deg);
}

.slide--photo .slide__inner {
  grid-template-columns: minmax(0, 1fr);
}

.slide--photo .slide__text {
  max-width: 600px;
  padding-left: clamp(0px, 3vw, 56px);
}

.slide--photo .slide__title {
  font-size: clamp(38px, 4.4vw, 64px);
  letter-spacing: 0.14em;
}

.slide--photo .slide__desc {
  max-width: 450px;
  margin-top: 30px;
  font-size: 14px;
  line-height: 2.25;
  white-space: pre-line;
}

.slide--photo .slide__actions {
  margin-top: 34px;
}

.slide--photo .slide__btn {
  padding: 0 40px;
}

.slide__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 32px;
}

/* Banner 按钮：样式固定，hover / active / focus 均不变化 */
.slide__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 46px;
  padding: 0 30px;
  border: 1px solid var(--nz-brown);
  background: var(--nz-brown);
  color: #fff;
  font-size: 13px;
  letter-spacing: 0.14em;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: none;
}

.slide__btn:focus,
.slide__btn:focus-visible {
  outline: none;
}

.slide__btn--ghost {
  background: transparent;
  color: var(--nz-brown);
}

.slide__btn:hover,
.slide__btn:active,
.slide__btn:focus {
  background: var(--nz-brown);
  border-color: var(--nz-brown);
  color: #fff;
}

.slide__btn--ghost:hover,
.slide__btn--ghost:active,
.slide__btn--ghost:focus {
  background: transparent;
  border-color: var(--nz-brown);
  color: var(--nz-brown);
}

.slide__pic {
  position: relative;
  justify-self: end;
  width: min(100%, 560px);
}

.slide__pic :deep(.visual) {
  box-shadow: 0 30px 70px rgba(74, 59, 50, 0.12);
}

.slide__pic::before {
  content: '';
  position: absolute;
  inset: -14px 14px 14px -14px;
  border: 1px solid rgba(74, 59, 50, 0.18);
  pointer-events: none;
}

.slide__pic-caption {
  position: absolute;
  left: 18px;
  bottom: 14px;
  font-size: 10px;
  letter-spacing: 0.3em;
  color: rgba(44, 38, 33, 0.55);
}

/* 品牌理念屏右侧人物配图 */
.slide__figure {
  align-self: stretch;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  height: 100%;
  min-height: 0;
  padding-top: clamp(16px, 4vh, 48px);
}

.slide__figure img {
  height: 100%;
  width: auto;
  max-width: 100%;
  object-fit: contain;
  object-position: bottom center;
  filter: drop-shadow(0 24px 40px rgba(74, 59, 50, 0.12));
}

.slide__nav {
  position: absolute;
  left: 0;
  right: 0;
  bottom: clamp(8px, 1.4vw, 16px);
}

.slide__nav-inner {
  display: flex;
  align-items: center;
  gap: 18px;
}

.dot {
  position: relative;
  padding: 4px 0;
  border: 0;
  background: none;
  font-family: var(--nz-serif);
  font-size: 12px;
  letter-spacing: 0.14em;
  color: var(--nz-muted);
  transition: color 0.3s var(--nz-ease);
}

.dot::after {
  content: '';
  position: absolute;
  left: 0;
  bottom: 0;
  width: 100%;
  height: 1px;
  background: var(--nz-brown);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.35s var(--nz-ease);
}

.dot--active {
  color: var(--nz-ink);
}

.dot--active::after {
  transform: scaleX(1);
}

.dots__label {
  margin-left: 4px;
  padding-left: 18px;
  border-left: 1px solid rgba(74, 59, 50, 0.18);
  font-size: 10px;
  letter-spacing: 0.24em;
  color: var(--nz-muted);
}


/* ================= 新品 / 热门 陈列 ================= */
.new-section {
  display: flex;
  flex-direction: column;
  height: calc(100svh - var(--nz-header-h));
  padding: 0;
}

.new-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  height: 66px;
  margin-bottom: 0;
}

.new-section__all {
  font-size: 12px;
  letter-spacing: 0.18em;
  color: var(--nz-ink-soft);
  transition: color 0.3s var(--nz-ease);
}

.new-section__all:hover {
  color: var(--nz-brown);
}

/* 新品：大图 + 右下悬浮信息卡 + 两侧切换 */
.new-feature-shell {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.new-feature-shell > .nz-container {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  align-items: stretch;
}

.new-feature {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: clamp(28px, 3.4vw, 56px);
  flex: 1 1 auto;
  width: 100%;
  height: auto;
  min-height: 0;
  background-color: var(--feature-bg, #e9e6df);
}

.new-feature--animated .new-feature__img {
  animation: new-feature-photo-enter 1.8s var(--nz-ease) both;
}

.new-feature__panel--animated {
  animation: new-feature-panel-enter 0.65s 0.12s var(--nz-ease) both;
}

@keyframes new-feature-photo-enter {
  from {
    opacity: 0.72;
    scale: 0.93;
  }

  to {
    opacity: 1;
    scale: 1;
  }
}

@keyframes new-feature-panel-enter {
  from {
    opacity: 0;
    transform: translateY(14px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.new-feature__img {
  display: block;
  position: relative;
  z-index: 0;
  height: 100%;
  width: auto;
  max-width: 58%;
  flex: 0 1 auto;
  object-fit: contain;
  object-position: left center;
  transform: scale(var(--feature-scale, 1));
  transform-origin: center center;
  transition: transform 0.3s var(--nz-ease);
}

/* 切换按钮放在大图外侧的空余位置，尺寸/颜色固定 */
.new-feature__arrow {
  position: absolute;
  top: 50%;
  z-index: 3;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--nz-ink-soft);
  transform: translateY(-50%);
  -webkit-tap-highlight-color: transparent;
}

.new-feature__arrow:hover,
.new-feature__arrow:active,
.new-feature__arrow:focus,
.new-feature__arrow:focus-visible {
  border: 0;
  background: transparent;
  color: var(--nz-ink-soft);
  outline: none;
}

.new-feature__arrow--prev {
  left: max(8px, calc((100% - min(var(--nz-container), 90vw)) / 4 - 22px));
}

.new-feature__arrow--next {
  right: max(8px, calc((100% - min(var(--nz-container), 90vw)) / 4 - 22px));
}

.new-feature-stage {
  perspective: 1800px;
}

/* 杂志翻页：向左/向右翻过去 */
.flip-next-enter-active,
.flip-next-leave-active,
.flip-prev-enter-active,
.flip-prev-leave-active {
  transition:
    opacity 0.45s var(--nz-ease),
    transform 0.58s var(--nz-ease);
  will-change: opacity, transform;
}

.flip-next-enter-active {
  transform-origin: left center;
}

.flip-next-leave-active {
  transform-origin: right center;
}

.flip-prev-enter-active {
  transform-origin: right center;
}

.flip-prev-leave-active {
  transform-origin: left center;
}

.flip-next-enter-from {
  opacity: 0;
  transform: translateX(5%) rotateY(18deg) scale(0.97);
}

.flip-next-leave-to {
  opacity: 0;
  transform: translateX(-4%) rotateY(-18deg) scale(0.97);
}

.flip-prev-enter-from {
  opacity: 0;
  transform: translateX(-5%) rotateY(-18deg) scale(0.97);
}

.flip-prev-leave-to {
  opacity: 0;
  transform: translateX(4%) rotateY(18deg) scale(0.97);
}

.new-feature__panel {
  position: relative;
  z-index: 1;
  align-self: center;
  flex: 0 0 auto;
  width: min(380px, 36%);
  margin-bottom: 0;
  padding: 0;
}

.new-feature__label {
  font-size: 11px;
  letter-spacing: 0.24em;
  color: var(--nz-ink-soft);
}

.new-feature__title {
  margin-top: 8px;
  font-size: clamp(22px, 2.4vw, 30px);
  letter-spacing: 0.06em;
  line-height: 1.4;
}

.new-feature__rule {
  width: 56px;
  height: 1px;
  margin: 20px 0;
  border: 0;
  background: var(--nz-brown);
  opacity: 0.6;
}

.new-feature__specs {
  margin: 0;
  display: flex;
  flex-direction: column;
}

.new-feature__specs > div {
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr);
  gap: 14px;
  padding: 8px 0;
  border-bottom: 1px solid rgba(74, 59, 50, 0.14);
}

.new-feature__specs dt {
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--nz-muted);
  padding-top: 2px;
}

.new-feature__specs dd {
  margin: 0;
  font-size: 13px;
  line-height: 1.8;
  color: var(--nz-ink-soft);
}

.new-feature__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 20px;
}

.new-feature__price {
  font-family: var(--nz-serif);
  font-size: clamp(22px, 2.2vw, 28px);
  letter-spacing: 0.04em;
}

.new-feature__option {
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr);
  gap: 14px;
  padding: 8px 0;
  border-bottom: 1px solid rgba(74, 59, 50, 0.14);
}

.new-feature__option:last-of-type {
  border-bottom: 0;
}

.new-feature__option-label {
  padding-top: 6px;
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--nz-muted);
}

.new-feature__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.new-feature__chip {
  min-width: 48px;
  padding: 5px 12px;
  border: 1px solid rgba(74, 59, 50, 0.28);
  background: transparent;
  font-size: 12px;
  letter-spacing: 0.06em;
  color: var(--nz-ink);
  transition: background 0.3s var(--nz-ease), color 0.3s var(--nz-ease),
    border-color 0.3s var(--nz-ease);
}

.new-feature__chip--size {
  min-width: 40px;
}

.new-feature__chip--on {
  background: #5d4a3b;
  border-color: #5d4a3b;
  color: #fff;
}

.new-feature__buy {
  min-height: 42px;
  padding: 0 32px;
  background: #5d4a3b;
  border-color: #5d4a3b;
  color: #fff;
}

.feature {
  display: grid;
  grid-template-columns: minmax(0, 1.02fr) minmax(0, 0.98fr);
  align-items: center;
  gap: clamp(24px, 5vw, 80px);
}

.feature--reverse .feature__media {
  order: 2;
}

.feature__media {
  position: relative;
}

.feature__media :deep(.visual) {
  box-shadow: 0 30px 70px rgba(74, 59, 50, 0.1);
}

.feature__tag {
  position: absolute;
  top: 16px;
  left: 16px;
  padding: 5px 12px;
  background: rgba(255, 255, 255, 0.92);
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--nz-brown);
}

.feature__label {
  font-size: 11px;
  letter-spacing: 0.24em;
  color: var(--nz-muted);
}

.feature__title {
  margin-top: 12px;
  font-size: clamp(28px, 3.4vw, 44px);
  letter-spacing: 0.06em;
  line-height: 1.35;
}

.feature__intro {
  margin-top: 12px;
  font-size: 13.5px;
  line-height: 2;
  color: var(--nz-ink-soft);
}

.feature__rule {
  height: 1px;
  margin: clamp(20px, 3vw, 32px) 0;
  border: 0;
  background: var(--nz-line);
}

.feature__specs {
  margin: 0;
  display: flex;
  flex-direction: column;
}

.feature__specs > div {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr);
  gap: 16px;
  padding: 11px 0;
  border-bottom: 1px solid var(--nz-line);
}

.feature__specs > div:first-child {
  border-top: 1px solid var(--nz-line);
}

.feature__specs dt {
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--nz-muted);
  padding-top: 2px;
}

.feature__specs dd {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--nz-ink-soft);
}

.feature__foot {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-top: clamp(24px, 3vw, 36px);
}

.feature__price {
  font-family: var(--nz-serif);
  font-size: clamp(24px, 2.4vw, 32px);
  letter-spacing: 0.04em;
  line-height: 1.2;
}

.feature__price span {
  display: block;
  margin-top: 6px;
  font-family: var(--nz-sans);
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--nz-muted);
}

/* ================= 热门 ================= */
.hot {
  padding-top: clamp(48px, 7vw, 96px);
}

/* ================= 响应式 ================= */
@media (max-width: 1024px) {
  .slide__inner {
    grid-template-columns: minmax(0, 1fr);
    align-content: center;
    gap: 20px;
    padding: 28px 0 64px;
  }

  .slide__pic {
    display: none;
  }

  .slide__figure {
    display: none;
  }

  .slide--photo {
    background-position: 68% center !important;
  }
}

@media (max-width: 900px) {
  .new-section {
    height: auto;
    min-height: 0;
  }

  .new-feature-shell,
  .new-feature-shell > .nz-container {
    flex: 0 0 auto;
  }

  .new-feature {
    flex: 0 0 auto;
    flex-direction: column;
    align-items: stretch;
    gap: 0;
    width: 100%;
    height: auto;
    min-height: 0;
    padding-inline: 0;
    background-color: var(--nz-cream);
  }

  .new-feature__img {
    width: 100%;
    height: auto;
    max-height: 62svh;
    max-width: 100%;
    object-fit: contain;
    transform: none;
  }

  .new-feature__arrow {
    top: 28svh;
    width: 36px;
    height: 36px;
  }

  .new-feature__arrow--prev {
    left: 8px;
  }

  .new-feature__arrow--next {
    right: 8px;
  }

  .new-feature__panel {
    width: 100%;
    margin-bottom: 0;
    padding: 24px;
    border-top: 1px solid var(--nz-line);
  }

  .feature {
    grid-template-columns: minmax(0, 1fr);
    gap: 22px;
  }

  .feature--reverse .feature__media {
    order: 0;
  }

  .feature__foot {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }

  .feature__foot .nz-btn {
    width: 100%;
  }
}

@media (max-width: 640px) {
  .slide__title {
    font-size: 34px;
  }

  .slide__title--sm {
    font-size: 27px;
  }

  .slide--photo .slide__title {
    font-size: 30px;
  }

  .slide--photo .slide__desc {
    font-size: 13px;
  }

  .slide__desc {
    font-size: 12.5px;
    line-height: 2;
  }

  .slide__actions .slide__btn {
    flex: 1;
    min-width: 0;
    padding: 0 16px;
    font-size: 12px;
  }

  .hero-banner :deep(.el-carousel__container) {
    height: 600px !important;
  }

  .dots__label {
    font-size: 9px;
  }

}

@media (prefers-reduced-motion: reduce) {
  .new-feature--animated .new-feature__img,
  .new-feature__panel--animated {
    animation: none;
  }
}

/* 短屏幕（如横屏手机）避免内容被裁切 */
@media (max-height: 560px) {
  .slide__desc {
    display: none;
  }

  .slide__title {
    font-size: 30px;
  }

  .slide__title--sm {
    font-size: 26px;
  }

  .slide__actions {
    margin-top: 20px;
  }
}
</style>
