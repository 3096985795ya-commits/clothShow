<script setup>
import { computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete } from '@element-plus/icons-vue'

import SidebarBox from '@/components/SidebarBox.vue'
import ProductVisual from '@/components/ProductVisual.vue'
import { products } from '@/data/products'
import { HISTORY_RETENTION_OPTIONS, useHistoryStore } from '@/stores/history'
import { formatDateTime, formatPrice } from '@/utils'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const history = useHistoryStore()

const retention = computed({
  get: () => history.retentionDays,
  set: (value) => history.setRetentionDays(value),
})

const productMap = new Map(products.map((item) => [item.id, item]))

function imageOf(item) {
  return item.image || productMap.get(item.id)?.images?.[0] || productMap.get(item.id)?.image || ''
}

function clearHistory() {
  ElMessageBox.confirm('清空全部浏览记录？', '浏览记录', {
    confirmButtonText: '清空',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      history.clear()
      ElMessage({ message: '已清空浏览记录', duration: 1500 })
    })
    .catch(() => {})
}
</script>

<template>
  <SidebarBox v-model="visible" name="浏览记录">
    <div class="history">
      <div class="history__meta">
        <span>最近看过 {{ history.count }} 件</span>
        <div class="history__tools">
          <span class="history__keep">保留</span>
          <el-select
            v-model="retention"
            size="small"
            class="history__days"
            popper-class="postcard-select-popper"
          >
            <el-option
              v-for="option in HISTORY_RETENTION_OPTIONS"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
          <button
            v-if="history.items.length"
            type="button"
            class="history__clear"
            @click="clearHistory"
          >
            清空记录
          </button>
        </div>
      </div>

      <ul v-if="history.items.length" class="history__list">
        <li v-for="item in history.items" :key="item.id" class="history-item">
          <router-link
            :to="`/products/${item.id}`"
            class="history-item__media"
            @click="visible = false"
          >
            <ProductVisual
              :image="imageOf(item)"
              :tone="item.tone"
              :variant="item.visual"
              ratio="3 / 4"
            />
          </router-link>

          <div class="history-item__body">
            <p class="history-item__series">{{ item.series }}系列 · {{ item.category }}</p>
            <router-link
              :to="`/products/${item.id}`"
              class="history-item__name"
              @click="visible = false"
            >
              {{ item.name }}
            </router-link>
            <p class="history-item__price">{{ formatPrice(item.price) }}</p>
            <p class="history-item__time">浏览于 {{ formatDateTime(item.viewedAt) }}</p>
          </div>

          <button
            type="button"
            class="history-item__remove"
            aria-label="移除"
            @click="history.remove(item.id)"
          >
            <el-icon><Delete /></el-icon>
          </button>
        </li>
      </ul>

      <p v-else class="history__empty">还没有浏览记录，去逛逛这一季的衣服吧。</p>
    </div>
  </SidebarBox>
</template>

<style scoped>
.history {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.history__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--nz-line);
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--nz-muted);
}

.history__tools {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.history__keep {
  font-size: 11px;
  letter-spacing: 0.06em;
  color: var(--nz-muted);
}

.history__days {
  width: 88px;
}

.history__days :deep(.el-select__wrapper) {
  min-height: 26px;
  padding: 0 8px;
  border-radius: 6px;
  background: #fff;
  box-shadow: 0 0 0 1px var(--nz-line) inset;
  font-size: 11.5px;
}

.history__days :deep(.el-select__wrapper:hover),
.history__days :deep(.el-select__wrapper.is-focused) {
  background: #fff;
  box-shadow: 0 0 0 1px var(--nz-line) inset;
}

.history__days :deep(.el-select__placeholder) {
  color: var(--nz-ink-soft);
}

.history__clear {
  padding: 0;
  border: 0;
  background: none;
  font-size: 11px;
  letter-spacing: 0.06em;
  color: var(--nz-muted);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.history__clear:hover {
  color: var(--nz-brown);
}

.history__list {
  display: flex;
  flex-direction: column;
}

.history-item {
  display: grid;
  grid-template-columns: 74px minmax(0, 1fr) auto;
  gap: 14px;
  align-items: start;
  padding: 16px 0;
  border-bottom: 1px solid var(--nz-line);
}

.history-item__media {
  display: block;
  border: 1px solid rgba(193, 166, 146, 0.35);
  background: var(--nz-cream);
}

.history-item__body {
  min-width: 0;
}

.history-item__series {
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--nz-muted);
}

.history-item__name {
  display: inline-block;
  margin-top: 2px;
  font-size: 13.5px;
  letter-spacing: 0.04em;
  color: var(--nz-ink);
}

.history-item__name:hover {
  color: var(--nz-brown);
}

.history-item__price {
  margin-top: 4px;
  font-size: 12.5px;
  color: var(--nz-brown);
}

.history-item__time {
  margin-top: 2px;
  font-size: 11px;
  letter-spacing: 0.04em;
  color: var(--nz-muted);
}

.history-item__remove {
  flex: none;
  padding: 2px;
  border: 0;
  background: none;
  color: var(--nz-muted);
  cursor: pointer;
  transition: color 0.25s var(--nz-ease);
}

.history-item__remove:hover {
  color: var(--nz-brown);
}

.history__empty {
  padding: 48px 0;
  text-align: center;
  font-size: 12.5px;
  letter-spacing: 0.04em;
  color: var(--nz-muted);
}
</style>
