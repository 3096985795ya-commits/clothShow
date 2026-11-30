<script setup>
import { computed, ref } from 'vue'
import { Search } from '@element-plus/icons-vue'

import SidebarBox from '@/components/SidebarBox.vue'
import ProductVisual from '@/components/ProductVisual.vue'
import { products } from '@/data/products'
import { formatDate, formatPrice } from '@/utils'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const productMap = new Map(products.map((item) => [item.id, item]))

/** 组装一条订单里的服装 */
function line(id, color, size, qty = 1) {
  const product = productMap.get(id)
  if (!product) return null
  const finalColor = color || product.colors?.[0] || '默认'
  const finalSize = size || product.sizes?.[1] || product.sizes?.[0] || '均码'
  return {
    key: `${id}-${finalColor}-${finalSize}`,
    id,
    product,
    color: finalColor,
    size: finalSize,
    qty,
    price: product.price,
  }
}

function order(orderNo, time, status, lines) {
  return {
    orderNo,
    time: new Date(time).getTime(),
    status,
    items: lines.filter(Boolean),
  }
}

/* 演示用历史订单（真实项目替换为接口数据） */
const orders = [
  order('NZ20260321001', '2026-03-21T14:32:00', '待发货', [
    line('nz-18', '雾紫', 'M', 1),
    line('nz-02', '墨棕', 'S', 1),
  ]),
  order('NZ20260318002', '2026-03-18T09:05:00', '已发货', [
    line('nz-15', '酒红', 'M', 1),
  ]),
  order('NZ20260227003', '2026-02-27T20:41:00', '已签收', [
    line('nz-01', '烟粉', 'S', 2),
    line('nz-05', '墨棕', 'M', 1),
  ]),
  order('NZ20260203004', '2026-02-03T11:18:00', '已签收', [
    line('nz-11', '雾灰', 'L', 1),
    line('nz-09', '米白', 'M', 1),
  ]),
  order('NZ20251209005', '2025-12-09T16:50:00', '已签收', [
    line('nz-07', '烟粉', 'M', 1),
  ]),
  order('NZ20251116006', '2025-11-16T10:12:00', '已签收', [
    line('nz-04', '藏青', 'L', 1),
    line('nz-12', '米白', 'M', 1),
    line('nz-08', '苔绿', 'S', 1),
  ]),
]

/* ================= 筛选 ================= */
const dateRange = ref([])
const keyword = ref('')

const hasFilter = computed(() => Boolean(dateRange.value?.length || keyword.value.trim()))

function startOfDay(value) {
  return new Date(`${value}T00:00:00`).getTime()
}

function endOfDay(value) {
  return new Date(`${value}T23:59:59`).getTime()
}

function formatDateTime(value) {
  const date = new Date(value)
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `${formatDate(date)} ${hh}:${mm}`
}

const dateShortcuts = [
  {
    text: '最近一周',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setDate(start.getDate() - 7)
      return [start, end]
    },
  },
  {
    text: '最近一月',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setMonth(start.getMonth() - 1)
      return [start, end]
    },
  },
  {
    text: '最近三月',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setMonth(start.getMonth() - 3)
      return [start, end]
    },
  },
  {
    text: '今年',
    value: () => {
      const end = new Date()
      const start = new Date(end.getFullYear(), 0, 1)
      return [start, end]
    },
  },
]

function matchItem(item, query) {
  if (!query) return true
  const { product } = item
  const haystack = [
    product.name,
    product.en,
    product.category,
    product.series,
    product.fabric,
    ...(product.colors || []),
    item.color,
    item.size,
  ]
    .join(' ')
    .toLowerCase()
  return haystack.includes(query)
}

/* 按订单号 + 下单时间倒序，搜索时只保留命中的服装 */
const filteredOrders = computed(() => {
  const [start, end] = dateRange.value || []
  const from = start ? startOfDay(start) : -Infinity
  const to = end ? endOfDay(end) : Infinity
  const query = keyword.value.trim().toLowerCase()

  return orders
    .filter((item) => item.time >= from && item.time <= to)
    .map((item) => {
      const orderMatched = query && item.orderNo.toLowerCase().includes(query)
      const items =
        query && !orderMatched
          ? item.items.filter((lineItem) => matchItem(lineItem, query))
          : item.items
      return { ...item, items }
    })
    .filter((item) => item.items.length)
    .sort((a, b) => b.time - a.time || b.orderNo.localeCompare(a.orderNo))
})

const filteredItemCount = computed(() =>
  filteredOrders.value.reduce((sum, item) => sum + orderQty(item), 0),
)

function orderQty(item) {
  return item.items.reduce((sum, lineItem) => sum + lineItem.qty, 0)
}

function orderAmount(item) {
  return item.items.reduce((sum, lineItem) => sum + lineItem.price * lineItem.qty, 0)
}

function statusTone(status) {
  if (status === '待发货') return 'pending'
  if (status === '已发货') return 'shipping'
  return 'done'
}

function resetFilters() {
  dateRange.value = []
  keyword.value = ''
}
</script>

<template>
  <SidebarBox
    v-model="visible"
    name="历史订单"
  >
    <div class="orders">
      <div class="orders__filters">
        <el-date-picker
          v-model="dateRange"
          class="orders__date"
          popper-class="nz-date-popper"
          type="daterange"
          value-format="YYYY-MM-DD"
          range-separator="至"
          start-placeholder="下单开始日期"
          end-placeholder="下单结束日期"
          :shortcuts="dateShortcuts"
          unlink-panels
        />

        <el-input
          v-model="keyword"
          class="orders__search"
          clearable
          :prefix-icon="Search"
          placeholder="搜索服装名称 / 品类 / 颜色 / 系列 / 订单号"
        />
      </div>

      <div class="orders__meta">
        <span>共 {{ filteredOrders.length }} 笔订单 · {{ filteredItemCount }} 件服装</span>
        <button v-if="hasFilter" type="button" class="orders__reset" @click="resetFilters">
          重置筛选
        </button>
      </div>

      <div v-if="filteredOrders.length" class="orders__list">
        <article v-for="item in filteredOrders" :key="item.orderNo" class="order">
          <header class="order__head">
            <span class="order__no">订单号 {{ item.orderNo }}</span>
            <span class="order__status" :class="`order__status--${statusTone(item.status)}`">
              {{ item.status }}
            </span>
          </header>
          <p class="order__time">下单时间 {{ formatDateTime(item.time) }}</p>

          <ul class="order__items">
            <li v-for="lineItem in item.items" :key="lineItem.key" class="order-item">
              <router-link :to="`/products/${lineItem.id}`" class="order-item__media">
                <ProductVisual
                  :image="lineItem.product.images?.[0] || lineItem.product.image"
                  :tone="lineItem.product.tone"
                  :variant="lineItem.product.visual"
                  ratio="3 / 4"
                />
              </router-link>

              <div class="order-item__body">
                <p class="order-item__series">
                  {{ lineItem.product.series }}系列 · {{ lineItem.product.category }}
                </p>
                <router-link :to="`/products/${lineItem.id}`" class="order-item__name">
                  {{ lineItem.product.name }}
                </router-link>
                <p class="order-item__spec">
                  {{ lineItem.color }} · {{ lineItem.size }} · ×{{ lineItem.qty }}
                </p>
              </div>

              <div class="order-item__price">
                <strong>{{ formatPrice(lineItem.price * lineItem.qty) }}</strong>
                <span>{{ formatPrice(lineItem.price) }} / 件</span>
              </div>
            </li>
          </ul>

          <footer class="order__foot">
            <span>共 {{ orderQty(item) }} 件</span>
            <span class="order__amount">
              实付 <strong>{{ formatPrice(orderAmount(item)) }}</strong>
            </span>
          </footer>
        </article>
      </div>

      <p v-else class="orders__empty">没有符合条件的订单，换个关键词或时间范围试试。</p>
    </div>
  </SidebarBox>
</template>

<style scoped>
.orders {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 筛选 */
.orders__filters {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.orders__date {
  width: 100% !important;
}

.orders__filters :deep(.el-date-editor) {
  width: 100%;
}

.orders__filters :deep(.el-date-editor .el-range-input) {
  flex: 1;
}

/* 输入框悬浮 / 聚焦时样式保持不变 */
.orders__filters :deep(.el-input__wrapper),
.orders__filters :deep(.el-input__wrapper:hover),
.orders__filters :deep(.el-input__wrapper.is-focus) {
  background: #fff;
  box-shadow: 0 0 0 1px var(--nz-line) inset;
}

.orders__filters :deep(.el-range-editor),
.orders__filters :deep(.el-range-editor:hover),
.orders__filters :deep(.el-range-editor.is-active) {
  background: #fff;
  box-shadow: 0 0 0 1px var(--nz-line) inset;
}

.orders__filters :deep(.el-range-editor .el-range-input::placeholder) {
  color: var(--el-text-color-placeholder);
}

.orders__filters :deep(.el-range-editor .el-range-separator) {
  color: var(--nz-muted);
}

.orders__search {
  width: 100%;
}

.orders__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 11.5px;
  letter-spacing: 0.06em;
  color: var(--nz-muted);
}

.orders__reset {
  padding: 0;
  border: 0;
  background: none;
  font-size: 11.5px;
  letter-spacing: 0.06em;
  color: var(--nz-brown);
  cursor: pointer;
}

/* 订单列表 */
.orders__list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.order {
  padding: 14px 16px 12px;
  border: 1px solid var(--nz-line);
  background: rgba(255, 255, 255, 0.72);
}

.order__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.order__no {
  font-size: 12px;
  letter-spacing: 0.08em;
  color: var(--nz-ink);
}

.order__status {
  flex: none;
  padding: 2px 9px;
  border: 1px solid rgba(178, 146, 124, 0.5);
  border-radius: 999px;
  font-size: 10px;
  letter-spacing: 0.1em;
  color: #8a6753;
}

.order__status--pending {
  border-color: rgba(163, 130, 108, 0.55);
  background: #f6ece0;
  color: #7a5f4b;
}

.order__status--shipping {
  border-color: rgba(110, 122, 104, 0.45);
  background: #eef1ea;
  color: #5f6b57;
}

.order__status--done {
  border-color: rgba(74, 59, 50, 0.2);
  background: transparent;
  color: var(--nz-muted);
}

.order__time {
  margin-top: 4px;
  font-size: 11px;
  letter-spacing: 0.04em;
  color: var(--nz-muted);
}

.order__items {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 12px;
}

.order-item {
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  padding-top: 10px;
  border-top: 1px dashed rgba(74, 59, 50, 0.12);
}

.order-item:first-child {
  padding-top: 0;
  border-top: 0;
}

.order-item__media {
  display: block;
  border: 1px solid rgba(193, 166, 146, 0.35);
  background: var(--nz-cream);
}

.order-item__body {
  min-width: 0;
}

.order-item__series {
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--nz-muted);
}

.order-item__name {
  font-size: 13px;
  letter-spacing: 0.04em;
  color: var(--nz-ink);
}

.order-item__spec {
  margin-top: 2px;
  font-size: 11px;
  color: var(--nz-muted);
}

.order-item__price {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  text-align: right;
}

.order-item__price strong {
  font-size: 13px;
  font-weight: 400;
  color: var(--nz-brown);
}

.order-item__price span {
  font-size: 10px;
  letter-spacing: 0.02em;
  color: var(--nz-muted);
}

.order__foot {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--nz-line);
  font-size: 11px;
  letter-spacing: 0.04em;
  color: var(--nz-muted);
}

.order__amount strong {
  margin-left: 4px;
  font-size: 14px;
  font-weight: 400;
  color: var(--nz-ink);
}

.orders__empty {
  padding: 48px 0;
  text-align: center;
  font-size: 12.5px;
  letter-spacing: 0.04em;
  color: var(--nz-muted);
}
</style>
