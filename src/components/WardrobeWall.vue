<script setup>
import { reactive } from 'vue'
import { ArrowLeft, ArrowRight, Delete, Edit } from '@element-plus/icons-vue'

import ProductVisual from './ProductVisual.vue'
import { products } from '@/data/products'
import { formatDate } from '@/utils'

const props = defineProps({
  looks: { type: Array, default: () => [] },
})

const emit = defineEmits(['edit', 'remove'])

const productMap = new Map(products.map((item) => [item.id, item]))

function lookProducts(look) {
  return (look.items || []).map((id) => productMap.get(id)).filter(Boolean)
}

function productTo(item) {
  return { path: `/products/${item.id}`, query: { from: 'wardrobe' } }
}

const keyOf = (look) => look.id || look.name

const galleryIndex = reactive({})
const likeState = reactive({})

function likeOf(look) {
  const key = keyOf(look)
  if (!likeState[key]) {
    likeState[key] = { count: look.likes ?? 0, liked: false }
  }
  return likeState[key]
}

function imagesOf(look) {
  return (look.images || []).filter(Boolean)
}

function activeImage(look) {
  const images = imagesOf(look)
  const key = keyOf(look)
  if (!galleryIndex[key]) galleryIndex[key] = 0
  return images[galleryIndex[key]] || ''
}

function stepGallery(look, direction) {
  const images = imagesOf(look)
  if (images.length < 2) return
  const key = keyOf(look)
  galleryIndex[key] = ((galleryIndex[key] || 0) + direction + images.length) % images.length
}

function toggleLike(look) {
  const state = likeOf(look)
  state.liked = !state.liked
  state.count += state.liked ? 1 : -1
}

function requestEdit(look) {
  emit('edit', look.id)
}

function requestRemove(look) {
  emit('remove', look.id)
}
</script>

<template>
  <div v-if="looks.length" class="look-grid">
    <article
      v-for="look in looks"
      :key="keyOf(look)"
      class="look-card"
    >
      <div class="look-card__media">
        <ProductVisual
          :image="activeImage(look)"
          ratio="3 / 4"
          :alt="look.name"
        />

        <div
          v-if="imagesOf(look).length > 1"
          class="look-card__gallery"
        >
          <button
            type="button"
            class="look-card__nav look-card__nav--prev"
            aria-label="上一张图片"
            @click="stepGallery(look, -1)"
          >
            <el-icon :size="14"><ArrowLeft /></el-icon>
          </button>
          <button
            type="button"
            class="look-card__nav look-card__nav--next"
            aria-label="下一张图片"
            @click="stepGallery(look, 1)"
          >
            <el-icon :size="14"><ArrowRight /></el-icon>
          </button>
        </div>

        <div v-if="look.id" class="look-card__manage">
          <button
            type="button"
            class="look-card__manage-btn"
            aria-label="编辑投稿"
            @click="requestEdit(look)"
          >
            <el-icon :size="13"><Edit /></el-icon>
          </button>
          <button
            type="button"
            class="look-card__manage-btn look-card__manage-btn--danger"
            aria-label="删除投稿"
            @click="requestRemove(look)"
          >
            <el-icon :size="13"><Delete /></el-icon>
          </button>
        </div>
      </div>

      <div class="look-card__body">
        <div v-if="lookProducts(look).length" class="look-card__products">
          <span class="look-card__label">相关商品</span>
          <div class="look-card__product-list">
            <router-link
              v-for="item in lookProducts(look)"
              :key="item.id"
              :to="productTo(item)"
              class="look-card__product"
            >
              {{ item.name }}
            </router-link>
          </div>
        </div>

        <p class="look-card__quote nz-serif">「{{ look.quote }}」</p>

        <div class="look-card__meta">
          <span class="look-card__author">{{ look.name }}</span>
          <button
            type="button"
            class="look-card__like"
            :class="{ 'is-liked': likeOf(look).liked }"
            :aria-label="likeOf(look).liked ? '取消点赞' : '点赞'"
            @click="toggleLike(look)"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 20.5s-6.9-4.4-9.1-7.9C1.2 9.9 2.7 6.3 6.1 5.7c2-.3 3.7.7 4.9 2.4 1.2-1.7 2.9-2.7 4.9-2.4 3.4.6 4.9 4.2 3.2 6.9-2.2 3.5-9.1 7.9-9.1 7.9z"
              />
            </svg>
            <span>{{ likeOf(look).count }}</span>
          </button>
        </div>

        <p v-if="look.createdAt" class="look-card__date">
          发布于 {{ formatDate(look.createdAt) }}
        </p>
      </div>
    </article>
  </div>
</template>

<style scoped>
.look-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(16px, 2vw, 28px);
}

.look-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.look-card__media {
  position: relative;
  display: block;
  overflow: hidden;
  background: var(--nz-cream);
}

.look-card__media :deep(.visual) {
  transition: transform 0.7s var(--nz-ease);
}

.look-card:hover .look-card__media :deep(.visual) {
  transform: scale(1.025);
}

.look-card__gallery {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.look-card__nav {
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
  pointer-events: auto;
  cursor: pointer;
  transition: opacity 0.2s var(--nz-ease);
}

.look-card__nav--prev {
  left: 10px;
}

.look-card__nav--next {
  right: 10px;
}

.look-card__manage {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 4;
  display: flex;
  gap: 6px;
}

.look-card__manage-btn {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.88);
  color: var(--nz-ink-soft);
  cursor: pointer;
}

.look-card__manage-btn--danger {
  color: var(--nz-danger);
}

.look-card__media:hover .look-card__nav,
.look-card__media:focus-within .look-card__nav {
  opacity: 1;
  visibility: visible;
}

.look-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding-top: 14px;
}

.look-card__quote {
  margin: 0;
  font-size: 13px;
  line-height: 1.85;
  color: var(--nz-ink);
  white-space: pre-line;
  word-break: break-word;
}

.look-card__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: auto;
  padding-top: 12px;
}

.look-card__author {
  font-size: 12px;
  color: var(--nz-muted);
}

.look-card__like {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--nz-muted);
  font-size: 12px;
  cursor: pointer;
}

.look-card__like svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
}

.look-card__like.is-liked {
  color: var(--nz-brown);
}

.look-card__like.is-liked svg {
  fill: currentColor;
}

.look-card__date {
  margin-top: 6px;
  font-size: 10.5px;
  letter-spacing: 0.06em;
  color: var(--nz-muted);
}

.look-card__products {
  margin-top: 0;
  padding-top: 0;
  padding-bottom: 12px;
}

.look-card__label {
  display: block;
  margin-bottom: 6px;
  font-size: 10px;
  letter-spacing: 0.16em;
  color: var(--nz-muted);
}

.look-card__product-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
}

.look-card__product {
  font-size: 12px;
  line-height: 1.7;
  color: var(--nz-ink-soft);
  border-bottom: 1px solid var(--nz-line);
  transition:
    color 0.3s var(--nz-ease),
    border-color 0.3s var(--nz-ease);
}

.look-card__product:hover {
  color: var(--nz-brown);
  border-color: var(--nz-brown);
}

@media (max-width: 1180px) {
  .look-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .look-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
}

@media (max-width: 600px) {
  .look-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (hover: none) {
  .look-card__nav {
    opacity: 1;
    visibility: visible;
  }
}
</style>
