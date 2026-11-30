<script setup>
import { computed, ref, watch } from 'vue'
import { Search } from '@element-plus/icons-vue'

import { categories, colorList, fabricList, priceBounds } from '@/data/products'

const props = defineProps({
  initial: { type: Object, default: null },
  placeholder: { type: String, default: '搜索款式或系列' },
  sortOptions: {
    type: Array,
    default: () => [
      { label: '销量', asc: 'sales-asc', desc: 'sales-desc' },
      { label: '上新时间', asc: 'oldest', desc: 'newest' },
      { label: '价格', asc: 'price-asc', desc: 'price-desc' },
    ],
  },
  defaultSort: { type: String, default: 'sales-desc' },
})

const emit = defineEmits(['change'])

const fitList = ['H型', 'A型', 'X型', 'O型']

const keyword = ref('')
const category = ref('全部')
const selectedFits = ref([])
const selectedColors = ref([])
const selectedFabrics = ref([])
const priceMin = ref(null)
const priceMax = ref(null)
// 重置时强制重建价格输入框，避免组件内部输入态残留
const priceKey = ref(0)
const onlyNew = ref(false)
const sort = ref(props.defaultSort)

function sortValues() {
  return props.sortOptions.flatMap((item) => [item.asc, item.desc]).filter(Boolean)
}

function fallbackSort() {
  return props.sortOptions[0]?.desc || props.sortOptions[0]?.asc || 'sales-desc'
}

function validSort() {
  const values = sortValues()
  return values.includes(props.defaultSort) ? props.defaultSort : fallbackSort()
}

function selectSort(item) {
  sort.value = sortAsc.value ? item.asc : item.desc
}

function setSortDirection(direction) {
  const item = currentSortItem.value || props.sortOptions[0]
  if (!item) return
  sort.value = direction === 'asc' ? item.asc : item.desc
}

const currentSortItem = computed(
  () => props.sortOptions.find((item) => sort.value === item.asc || sort.value === item.desc),
)

const sortAsc = computed(() => {
  const item = currentSortItem.value
  return !!item && sort.value === item.asc
})

function sortActive(item) {
  return sort.value === item.asc || sort.value === item.desc
}

function toggleValue(list, value) {
  const index = list.indexOf(value)
  if (index > -1) list.splice(index, 1)
  else list.push(value)
}

function currentFilters() {
  return {
    keyword: keyword.value,
    category: category.value,
    fits: [...selectedFits.value],
    colors: [...selectedColors.value],
    fabrics: [...selectedFabrics.value],
    priceMin: priceMin.value,
    priceMax: priceMax.value,
    onlyNew: onlyNew.value,
    sort: sort.value,
  }
}

function applyInitial(value) {
  const source = value || {}
  const values = sortValues()

  keyword.value = typeof source.keyword === 'string' ? source.keyword : ''
  category.value = categories.includes(source.category) ? source.category : '全部'
  selectedFits.value = Array.isArray(source.fits) ? [...source.fits] : []
  selectedColors.value = Array.isArray(source.colors) ? [...source.colors] : []
  selectedFabrics.value = Array.isArray(source.fabrics) ? [...source.fabrics] : []
  priceMin.value = typeof source.priceMin === 'number' ? source.priceMin : null
  priceMax.value = typeof source.priceMax === 'number' ? source.priceMax : null
  onlyNew.value = !!source.onlyNew
  sort.value = values.includes(source.sort) ? source.sort : validSort()
}

watch(() => props.initial, applyInitial, { immediate: true, deep: true })

watch(
  [keyword, category, selectedFits, selectedColors, selectedFabrics, priceMin, priceMax, onlyNew, sort],
  () => emit('change', currentFilters()),
  { deep: true },
)

function resetFilters() {
  keyword.value = ''
  category.value = '全部'
  selectedFits.value = []
  selectedColors.value = []
  selectedFabrics.value = []
  priceMin.value = null
  priceMax.value = null
  priceKey.value += 1
  onlyNew.value = false
  sort.value = validSort()
}

defineExpose({ reset: resetFilters })
</script>

<template>
  <aside class="panel">
    <div class="panel__body">
      <div class="filter__head">
        <span class="filter__title">筛选</span>
        <button type="button" class="filter__reset" @click="resetFilters">重置</button>
      </div>

      <div class="group group--search">
        <div class="search-row">
          <el-input
            v-model="keyword"
            class="panel__search"
            :placeholder="placeholder"
            :prefix-icon="Search"
            clearable
          />
          <el-checkbox v-model="onlyNew" class="search-new">新品</el-checkbox>
        </div>
      </div>

      <section class="group">
        <h4 class="group__title">品类</h4>
        <div class="chips">
          <button
            v-for="item in categories"
            :key="item"
            class="chip"
            :class="{ 'chip--on': category === item }"
            @click="category = item"
          >
            {{ item }}
          </button>
        </div>
      </section>

      <section class="group">
        <h4 class="group__title">版型</h4>
        <div class="chips">
          <button
            v-for="item in fitList"
            :key="item"
            class="chip"
            :class="{ 'chip--on': selectedFits.includes(item) }"
            @click="toggleValue(selectedFits, item)"
          >
            {{ item }}
          </button>
        </div>
      </section>

      <section class="group">
        <h4 class="group__title">颜色</h4>
        <div class="chips">
          <button
            v-for="item in colorList"
            :key="item"
            class="chip"
            :class="{ 'chip--on': selectedColors.includes(item) }"
            @click="toggleValue(selectedColors, item)"
          >
            {{ item }}
          </button>
        </div>
      </section>

      <section class="group">
        <h4 class="group__title">面料</h4>
        <div class="chips">
          <button
            v-for="item in fabricList"
            :key="item"
            class="chip"
            :class="{ 'chip--on': selectedFabrics.includes(item) }"
            @click="toggleValue(selectedFabrics, item)"
          >
            {{ item }}
          </button>
        </div>
      </section>

      <section class="group">
        <h4 class="group__title">价格</h4>
        <div class="price-range">
          <el-input-number
            :key="`min-${priceKey}`"
            v-model="priceMin"
            class="price-range__input"
            :min="priceBounds[0]"
            :max="priceBounds[1]"
            :step="100"
            :controls="false"
            placeholder="最低"
          />
          <span class="price-range__sep">至</span>
          <el-input-number
            :key="`max-${priceKey}`"
            v-model="priceMax"
            class="price-range__input"
            :min="priceBounds[0]"
            :max="priceBounds[1]"
            :step="100"
            :controls="false"
            placeholder="最高"
          />
        </div>
      </section>

      <section class="group group--last">
        <div class="group__title sort-head">
          <span>排序</span>
          <span class="sort-dirs">
            <button
              type="button"
              class="sort-dir sort-dir--asc"
              :class="{ 'is-on': sortAsc }"
              aria-label="升序"
              @click="setSortDirection('asc')"
            ></button>
            <button
              type="button"
              class="sort-dir sort-dir--desc"
              :class="{ 'is-on': !sortAsc }"
              aria-label="降序"
              @click="setSortDirection('desc')"
            ></button>
          </span>
        </div>
        <div class="chips">
          <button
            v-for="item in sortOptions"
            :key="item.label"
            class="chip"
            :class="{ 'chip--on': sortActive(item) }"
            @click="selectSort(item)"
          >
            {{ item.label }}
          </button>
        </div>
      </section>
    </div>
  </aside>
</template>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  position: sticky;
  top: calc(var(--nz-header-h) + 24px);
  align-self: start;
  width: 100%;
  max-height: calc(100vh - var(--nz-header-h) - 24px);
  border: 1px solid var(--nz-line);
  background: rgba(255, 255, 255, 0.5);
  overflow: hidden;
}

.panel__body {
  flex: 1 1 auto;
  min-height: 0;
  padding: 4px 14px 10px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #d8cec2 transparent;
}

.panel__body::-webkit-scrollbar {
  width: 6px;
}

.panel__body::-webkit-scrollbar-track {
  background: transparent;
}

.panel__body::-webkit-scrollbar-thumb {
  background: #d8cec2;
  border: 0;
  border-radius: 999px;
}

.filter__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 0 2px;
  border-bottom: 1px solid var(--nz-line);
}

.filter__title {
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--nz-muted);
}

.filter__reset {
  padding: 0;
  border: 0;
  background: none;
  color: var(--nz-brown);
  font-size: 11px;
  letter-spacing: 0.08em;
  cursor: pointer;
}

.filter__reset:hover,
.filter__reset:focus,
.filter__reset:active {
  color: var(--nz-brown);
}

.group {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr);
  column-gap: 8px;
  align-items: start;
  padding: 12px 0;
  border-bottom: 1px solid var(--nz-line);
}

.group--search {
  display: block;
  padding: 12px 0;
}

.search-row {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  min-width: 0;
}

.search-row .panel__search {
  flex: 1;
  min-width: 0;
}

.search-new {
  flex: none;
  align-self: flex-end;
  height: auto;
}

.search-new :deep(.el-checkbox) {
  height: auto;
  align-items: flex-end;
}

.search-new :deep(.el-checkbox__label) {
  padding-left: 6px;
  color: var(--nz-muted);
  font-size: 11px;
  line-height: 1.4;
  letter-spacing: 0.04em;
}

.search-new :deep(.el-checkbox__inner) {
  width: 14px;
  height: 14px;
  border-color: #c9bdae;
  border-radius: 2px;
}

.panel__search :deep(.el-input__wrapper) {
  padding: 4px 10px;
  background: #fff;
}

.panel__search :deep(.el-input__inner) {
  height: 20px;
  font-size: 12px;
  line-height: 20px;
  letter-spacing: 0.04em;
}

.group--last {
  border-bottom: 0;
}

.group__title {
  padding-top: 5px;
  margin: 0;
  font-size: 11px;
  font-weight: 400;
  line-height: 1.5;
  letter-spacing: 0.1em;
  color: var(--nz-muted);
}

.panel__search :deep(.el-input__wrapper:hover),
.panel__search :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px var(--nz-line) inset;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.sort-head {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.sort-dirs {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.sort-dir {
  position: relative;
  width: 7px;
  height: 5px;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}

.sort-dir::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  border-right: 3px solid transparent;
  border-left: 3px solid transparent;
  transform: translate(-50%, -50%);
}

.sort-dir--asc::before {
  border-bottom: 4px solid var(--nz-muted);
}

.sort-dir--desc::before {
  border-top: 4px solid var(--nz-muted);
}

.sort-dir--asc.is-on::before {
  border-bottom-color: var(--nz-brown);
}

.sort-dir--desc.is-on::before {
  border-top-color: var(--nz-brown);
}

.chip {
  display: inline-flex;
  align-items: baseline;
  gap: 3px;
  padding: 3px 9px;
  border: 1px solid var(--nz-line);
  background: transparent;
  font-size: 11.5px;
  line-height: 1.6;
  letter-spacing: 0.02em;
  color: var(--nz-ink-soft);
}

.chip--on {
  background: var(--nz-brown);
  border-color: var(--nz-brown);
  color: #fff;
}

.price-range {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.price-range__input {
  flex: 1;
  width: 100%;
  min-width: 0;
}

.price-range__input :deep(.el-input__wrapper) {
  padding: 4px 6px;
  background: #fff;
}

.price-range__input :deep(.el-input__wrapper:hover),
.price-range__input :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px var(--nz-line) inset;
}

.price-range__input :deep(.el-input__inner) {
  height: 22px;
  font-size: 11.5px;
  text-align: center;
}

.price-range__sep {
  flex: 0 0 auto;
  font-size: 10.5px;
  color: var(--nz-muted);
}

@media (max-width: 900px) {
  .panel {
    position: static;
    max-height: none;
  }
}
</style>
