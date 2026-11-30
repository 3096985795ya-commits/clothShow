<script setup>
import { computed, nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Camera, Filter, Plus, Promotion } from '@element-plus/icons-vue'

import ActiveBox from '@/components/activeBox.vue'
import WardrobeWall from '@/components/WardrobeWall.vue'
import clothFilter from '@/components/clothFilter.vue'
import { activity, lookWall } from '@/data/brand'
import { products, priceBounds } from '@/data/products'
import { useSubmissionStore } from '@/stores/submissions'
import { useUserStore } from '@/stores/user'
import { useWardrobeFormStore } from '@/stores/wardrobeForm'

const submissions = useSubmissionStore()
const user = useUserStore()
const router = useRouter()
const draft = useWardrobeFormStore()

const MAX_PHOTOS = 6

const formRef = ref()
const itemsSelectRef = ref()
const form = draft.form
const { editingId } = storeToRefs(draft)

const rules = {
  items: [
    {
      required: true,
      type: 'array',
      min: 1,
      message: '请选择你穿着的南枝商品',
      trigger: 'change',
    },
  ],
}

const wardrobeProductIds = ['nz-18', 'nz-15', 'nz-02', 'nz-05', 'nz-11', 'nz-09']

const wardrobeProducts = computed(() =>
  wardrobeProductIds
    .map((id) => products.find((item) => item.id === id))
    .filter(Boolean),
)

const productOptions = computed(() =>
  wardrobeProducts.value.map((item) => ({ label: item.name, value: item.id })),
)

const onlyMine = ref(false)

const myLooks = computed(() =>
  submissions.outfits.map((item) => ({
    id: item.id,
    name: item.author || '我',
    quote: item.story || '分享一套南枝穿搭。',
    likes: item.likes ?? 0,
    items: item.items || [],
    images: item.photoUrls || [],
    allowPublic: !!item.allowPublic,
    createdAt: item.createdAt,
  })),
)

const publicLooks = computed(() =>
  [
    ...lookWall.map((look) => ({ ...look, allowPublic: true })),
    ...myLooks.value.filter((look) => look.allowPublic),
  ].sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0)),
)

const mineLooks = computed(() =>
  [...myLooks.value].sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0)),
)

const productMap = new Map(products.map((item) => [item.id, item]))

function wallProducts(look) {
  return (look.items || []).map((id) => productMap.get(id)).filter(Boolean)
}

const wallSortOptions = [
  { label: '点赞数', asc: 'likes-asc', desc: 'likes-desc' },
  { label: '发布时间', asc: 'oldest', desc: 'newest' },
]

const wallFilterDefaults = () => ({
  keyword: '',
  category: '全部',
  fits: [],
  colors: [],
  fabrics: [],
  priceMin: null,
  priceMax: null,
  onlyNew: false,
  sort: 'likes-desc',
})

const wallFilters = ref(wallFilterDefaults())
const wallFilterOpen = ref(false)

function handleWallFilterChange(value) {
  wallFilters.value = value
  // 筛选后作品数量变少时页面高度会缩短，浏览器会把滚动条夹到页面底部；
  // 这里主动回到本期衣橱顶部，避免看起来像“自动触底”。
  nextTick(() => {
    const wall = document.getElementById('wall')
    if (!wall) return
    const headerH = document.querySelector('.header')?.getBoundingClientRect().height || 76
    const wallTop = wall.getBoundingClientRect().top + window.scrollY
    const target = Math.max(wallTop - headerH, 0)
    if (window.scrollY > target) {
      window.scrollTo({ top: target, behavior: 'smooth' })
    }
  })
}

const wallBaseLooks = computed(() => (onlyMine.value ? mineLooks.value : publicLooks.value))

const wallLooks = computed(() => {
  const f = wallFilters.value
  const q = f.keyword.trim().toLowerCase()
  const minPrice = f.priceMin ?? priceBounds[0]
  const maxPrice = f.priceMax ?? priceBounds[1]

  const list = wallBaseLooks.value.filter((look) => {
    const items = wallProducts(look)

    if (f.category !== '全部' && !items.some((item) => item.category === f.category)) {
      return false
    }
    if (f.fits.length && !items.some((item) => f.fits.includes(item.fit))) return false
    if (
      f.colors.length &&
      !items.some((item) => (item.colors || []).some((color) => f.colors.includes(color)))
    ) {
      return false
    }
    if (f.fabrics.length && !items.some((item) => f.fabrics.includes(item.fabric))) {
      return false
    }
    if (!items.some((item) => item.price >= minPrice && item.price <= maxPrice)) {
      return false
    }
    if (f.onlyNew && !items.some((item) => item.isNew)) return false

    if (q) {
      const haystack = [
        look.name,
        look.quote,
        ...items.flatMap((item) => [
          item.name,
          item.en,
          item.series,
          item.fabric,
          item.category,
          item.intro,
        ]),
      ]
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(q)) return false
    }

    return true
  })

  if (f.sort === 'newest') {
    return [...list].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
  }
  if (f.sort === 'oldest') {
    return [...list].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0))
  }
  if (f.sort === 'likes-asc') {
    return [...list].sort((a, b) => (a.likes ?? 0) - (b.likes ?? 0))
  }
  return [...list].sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0))
})

function handleFiles(event) {
  const files = Array.from(event.target.files || [])
  const images = files.filter((file) => file.type.startsWith('image/'))
  const remaining = MAX_PHOTOS - form.photos.length

  if (remaining <= 0) {
    ElMessage({ message: `最多上传 ${MAX_PHOTOS} 张照片`, type: 'warning' })
    event.target.value = ''
    return
  }

  if (images.length > remaining) {
    ElMessage({ message: `最多上传 ${MAX_PHOTOS} 张照片，已保留前 ${remaining} 张`, type: 'warning' })
  }

  images.slice(0, remaining).forEach((file) => {
    form.photos.push({ name: file.name, url: URL.createObjectURL(file) })
  })

  if (images.length < files.length) {
    ElMessage({ message: '已忽略非图片文件', type: 'warning' })
  }
  event.target.value = ''
}

function removePhoto(index) {
  const photo = form.photos[index]
  if (photo?.url) URL.revokeObjectURL(photo.url)
  form.photos.splice(index, 1)
}

function resetForm() {
  draft.resetForm()
  formRef.value?.clearValidate()
}

async function submit() {
  if (!user.isLogin) {
    ElMessage({ message: '请先登录后再提交投稿', type: 'warning' })
    router.push({ path: '/mine', query: { redirect: '/wardrobe' } })
    return
  }

  if (!form.photos.length) {
    ElMessage({ message: '请至少上传 1 张穿搭照片', type: 'warning' })
    return
  }

  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  const payload = {
    story: form.story.trim(),
    items: form.items,
    otherItems: '',
    feeling: '',
    allowPublic: form.allowPublic,
    photos: form.photos.map((photo) => photo.name),
    photoUrls: form.photos.map((photo) => photo.url),
    author: user.isLogin ? user.profile?.nickname : '南枝访客',
  }

  if (editingId.value) {
    submissions.updateOutfit(editingId.value, payload)
    ElMessage({ message: '修改已保存', type: 'success', duration: 2200 })
  } else {
    submissions.addOutfit(payload)
    ElMessage({
      message: '投稿已收到，感谢你分享自己的穿法。',
      type: 'success',
      duration: 2600,
    })
  }

  editingId.value = ''
  resetForm()
}

function handleRemoveLook(id) {
  ElMessageBox.confirm('确定删除这条投稿吗？', '删除投稿', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      submissions.removeOutfit(id)
      if (editingId.value === id) {
        editingId.value = ''
        resetForm()
      }
      ElMessage({ message: '已删除', duration: 1500 })
    })
    .catch(() => {})
}

function handleEditLook(id) {
  const item = submissions.outfits.find((outfit) => outfit.id === id)
  if (!item) return

  editingId.value = id
  form.story = item.story || ''
  form.items = [...(item.items || [])]
  form.allowPublic = !!item.allowPublic
  form.photos = (item.photoUrls || []).map((url, index) => ({
    name: item.photos?.[index] || `照片${index + 1}`,
    url,
  }))
  formRef.value?.clearValidate()
  window.scrollTo({ top: 0, behavior: 'smooth' })
  ElMessage({ message: '已填入表单，可以修改后保存', duration: 2200 })
}

function closeItemsPanel() {
  itemsSelectRef.value?.blur()
}

const scheduleSteps = [
  {
    time: '随时',
    title: '分享穿搭',
    text: '您可以随时上传包含南枝服装的穿搭照片与搭配思路。',
  },
  {
    time: '每月 21 日 – 月底前一天',
    title: '筛选分享',
    text: '我们会对近一个月内收到、且允许公开的分享进行筛选，只要背景整洁不杂乱，均有机会入选。',
  },
  {
    time: '当月最后一天',
    title: '上线展示',
    text: '我们会在中午 12 点前及时更新内容，之后您可以对感兴趣的搭配点赞，点赞数最高的前三名将展示在官网首页。',
  },
]
</script>

<template>
  <div class="wardrobe">
    <!-- 01 活动规则 + 分享穿搭 -->
    <ActiveBox
      id="rules"
      class="rules"
      :name="activity.name"
      :format="activity.intro"
      :schedule="scheduleSteps"
    >
      <div id="submit" class="submit-main">
          <header class="submit-head">
            <h2 class="nz-serif submit-head__title">分享穿搭</h2>
          </header>

<div class="postcard">
          <span class="postcard__script" aria-hidden="true">Postcard</span>

          <el-form
            ref="formRef"
            :model="form"
            :rules="rules"
            label-position="top"
            class="postcard__form"
            @submit.prevent="submit"
          >
            <div class="postcard__col postcard__col--left">
              <el-form-item label="穿搭照片" required>
                <div class="postcard__uploader">
                  <template v-if="form.photos.length">
                    <div
                      v-for="(photo, index) in form.photos"
                      :key="photo.name + index"
                      class="postcard__photo"
                    >
                      <img :src="photo.url" :alt="photo.name" />
                      <button
                        type="button"
                        class="postcard__photo-remove"
                        aria-label="删除照片"
                        @click="removePhoto(index)"
                      >
                        <span class="postcard__delete-icon"></span>
                      </button>
                    </div>
                    <label
                      v-if="form.photos.length < MAX_PHOTOS"
                      class="postcard__add postcard__add--small"
                    >
                      <input type="file" accept="image/*" multiple @change="handleFiles" />
                      <el-icon><Plus /></el-icon>
                      <span>继续添加</span>
                    </label>
                  </template>

                  <label v-else class="postcard__add">
                    <input type="file" accept="image/*" multiple @change="handleFiles" />
                    <el-icon class="postcard__camera"><Camera /></el-icon>
                    <span>添加照片</span>
                  </label>
                </div>
              </el-form-item>
            </div>

            <div class="postcard__col postcard__col--right">
              <el-form-item label="穿搭故事" prop="story" class="postcard__story">
                <el-input
                  v-model="form.story"
                  type="textarea"
                  :rows="4"
                  maxlength="300"
                  show-word-limit
                  placeholder="为什么这样搭配？可以分享灵感、搭配思路、穿着场景或个人喜好。"
                />
              </el-form-item>

              <el-form-item label="搭配单品" prop="items">
                <el-select
                  ref="itemsSelectRef"
                  v-model="form.items"
                  multiple
                  filterable
                  collapse-tags
                  collapse-tags-tooltip
                  :max-collapse-tags="1"
                  placeholder="选择你穿着的南枝商品"
                  popper-class="postcard-select-popper"
                  class="postcard__select"
                  @change="closeItemsPanel"
                >
                  <el-option
                    v-for="item in productOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </el-form-item>

              <div class="postcard__agree">
                <el-checkbox v-model="form.allowPublic">
                  公开发布，允许展示在官网首页或南枝衣橱
                </el-checkbox>
              </div>

              <button type="button" class="postcard__btn" @click="submit">
                <el-icon><Promotion /></el-icon>
                <span>{{ editingId ? '保存修改' : '提交投稿' }}</span>
              </button>
            </div>
          </el-form>
          </div>
      </div>
    </ActiveBox>

    <!-- 02 本期衣橱 -->
    <section id="wall" class="nz-section nz-section--tight wall-section">
      <div
        class="wall-shell wall-shell--filter"
        :class="{ 'wall-shell--collapsed': !wallFilterOpen }"
      >
        <clothFilter
          class="wall-filter"
          :sort-options="wallSortOptions"
          default-sort="likes-desc"
          placeholder="搜索款式或作品"
          @change="handleWallFilterChange"
        />

        <div class="wall-main">
          <header class="wall-head">
            <button
              type="button"
              class="wall-filter-toggle"
              :class="{ 'is-on': wallFilterOpen }"
              aria-label="筛选"
              @click="wallFilterOpen = !wallFilterOpen"
            >
              <el-icon :size="16"><Filter /></el-icon>
            </button>
            <h2 class="nz-title">本期衣橱</h2>
            <div class="wall-only">
              <span>只看我的</span>
              <el-switch v-model="onlyMine" size="small" />
            </div>
          </header>

          <WardrobeWall
            v-if="wallLooks.length"
            :looks="wallLooks"
            @remove="handleRemoveLook"
            @edit="handleEditLook"
          />
          <p v-else class="wall-empty">没有符合筛选条件的穿搭。</p>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* Hero */
.hero {
  padding: clamp(48px, 8vw, 104px) 0 clamp(40px, 6vw, 72px);
  background:
    radial-gradient(60% 70% at 85% 0%, #f3ece2 0%, transparent 65%),
    linear-gradient(180deg, #efe9e0, var(--nz-bg));
  border-bottom: 1px solid var(--nz-line);
}

.hero__inner {
  display: grid;
  grid-template-columns: 1.25fr 0.75fr;
  gap: clamp(28px, 5vw, 72px);
  align-items: end;
}

.hero__title {
  margin-top: 18px;
  font-size: clamp(38px, 5.2vw, 70px);
  letter-spacing: 0.16em;
}

.hero__theme {
  margin-top: 14px;
  font-family: var(--nz-serif);
  font-size: clamp(16px, 1.8vw, 21px);
  letter-spacing: 0.08em;
  color: var(--nz-brown);
}

.hero__intro {
  max-width: 580px;
  margin-top: 20px;
  font-size: 13.5px;
  line-height: 2.1;
  color: var(--nz-ink-soft);
}

.hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 30px;
}

.hero__meta {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 24px;
  border: 1px solid var(--nz-line);
  background: rgba(255, 255, 255, 0.6);
}

.hero__meta-item p {
  margin-top: 4px;
  font-size: 13.5px;
  color: var(--nz-ink-soft);
}

/* 活动目的 */
.goals__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(16px, 2.4vw, 32px);
}

.goal {
  padding-top: 18px;
  border-top: 1px solid var(--nz-line);
}

.goal__no {
  font-family: var(--nz-serif);
  font-size: 15px;
  color: var(--nz-clay);
}

.goal p {
  margin-top: 10px;
  font-size: 12.5px;
  line-height: 2;
  color: var(--nz-ink-soft);
}

/* 规则 */
.rules {
  background: var(--nz-cream);
}

.rules__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(16px, 2.4vw, 32px);
}

.rule {
  padding: clamp(22px, 2.6vw, 32px);
  background: rgba(255, 255, 255, 0.65);
  border: 1px solid rgba(74, 59, 50, 0.1);
}

.rule__step {
  font-family: var(--nz-serif);
  font-size: 24px;
  color: var(--nz-clay);
}

.rule__title {
  margin-top: 12px;
  font-size: 17px;
  font-weight: 400;
  letter-spacing: 0.1em;
}

.rule__text {
  margin-top: 10px;
  font-size: 12.5px;
  line-height: 2;
  color: var(--nz-ink-soft);
}

/* 衣橱 */
.wall {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(16px, 2.4vw, 32px);
}

.look {
  display: flex;
  flex-direction: column;
}

.look__body {
  padding-top: 16px;
}

.look__series {
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--nz-muted);
}

.look__quote {
  margin-top: 8px;
  font-size: 15px;
  line-height: 1.9;
  color: var(--nz-ink);
}

.look__author {
  margin-top: 10px;
  font-size: 12px;
  color: var(--nz-muted);
}

/* 奖项 */
.awards {
  background: #33291f;
  color: #f3ece3;
}

.awards .nz-eyebrow {
  color: rgba(243, 236, 227, 0.5);
}

.awards .nz-title {
  color: #f6f0e8;
}

.awards .nz-subtitle {
  color: rgba(243, 236, 227, 0.55);
}

.awards__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(16px, 2.4vw, 28px);
}

.award {
  padding: clamp(24px, 3vw, 36px);
  border: 1px solid rgba(243, 236, 227, 0.18);
  background: rgba(255, 255, 255, 0.03);
}

.award__name {
  font-size: 22px;
  font-weight: 400;
  letter-spacing: 0.12em;
}

.award__meta {
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.award__meta dt {
  font-size: 10.5px;
  letter-spacing: 0.18em;
  color: rgba(243, 236, 227, 0.45);
}

.award__meta dd {
  margin: 4px 0 0;
  font-size: 13px;
  color: rgba(243, 236, 227, 0.9);
}

.award__note {
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid rgba(243, 236, 227, 0.12);
  font-size: 12px;
  line-height: 1.9;
  color: rgba(243, 236, 227, 0.55);
}

.ambassador {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  margin-top: clamp(24px, 4vw, 40px);
  padding: clamp(24px, 3vw, 36px);
  background: rgba(243, 236, 227, 0.08);
  border: 1px solid rgba(243, 236, 227, 0.16);
}

.ambassador__title {
  margin-top: 10px;
  font-size: 20px;
  font-weight: 400;
  letter-spacing: 0.14em;
}

.ambassador p {
  margin-top: 8px;
  max-width: 640px;
  font-size: 12.5px;
  line-height: 2;
  color: rgba(243, 236, 227, 0.6);
}

/* 节奏 */
.rhythm {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(16px, 2.4vw, 32px);
}

.rhythm__item {
  padding-top: 20px;
  border-top: 1px solid var(--nz-brown);
}

.rhythm__period {
  font-size: 11px;
  letter-spacing: 0.14em;
  color: var(--nz-muted);
}

.rhythm__title {
  margin-top: 8px;
  font-size: 18px;
  font-weight: 400;
  letter-spacing: 0.12em;
}

.rhythm__text {
  margin-top: 8px;
  font-size: 12.5px;
  line-height: 2;
  color: var(--nz-ink-soft);
}

.principles {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: clamp(28px, 4vw, 44px);
  padding: 20px 24px;
  background: var(--nz-cream);
  font-size: 12px;
  line-height: 2;
  color: var(--nz-ink-soft);
}

.principles span {
  margin-right: 8px;
  color: var(--nz-clay);
}

/* 表单：板块高度 = 视口高度 - 浮层菜单栏高度，与菜单栏合计刚好占满一屏 */
.submit-section {
  min-height: calc(100vh - var(--nz-header-h));
  padding-top: clamp(16px, 2vw, 24px);
  padding-bottom: clamp(24px, 2.8vw, 36px);
  border-top: 1px solid var(--nz-line);
  border-bottom: 1px solid var(--nz-line);
}

@supports (min-height: 100dvh) {
  .submit-section {
    min-height: calc(100dvh - var(--nz-header-h));
  }
}

.submit {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: clamp(24px, 5vw, 72px);
  align-content: center;
  align-items: start;
}

/* 展开「我的衣橱」后变为左右两栏，衣橱在右 */
.submit--with-mine {
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 0.7fr);
  justify-items: stretch;
  align-content: stretch;
  align-items: stretch;
}

.submit__panel {
  width: 100%;
  max-width: 760px;
  min-width: 0;
}

.submit--with-mine .submit__panel {
  max-width: none;
}

.submit__head {
  display: flex;
  align-items: center;
  gap: clamp(12px, 2vw, 24px);
  margin-bottom: clamp(14px, 1.8vw, 20px);
}

.submit__head .submit__title {
  flex: 1;
  min-width: 0;
}

.mine-toggle {
  display: inline-grid;
  flex-shrink: 0;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid var(--nz-line);
  background: transparent;
  color: var(--nz-muted);
  transition:
    color 0.3s var(--nz-ease),
    border-color 0.3s var(--nz-ease),
    background-color 0.3s var(--nz-ease);
}

.mine-toggle__icon {
  width: 20px;
  height: 20px;
  background: currentColor;
  -webkit-mask-image: var(--wardrobe-icon);
  -webkit-mask-position: center;
  -webkit-mask-size: contain;
  -webkit-mask-repeat: no-repeat;
  mask-image: var(--wardrobe-icon);
  mask-position: center;
  mask-size: contain;
  mask-repeat: no-repeat;
}

.mine-toggle--on {
  background: var(--nz-brown);
  border-color: var(--nz-brown);
  color: #fff;
}

.submit__title {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 0;
  font-size: 18px;
  line-height: 1.4;
  letter-spacing: 0.18em;
  white-space: nowrap;
}

.submit__title::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--nz-line);
}

.submit__form {
  padding: clamp(16px, 2.2vw, 26px);
  background: #fff;
  border: 1px solid var(--nz-line);
  box-shadow: 0 24px 60px rgba(74, 59, 50, 0.05);
}

.submit__form :deep(.el-form-item) {
  margin-bottom: 16px;
}

.submit__form :deep(.el-form-item__label) {
  height: auto;
  padding: 0 0 8px;
  font-size: 11px;
  line-height: 1.7;
  letter-spacing: 0.16em;
  color: var(--nz-ink-soft);
}

.submit__form :deep(.el-input__wrapper) {
  padding: 3px 14px;
  background: var(--nz-bg);
  box-shadow: 0 0 0 1px var(--nz-line) inset;
  transition:
    background-color 0.3s var(--nz-ease),
    box-shadow 0.3s var(--nz-ease);
}

.submit__form :deep(.el-input__wrapper:hover) {
  background: #fff;
  box-shadow: 0 0 0 1px #d6cbbd inset;
}

.submit__form :deep(.el-input__wrapper.is-focus) {
  background: #fff;
  box-shadow: 0 0 0 1px var(--nz-brown) inset;
}

.submit__form :deep(.el-select__wrapper) {
  min-height: 44px;
  padding: 5px 14px;
  background: var(--nz-bg);
  box-shadow: 0 0 0 1px var(--nz-line) inset;
  transition:
    background-color 0.3s var(--nz-ease),
    box-shadow 0.3s var(--nz-ease);
}

.submit__form :deep(.el-select__wrapper:hover) {
  background: #fff;
  box-shadow: 0 0 0 1px #d6cbbd inset;
}

.submit__form :deep(.el-select__wrapper.is-focused) {
  background: #fff;
  box-shadow: 0 0 0 1px var(--nz-brown) inset;
}

.submit__form :deep(.el-select__selection .el-tag) {
  background: var(--nz-cream);
  border-color: transparent;
  color: var(--nz-ink-soft);
  font-size: 11px;
  letter-spacing: 0.06em;
}

.submit__form :deep(.el-textarea__inner) {
  height: 104px !important;
  min-height: 104px !important;
  padding: 12px 14px;
  background: var(--nz-bg);
  box-shadow: 0 0 0 1px var(--nz-line) inset;
  font-family: var(--nz-sans);
  font-size: 13px;
  line-height: 1.95;
  color: var(--nz-ink);
  transition:
    background-color 0.3s var(--nz-ease),
    box-shadow 0.3s var(--nz-ease);
}

.submit__form :deep(.el-textarea__inner:hover) {
  background: #fff;
  box-shadow: 0 0 0 1px #d6cbbd inset;
}

.submit__form :deep(.el-textarea__inner:focus) {
  background: #fff;
  box-shadow: 0 0 0 1px var(--nz-brown) inset;
}

.submit__form :deep(.el-input__count) {
  background: transparent;
  font-size: 10px;
  letter-spacing: 0.08em;
  color: var(--nz-muted);
}

.submit__select {
  width: 100%;
}

.submit__btn {
  width: 100%;
  min-height: 46px;
  margin-top: 2px;
  letter-spacing: 0.24em;
  transition: all 0.35s var(--nz-ease);
}

.submit__btn:hover {
  background: transparent;
  color: var(--nz-brown);
}

/* 公开发布复选框 */
.submit__agree {
  display: flex;
  margin-bottom: 14px;
  padding: 10px 14px;
  border: 1px dashed #d8cec1;
  background: var(--nz-bg);
  transition: border-color 0.3s var(--nz-ease);
}

.submit__agree:hover {
  border-color: #c9bdae;
}

.submit__agree :deep(.el-checkbox) {
  height: auto;
  align-items: flex-start;
  white-space: normal;
}

.submit__agree :deep(.el-checkbox__input) {
  margin-top: 3px;
}

.submit__agree :deep(.el-checkbox__inner) {
  width: 15px;
  height: 15px;
  border-radius: 0;
  border-color: #c9bdae;
}

.submit__agree :deep(.el-checkbox__label) {
  padding-left: 10px;
  font-size: 12px;
  line-height: 1.8;
  letter-spacing: 0.06em;
  white-space: normal;
  color: var(--nz-ink-soft);
}

.submit__agree :deep(.el-checkbox__input.is-checked + .el-checkbox__label) {
  color: var(--nz-ink);
}

.uploader {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  width: 100%;
}

.uploader__item {
  position: relative;
  width: 92px;
  height: 112px;
  border: 1px solid var(--nz-line);
  background: var(--nz-cream);
  overflow: hidden;
}

.uploader__item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.6s var(--nz-ease);
}

.uploader__item:hover img {
  transform: scale(1.04);
}

.uploader__remove {
  position: absolute;
  top: 6px;
  right: 6px;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border: 0;
  background: rgba(44, 38, 33, 0.62);
  color: #fff;
  font-size: 12px;
  transition: background 0.3s var(--nz-ease);
}

.uploader__remove:hover {
  background: var(--nz-danger);
}

.uploader__add {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 92px;
  height: 112px;
  border: 1px dashed #d8cec1;
  background: var(--nz-bg);
  cursor: pointer;
  color: var(--nz-muted);
  font-size: 11px;
  letter-spacing: 0.1em;
  transition: all 0.3s var(--nz-ease);
}

.uploader__add .el-icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 1px solid currentColor;
  border-radius: 50%;
}

.uploader__add:hover {
  border-color: var(--nz-brown);
  background: var(--nz-cream);
  color: var(--nz-brown);
}

.uploader__add input {
  display: none;
}

/* 我的投稿 */
.mine {
  background: var(--nz-cream);
}

.mine__list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(14px, 2vw, 24px);
}

.entry {
  padding: 20px 22px;
  background: #fff;
  border: 1px solid var(--nz-line);
  transition:
    border-color 0.3s var(--nz-ease),
    box-shadow 0.3s var(--nz-ease);
}

.entry:hover {
  border-color: #d6cbbd;
  box-shadow: 0 12px 28px rgba(74, 59, 50, 0.04);
}

.entry__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.entry__date {
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--nz-muted);
}

.entry__remove {
  border: 0;
  background: none;
  padding: 0;
  font-size: 11px;
  color: var(--nz-muted);
  border-bottom: 1px solid var(--nz-line);
}

.entry__story {
  margin-top: 12px;
  font-size: 15px;
  line-height: 1.9;
}

.entry__meta {
  margin-top: 8px;
  font-size: 12px;
  color: var(--nz-ink-soft);
}

.entry__photos {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 12px;
  font-size: 11px;
  color: var(--nz-muted);
}

.entry__privacy {
  display: flex;
  width: fit-content;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  font-size: 11px;
  letter-spacing: 0.06em;
  color: var(--nz-muted);
}

.entry__privacy-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #c9bdae;
}

.entry__privacy-dot.is-on {
  background: var(--nz-sage);
}

@media (max-width: 1024px) {
  .hero__inner {
    grid-template-columns: 1fr;
    align-items: start;
  }

  .hero__meta {
    flex-direction: row;
    flex-wrap: wrap;
    gap: 24px 40px;
  }

  .goals__grid,
  .rules__grid,
  .rhythm {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .awards__grid,
  .wall {
    grid-template-columns: 1fr;
  }

  .submit {
    grid-template-columns: 1fr;
  }

  .mine__list {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .goals__grid,
  .rules__grid,
  .rhythm {
    grid-template-columns: 1fr;
  }

  .ambassador {
    flex-direction: column;
    align-items: flex-start;
  }

  .ambassador .nz-btn {
    width: 100%;
  }
}
/* ============ 我的投稿（分享穿搭内的子块） ============ */
.mine {
  margin-top: clamp(36px, 5vw, 64px);
  padding-top: clamp(24px, 3vw, 40px);
  border-top: 1px solid var(--nz-line);
}

/* ============ 本期衣橱点赞 ============ */
.look__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
}

.look__like {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0;
  border: 0;
  background: none;
  font-size: 12px;
  color: var(--nz-muted);
  cursor: pointer;
}

.look__like svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
}

.look__like--on {
  color: var(--nz-brown);
}

.look__like--on svg {
  fill: currentColor;
}
/* ============ 分享穿搭 · 左右布局 ============ */
.submit__mine,
.submit__panel {
  min-width: 0;
}

.submit__mine .mine__list {
  grid-template-columns: 1fr;
  margin-top: clamp(18px, 2.4vw, 26px);
}

.mine__empty {
  margin-top: 20px;
  padding: 24px 22px;
  border: 1px dashed var(--nz-line);
  background: rgba(255, 255, 255, 0.55);
  font-size: 12px;
  line-height: 1.9;
  letter-spacing: 0.04em;
  color: var(--nz-muted);
}

.submit__form {
  margin-top: 0;
}

/* 必填星号 */
.submit__form :deep(.el-form-item.is-required .el-form-item__label::before) {
  margin-right: 5px;
  font-size: 13px;
  line-height: 1;
  vertical-align: -1px;
  color: var(--nz-danger);
}

/* 校验状态：与品牌低饱和配色一致的砖红 */
.submit__form :deep(.el-form-item.is-error .el-input__wrapper),
.submit__form :deep(.el-form-item.is-error .el-select__wrapper),
.submit__form :deep(.el-form-item.is-error .el-textarea__inner) {
  box-shadow: 0 0 0 1px var(--nz-danger) inset;
}

.submit__form :deep(.el-form-item__error) {
  padding-top: 5px;
  font-size: 11px;
  letter-spacing: 0.04em;
  line-height: 1.7;
  color: var(--nz-danger);
}

.submit__form :deep(.el-form-item.is-error .el-form-item__label) {
  color: var(--nz-danger);
}

/* 矮屏（笔记本小窗口）压缩纵向节奏，保证「菜单 + 板块」刚好一屏 */
@media (max-height: 820px) {
  .submit-section {
    padding-top: 12px;
    padding-bottom: 20px;
  }

  .submit__head {
    margin-bottom: 8px;
  }

  .submit__form {
    padding: 16px;
  }

  .submit__form :deep(.el-form-item) {
    margin-bottom: 12px;
  }

  .submit__form :deep(.el-form-item__label) {
    padding-bottom: 6px;
  }

  .uploader__item,
  .uploader__add {
    width: 84px;
    height: 96px;
  }

  .uploader__add {
    gap: 6px;
  }

  .uploader__add .el-icon {
    width: 26px;
    height: 26px;
  }

  .submit__form :deep(.el-textarea__inner) {
    height: 88px !important;
    min-height: 88px !important;
  }

  .submit__agree {
    margin-bottom: 10px;
    padding: 8px 12px;
  }

  .submit__btn {
    min-height: 44px;
  }
}

/* 更矮的窗口（如 1280×620）继续压缩，避免板块被内容撑出屏幕 */
@media (max-height: 680px) {
  .submit-section {
    padding-top: 10px;
    padding-bottom: 16px;
  }

  .submit__head {
    margin-bottom: 6px;
  }

  .submit__form {
    padding: 12px;
  }

  .submit__form :deep(.el-form-item) {
    margin-bottom: 8px;
  }

  .uploader__item,
  .uploader__add {
    width: 76px;
    height: 84px;
  }

  .submit__form :deep(.el-textarea__inner) {
    height: 76px !important;
    min-height: 76px !important;
  }

  .submit__agree {
    margin-bottom: 8px;
    padding: 6px 10px;
  }

  .submit__btn {
    min-height: 40px;
  }
}

/* 桌面端：让表单卡片填满板块高度，字段均匀分布，避免底部空白 */
@media (min-width: 1025px) {
  .submit-section {
    display: flex;
    align-items: stretch;
  }

  .submit-section > .nz-container {
    display: flex;
    flex-direction: column;
  }

  .submit {
    flex: 1;
    align-content: stretch;
    align-items: stretch;
  }

  .submit__panel {
    display: flex;
    flex-direction: column;
  }

  .submit__mine {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .submit__mine .mine__list {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding-right: 6px;
  }

  .submit__form {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
}

/* 窄屏：不并排，保持单列 */
@media (max-width: 1024px) {
  .submit--with-mine {
    grid-template-columns: minmax(0, 1fr);
  }

  .submit__panel,
  .submit--with-mine .submit__panel {
    max-width: 760px;
  }

  .submit--with-mine .submit__panel {
    max-width: 100%;
  }
}

/* ================= 02 分享穿搭：复古邮政明信片 ================= */
.submit-section {
  --wardrobe-w: clamp(260px, 24vw, 350px);
  --postcard-w: min(
    1360px,
    calc(96vw - var(--wardrobe-w) - 48px),
    calc((100vh - var(--nz-header-h) - 106px) * 1.5)
  );
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - var(--nz-header-h));
  padding: clamp(12px, 2vh, 26px) 0;
  background: var(--nz-bg);
  border: 0;
}

@supports (min-height: 100dvh) {
  .submit-section {
    min-height: calc(100dvh - var(--nz-header-h));
  }
}

/* 左边分享穿搭，右边直接展示我的衣橱 */
.wardrobe-layout {
  display: grid;
  grid-template-columns: minmax(0, var(--postcard-w)) var(--wardrobe-w);
  gap: clamp(18px, 2.4vw, 40px);
  align-items: stretch;
  width: fit-content;
  max-width: 96vw;
}

.submit-main,
.mine-side {
  display: flex;
  flex-direction: column;
  gap: clamp(10px, 1.4vh, 16px);
  min-width: 0;
}

.submit-head {
  display: flex;
  align-items: center;
  min-height: 30px;
}

.submit-head__title {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 16px;
  min-width: 0;
  margin: 0;
  font-size: clamp(16px, 1.4vw, 19px);
  line-height: 1.4;
  letter-spacing: 0.18em;
  white-space: nowrap;
  color: var(--nz-ink);
}

.submit-head__title::after {
  content: '';
  flex: 1;
  height: 1px;
  background: rgba(74, 59, 50, 0.16);
}

/* 我的衣橱侧栏 */
.mine-side__card {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  padding: clamp(14px, 1.4vw, 20px);
  border: 1px solid rgba(193, 166, 146, 0.35);
  border-radius: 12px;
  background: rgba(255, 253, 248, 0.55);
  box-shadow: 0 18px 50px rgba(74, 59, 50, 0.05);
}

.mine-side__body {
  flex: 1;
  min-height: 0;
  padding-right: 4px;
  overflow-y: auto;
}

.mine-side .mine__empty {
  margin-top: 0;
}

.mine-side .nz-mine-list {
  gap: 10px;
}

.mine-side .nz-mine-list .entry {
  padding: 14px;
  border-radius: 10px;
}

.postcard__script {
  position: absolute;
  top: 16.6%;
  left: 7.4%;
  z-index: 2;
  margin: 0;
  font-family: 'Segoe Script', 'Brush Script MT', 'Lucida Handwriting', cursive;
  font-size: clamp(24px, 2.5vw, 34px);
  line-height: 0.9;
  color: #8a6753;
  transform: rotate(-2.5deg);
  transform-origin: left bottom;
  white-space: nowrap;
  pointer-events: none;
}

/* 明信片主体 */
.postcard {
  position: relative;
  width: var(--postcard-w);
  aspect-ratio: 1536 / 1024;
  background: url('@/assets/img/postcard.webp') center / 100% 100% no-repeat;
  box-shadow: 0 26px 70px rgba(74, 59, 50, 0.09);
}

/* 中缝虚线 */
.postcard::after {
  content: '';
  position: absolute;
  top: 17%;
  bottom: 9.5%;
  left: 28.9%;
  border-left: 1px dashed rgba(163, 130, 108, 0.42);
  pointer-events: none;
}

.postcard__form {
  position: absolute;
  inset: 25.2% 6.6% 10.4% 7.4%;
  display: grid;
  grid-template-columns: 22.5% 1fr;
  column-gap: 5%;
  align-content: stretch;
  align-items: stretch;
}

.postcard__col {
  min-width: 0;
}

.postcard__col--right {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.postcard__form :deep(.el-form-item) {
  margin-bottom: clamp(8px, 1.5vh, 15px);
}

.postcard__form :deep(.el-form-item.is-error) {
  margin-bottom: 22px;
}

.postcard__form :deep(.el-form-item__label) {
  height: auto;
  padding: 0 0 6px;
  font-size: clamp(10px, 0.85vw, 12px);
  line-height: 1.6;
  letter-spacing: 0.14em;
  color: #5b4a3e;
}

.postcard__form :deep(.el-textarea__inner) {
  height: clamp(88px, 16vh, 142px) !important;
  min-height: clamp(88px, 16vh, 142px) !important;
  padding: 11px 14px;
  border-radius: 10px;
  background: rgba(255, 253, 248, 0.52);
  box-shadow: 0 0 0 1px rgba(193, 166, 146, 0.55) inset;
  resize: none;
  font-family: var(--nz-sans);
  font-size: 13px;
  line-height: 1.9;
  color: var(--nz-ink);
}

/* 悬浮、聚焦均不改变输入框样式 */
.postcard__form :deep(.el-textarea__inner:hover),
.postcard__form :deep(.el-textarea__inner:focus) {
  background: rgba(255, 253, 248, 0.52);
  box-shadow: 0 0 0 1px rgba(193, 166, 146, 0.55) inset;
}

/* 校验失败不显示红色边框 */
.postcard__form :deep(.el-form-item.is-error .el-textarea__inner),
.postcard__form :deep(.el-form-item.is-error .el-select__wrapper) {
  background: rgba(255, 253, 248, 0.52) !important;
  box-shadow: 0 0 0 1px rgba(193, 166, 146, 0.55) inset !important;
}

.postcard__form :deep(.el-form-item.is-error .el-form-item__label) {
  color: #5b4a3e;
}

.postcard__form :deep(.el-input__count) {
  right: 12px;
  bottom: 6px;
  padding: 0;
  background: transparent;
  color: #9b8878;
  font-size: 10px;
  letter-spacing: 0.08em;
}

.postcard__form :deep(.el-select__wrapper) {
  min-height: clamp(40px, 5.4vh, 50px);
  padding: 4px 14px;
  border-radius: 10px;
  background: rgba(255, 253, 248, 0.52);
  box-shadow: 0 0 0 1px rgba(193, 166, 146, 0.55) inset;
}

/* 悬浮、聚焦均不改变下拉框外观 */
.postcard__form :deep(.el-select__wrapper:hover),
.postcard__form :deep(.el-select__wrapper.is-focused) {
  background: rgba(255, 253, 248, 0.52);
  box-shadow: 0 0 0 1px rgba(193, 166, 146, 0.55) inset;
}

.postcard__form :deep(.el-select__selection .el-tag) {
  border-color: transparent;
  background: #f1e4d6;
  color: #6b5343;
  font-size: 11px;
  letter-spacing: 0.04em;
}

.postcard__form :deep(.el-form-item__error) {
  padding-top: 3px;
  font-size: 11px;
  letter-spacing: 0.02em;
  color: #b3443a;
}

/* 照片上传：一行三个 */
.postcard__uploader {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  width: 100%;
}

.postcard__add {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  grid-column: 1 / -1;
  width: 100%;
  height: clamp(128px, 24vh, 215px);
  border: 1.5px dashed rgba(178, 146, 124, 0.7);
  border-radius: 12px;
  background: rgba(255, 253, 248, 0.32);
  color: #a28d7c;
  font-size: 12px;
  letter-spacing: 0.16em;
  cursor: pointer;
}

.postcard__add input {
  display: none;
}

.postcard__camera {
  font-size: clamp(32px, 3.4vw, 48px);
  color: #b9a08d;
}

.postcard__add--small {
  grid-column: auto;
  width: 100%;
  height: auto;
  aspect-ratio: 3 / 4;
  gap: 6px;
  border-radius: 10px;
  font-size: 10px;
  letter-spacing: 0.06em;
}

.postcard__add--small .el-icon {
  font-size: 16px;
}

.postcard__photo {
  position: relative;
  width: 100%;
  height: auto;
  aspect-ratio: 3 / 4;
  border: 1px solid rgba(193, 166, 146, 0.5);
  border-radius: 10px;
  background: #f4ebdf;
  overflow: hidden;
}

.postcard__photo img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.postcard__photo-remove {
  position: absolute;
  top: 4px;
  right: 4px;
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.72);
  border-radius: 50%;
  background: rgba(250, 246, 241, 0.72);
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
  box-shadow: 0 1px 5px rgba(44, 38, 33, 0.14);
  color: var(--el-color-danger);
  cursor: pointer;
  transition:
    transform 0.2s var(--nz-ease),
    background-color 0.2s var(--nz-ease);
}

.postcard__photo-remove:hover {
  background: rgba(250, 246, 241, 0.92);
  transform: scale(1.06);
}

.postcard__photo-remove:focus-visible {
  outline: 1px solid var(--el-color-danger);
  outline-offset: 2px;
}

.postcard__delete-icon {
  width: 11px;
  height: 11px;
  background: currentColor;
  -webkit-mask-image: url('@/assets/svg/delete.svg');
  -webkit-mask-position: center;
  -webkit-mask-size: contain;
  -webkit-mask-repeat: no-repeat;
  mask-image: url('@/assets/svg/delete.svg');
  mask-position: center;
  mask-size: contain;
  mask-repeat: no-repeat;
}

/* 公开发布 */
.postcard__agree {
  display: flex;
  margin-top: auto;
  margin-bottom: clamp(8px, 1.2vh, 12px);
  padding: clamp(7px, 1vh, 10px) 12px;
  border: 1px dashed rgba(178, 146, 124, 0.55);
  border-radius: 10px;
  background: rgba(255, 253, 248, 0.3);
}

.postcard__agree :deep(.el-checkbox) {
  height: auto;
  align-items: flex-start;
  white-space: normal;
}

.postcard__agree :deep(.el-checkbox__input) {
  margin-top: 3px;
}

.postcard__agree :deep(.el-checkbox__inner) {
  width: 15px;
  height: 15px;
  border-color: #c1a996;
  border-radius: 2px;
}

.postcard__agree :deep(.el-checkbox__inner:hover) {
  border-color: #c1a996;
}

.postcard__agree :deep(.el-checkbox__label) {
  padding-left: 10px;
  color: #6b5949;
  font-size: 12px;
  line-height: 1.7;
  letter-spacing: 0.03em;
  white-space: normal;
}

/* 提交按钮 */
.postcard__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  min-height: clamp(44px, 6.4vh, 58px);
  margin-top: 0;
  border: 1px solid var(--nz-brown);
  border-radius: 10px;
  background: var(--nz-brown);
  color: #fdf8f1;
  font-family: var(--nz-sans);
  font-size: clamp(12px, 1vw, 14px);
  letter-spacing: 0.22em;
  cursor: pointer;
}

.postcard__btn .el-icon {
  font-size: 17px;
}

.postcard__select {
  width: 100%;
}

/* 矮屏压缩，保证明信片完整显示 */
@media (max-height: 820px) {
  .submit-section {
    padding: 10px 0;
  }

  .postcard__script {
    font-size: clamp(22px, 2.2vw, 28px);
  }

  .postcard__form {
    inset: 25% 6.6% 9.6% 7.4%;
  }

  .postcard__form :deep(.el-form-item) {
    margin-bottom: 6px;
  }

  .postcard__form :deep(.el-form-item__label) {
    padding-bottom: 4px;
    font-size: 11px;
  }

  .postcard__form :deep(.el-textarea__inner) {
    height: 92px !important;
    min-height: 92px !important;
    padding: 9px 12px;
  }

  .postcard__form :deep(.el-select__wrapper) {
    min-height: 40px;
  }

  .postcard__agree {
    margin-bottom: 8px;
    padding: 6px 10px;
  }

  .postcard__btn {
    min-height: 44px;
  }
}

@media (max-height: 680px) {
  .submit-section {
    padding: 8px 0;
  }

  .postcard__form :deep(.el-textarea__inner) {
    height: 80px !important;
    min-height: 80px !important;
  }

  .postcard__form :deep(.el-select__wrapper) {
    min-height: 36px;
  }

  .postcard__agree {
    margin-bottom: 6px;
    padding: 5px 9px;
  }

  .postcard__agree :deep(.el-checkbox__label) {
    font-size: 11px;
    line-height: 1.6;
  }

  .postcard__btn {
    min-height: 40px;
  }

  .postcard__add {
    height: clamp(120px, 22vh, 170px);
  }
}

/* 移动端：改为纸张卡片，单列表单 */
@media (max-width: 900px) {
  .submit-section {
    --postcard-w: min(560px, 92vw);
    display: block;
    padding: 18px 0 28px;
  }

  .wardrobe-layout {
    display: flex;
    flex-direction: column;
    gap: 26px;
    width: var(--postcard-w);
    max-width: 92vw;
    margin: 0 auto;
  }

  .submit-main,
  .mine-side {
    width: 100%;
  }

  .mine-side__card {
    min-height: 220px;
  }

  .postcard__script {
    position: static;
    display: block;
    margin: 0 0 10px;
    font-size: 26px;
  }

  .postcard {
    aspect-ratio: auto;
    padding: 22px 16px 18px;
    border: 1px solid #e8d8c7;
    background: #fbf5ea;
    box-shadow: 0 16px 40px rgba(74, 59, 50, 0.07);
  }

  .postcard::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    height: 9px;
    background: repeating-linear-gradient(
      135deg,
      #d8a394 0 12px,
      #fdf7ef 12px 24px,
      #a98a72 24px 36px,
      #fdf7ef 36px 48px
    );
    opacity: 0.65;
  }

  .postcard::after {
    display: none;
  }

  .postcard__form {
    position: static;
    inset: auto;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .postcard__col--left,
  .postcard__col--right {
    width: 100%;
  }

  .postcard__add {
    height: 160px;
  }

  .postcard__add--small {
    height: auto;
  }

  .postcard__agree {
    margin-top: 16px;
  }

  .postcard__btn {
    margin-top: 6px;
  }
}

/* 我的衣橱抽屉内的列表 */
.nz-mine-list {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* ================= 第一个板块：左侧活动说明（activeBox）+ 右侧分享穿搭 ================= */
.rules {
  /* 右侧插槽尺寸完全由 activeBox 组件统一控制，明信片跟随插槽尺寸 */
  --postcard-w: var(--active-box-slot-w);
  background: var(--nz-bg);
}

@media (max-width: 900px) {
  .rules {
    --postcard-w: min(560px, 92vw);
  }

  .submit-main {
    width: 100%;
  }
}

/* ================= 本期衣橱 ================= */
.wall-shell {
  width: min(1480px, 96vw);
  margin-inline: auto;
}

.wall-shell--filter {
  display: grid;
  grid-template-columns: 264px minmax(0, 1fr);
  gap: clamp(24px, 3vw, 44px);
  align-items: start;
}

.wall-shell--collapsed {
  grid-template-columns: minmax(0, 1fr);
}

.wall-shell--collapsed .wall-filter {
  display: none;
}

.wall-main {
  min-width: 0;
}

.wall-filter {
  align-self: start;
}

.wall-filter-toggle {
  position: absolute;
  top: 50%;
  left: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--nz-ink-soft);
  transform: translateY(-50%);
  cursor: pointer;
}

.wall-filter-toggle.is-on {
  color: var(--nz-brown);
}

@media (max-width: 960px) {
  .wall-shell--filter {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }

  .wall-filter {
    position: static !important;
    max-height: none !important;
  }
}

.wall-head {
  position: relative;
  width: 100%;
  margin: 0 0 clamp(20px, 2.6vw, 32px);
  text-align: center;
}

.wall-head .nz-title {
  margin: 0;
  font-size: 19px;
}

.wall-only {
  position: absolute;
  top: 50%;
  right: 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transform: translateY(-50%);
  color: var(--nz-ink-soft);
  font-size: 12px;
  letter-spacing: 0.08em;
  white-space: nowrap;
}

.wall-only :deep(.el-switch) {
  --el-switch-on-color: var(--nz-brown);
}

.wall-empty {
  padding: 28px 0 8px;
  color: var(--nz-muted);
  font-size: 12.5px;
  letter-spacing: 0.06em;
  text-align: center;
}

.wall-section {
  padding-top: clamp(24px, 3vw, 40px);
  padding-bottom: 0;
}
</style>

