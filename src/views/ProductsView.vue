<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Filter } from '@element-plus/icons-vue'

import clothFilter from '@/components/clothFilter.vue'
import ProductCard from '@/components/ProductCard.vue'
import {
  products,
  categories,
  priceBounds,
  newArrivalIds,
  hotProductIds,
} from '@/data/products'

const route = useRoute()

// 左侧筛选面板默认收起
const panelOpen = ref(false)
const filterRef = ref()

const productSortMap = {
  hot: 'sales-desc',
  new: 'newest',
  'sales-asc': 'sales-asc',
  'sales-desc': 'sales-desc',
  oldest: 'oldest',
  newest: 'newest',
  'price-asc': 'price-asc',
  'price-desc': 'price-desc',
}

const defaultFilters = () => ({
  keyword: '',
  category: '全部',
  fits: [],
  colors: [],
  fabrics: [],
  priceMin: null,
  priceMax: null,
  onlyNew: false,
  sort: 'sales-desc',
})

const filterSeed = ref(defaultFilters())
const filters = ref(defaultFilters())

function handleFilterChange(value) {
  filters.value = value
}

function syncFromQuery(query = {}) {
  // 从其他页面跳转过来时先重置筛选，再按 query 应用
  const seed = defaultFilters()
  if (typeof query.q === 'string') seed.keyword = query.q
  if (typeof query.category === 'string' && categories.includes(query.category)) {
    seed.category = query.category
  }
  if (typeof query.sort === 'string' && productSortMap[query.sort]) {
    seed.sort = productSortMap[query.sort]
  }
  if (query.onlyNew === '1' || query.onlyNew === 'true') {
    seed.onlyNew = true
  }
  filterSeed.value = seed
  filters.value = { ...seed }
}

onMounted(() => syncFromQuery(route.query))
watch(
  () => route.query,
  (query) => syncFromQuery(query),
)

// 服装页展示：全部新品 + 热门
const showcaseProducts = computed(() => {
  const map = new Map(products.map((item) => [item.id, item]))
  return [...newArrivalIds, ...hotProductIds].map((id) => map.get(id)).filter(Boolean)
})

const filtered = computed(() => {
  const f = filters.value
  const q = f.keyword.trim().toLowerCase()
  const minPrice = f.priceMin ?? priceBounds[0]
  const maxPrice = f.priceMax ?? priceBounds[1]

  const list = showcaseProducts.value.filter((item) => {
    if (f.category !== '全部' && item.category !== f.category) return false
    if (f.fits.length && !f.fits.includes(item.fit)) return false

    if (q) {
      const haystack = [
        item.name,
        item.en,
        item.series,
        item.fabric,
        item.category,
        item.intro,
        item.story,
      ]
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(q)) return false
    }

    if (f.fabrics.length && !f.fabrics.includes(item.fabric)) return false
    if (f.colors.length && !item.colors.some((c) => f.colors.includes(c))) {
      return false
    }
    if (f.onlyNew && !item.isNew) return false
    if (item.price < minPrice || item.price > maxPrice) return false

    return true
  })

  switch (f.sort) {
    case 'new':
    case 'newest':
      return [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    case 'oldest':
      return [...list].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    case 'hot':
    case 'sales-desc':
      return [...list].sort((a, b) => b.sales - a.sales)
    case 'sales-asc':
      return [...list].sort((a, b) => a.sales - b.sales)
    case 'price-asc':
      return [...list].sort((a, b) => a.price - b.price)
    case 'price-desc':
      return [...list].sort((a, b) => b.price - a.price)
    default:
      return list
  }
})

const total = computed(() => filtered.value.length)

// 让首屏第一行图片正好占满剩余高度
const gridEl = ref(null)
const rowH = ref(0)

function measureRow() {
  const el = gridEl.value
  if (!el || window.innerWidth <= 960) {
    rowH.value = 0
    return
  }
  const top = el.getBoundingClientRect().top + window.scrollY
  const h = Math.floor(window.innerHeight - top)
  rowH.value = h > 280 ? h : 280
}

onMounted(() => {
  nextTick(measureRow)
  window.addEventListener('resize', measureRow)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', measureRow)
})

watch(filtered, async () => {
  await nextTick()
  measureRow()
})
</script>

<template>
  <div class="products">
    <div class="products__container">
      <div class="layout" :class="{ 'layout--collapsed': !panelOpen }">
        <clothFilter
          ref="filterRef"
          :initial="filterSeed"
          @change="handleFilterChange"
        />

        <!-- 右侧：商品展示 -->
        <div class="main">
          <div class="main__head">
            <div class="main__tools">
              <button
                class="main__icon main__switch"
                :class="{ 'main__switch--on': panelOpen }"
                :aria-label="panelOpen ? '收起筛选' : '展开筛选'"
                @click="panelOpen = !panelOpen"
              >
                <el-icon :size="17"><Filter /></el-icon>
              </button>

            </div>

            <p class="main__count">
              共 <strong>{{ total }}</strong> 件商品
              <span v-if="filters.keyword" class="main__sub">· 关键词「{{ filters.keyword }}」</span>
              <span v-else-if="filters.category !== '全部'" class="main__sub">· {{ filters.category }}</span>
            </p>
          </div>

          <div class="grid-stage">
            <div
              v-if="filtered.length"
              ref="gridEl"
              class="grid"
              :style="rowH ? { '--row-h': `${rowH}px` } : null"
            >
              <ProductCard
                v-for="item in filtered"
                :key="item.id"
                :product="item"
                :images="item.images"
                :show-quick-add="false"
                minimal
              />
            </div>

            <div v-else class="empty">
              <el-empty description="没有找到符合条件的衣服">
                <button class="nz-btn nz-btn--ghost nz-btn--sm" @click="filterRef?.reset()">
                  清除筛选条件
                </button>
              </el-empty>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.products {
  padding: calc(var(--nz-header-h) + clamp(16px, 2.2vw, 28px)) 0 0;
}

.products__container {
  width: min(1480px, 96vw);
  margin-inline: auto;
}

.layout {
  display: grid;
  grid-template-columns: 264px minmax(0, 1fr);
  gap: clamp(24px, 3vw, 44px);
  align-items: start;
}

.layout--collapsed {
  grid-template-columns: minmax(0, 1fr);
}

.layout--collapsed .panel {
  display: none;
}

/* ================= 右侧商品展示 ================= */
.main {
  min-width: 0;
}

.main__head {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr) 76px;
  align-items: center;
  padding-bottom: 8px;
  margin-bottom: 10px;
}

.main__tools {
  grid-column: 1;
  display: flex;
  align-items: center;
  gap: 4px;
}

.main__count {
  grid-column: 2;
  text-align: center;
  font-size: 13px;
  letter-spacing: 0.08em;
  color: var(--nz-muted);
}

.main__count strong {
  font-size: 15px;
  font-weight: 500;
  color: var(--nz-ink);
}

.main__sub {
  font-size: 11.5px;
  color: var(--nz-muted);
}

.main__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 0;
  background: none;
  color: var(--nz-ink-soft);
}

.main__switch--on {
  color: var(--nz-brown);
}

.grid-stage {
  min-width: 0;
}

.grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-auto-rows: var(--row-h, auto);
  gap: clamp(16px, 1.8vw, 26px);
}

.grid :deep(.card) {
  height: var(--row-h, auto);
}

.grid :deep(.card__media) {
  flex: 1;
  min-height: 0;
}

.grid :deep(.card__media .visual) {
  height: 100%;
  aspect-ratio: auto !important;
}

.empty {
  padding: clamp(40px, 8vw, 90px) 0;
}

/* ================= 响应式 ================= */
@media (max-width: 1200px) {
  .grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 960px) {
  .layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }

  .panel {
    position: static;
    max-height: none;
    margin-bottom: 16px;
    overflow: visible;
  }

  .panel__body {
    overflow: visible;
  }

  .grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-auto-rows: auto;
  }

  .grid :deep(.card) {
    height: auto;
  }

  .grid :deep(.card__media) {
    flex: 0 0 auto;
  }

  .grid :deep(.card__media .visual) {
    aspect-ratio: 3 / 4 !important;
  }
}

@media (max-width: 760px) {
  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }
}

/* 屏幕较矮时，面板跟随页面滚动，保证所有筛选项都能看到 */
@media (min-width: 961px) and (max-height: 800px) {
  .panel {
    position: static;
    max-height: none;
    overflow: visible;
  }

  .panel__body {
    overflow: visible;
  }
}

@media (max-width: 400px) {
  .main__head {
    grid-template-columns: 64px minmax(0, 1fr) 64px;
  }

  .main__icon {
    width: 30px;
    height: 30px;
  }
}
</style>

