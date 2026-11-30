<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Camera, Plus, Promotion } from '@element-plus/icons-vue'

import ActiveBox from '@/components/activeBox.vue'
import { products } from '@/data/products'
import { useLetterFormStore } from '@/stores/letterForm'
import { useSubmissionStore } from '@/stores/submissions'
import { useUserStore } from '@/stores/user'
import { formatDate } from '@/utils'

import show1_1 from '@/assets/img/show1_1.jpg'
import show1_2 from '@/assets/img/show1_2.jpg'
import show2_1 from '@/assets/img/show2_1.jpg'
import show3_2 from '@/assets/img/show3_2.jpg'

const MAX_PHOTOS = 6
const MAX_CONTENT = 300
const letterTypes = ['穿衣困扰', '服装建议', '合作咨询', '其他想说的']

const submissions = useSubmissionStore()
const user = useUserStore()
const router = useRouter()
const draft = useLetterFormStore()

const letterRef = ref()
const letterForm = draft.form
const { editingId } = storeToRefs(draft)

const letterRules = {
  type: [{ required: true, message: '请选择来信类型', trigger: 'change' }],
  content: [
    { required: true, message: '写下你想说的话', trigger: 'blur' },
    { min: 5, message: '至少写 5 个字，我们想听清楚', trigger: 'blur' },
    { max: MAX_CONTENT, message: `最多写 ${MAX_CONTENT} 个字`, trigger: 'blur' },
  ],
}

const productOptions = computed(() =>
  products.map((item) => ({ label: `${item.name}（${item.series}系列）`, value: item.id })),
)

const activityFormat =
  '上传穿着南枝品牌服装时的真实困惑，分享关于版型、面料、颜色的穿衣感受。我们想听见衣服在真实生活里的反馈。'

const letterSchedule = [
  {
    time: '随时',
    title: '反馈困惑',
    text: '您可以随时上传您的穿衣困惑和真实感受。',
  },
  {
    time: '每天 9:00–18:00',
    title: '及时回复',
    text: '收到您的反馈后，我们会在 24 小时内回复。',
  },
]

/* 本期来信 */
const onlyMine = ref(false)

const demoLetters = [
  {
    id: 'demo-letter-1',
    type: '服装建议',
    productName: '水洗棉廓形衬衫',
    nickname: '林间',
    content:
      '衬衫的肩线刚好落在肩峰下一点，穿起来很松弛。只是袖口对我来说稍长，挽两下才刚好，希望之后能出一个袖长 56cm 左右的版本。',
    photoUrls: [show1_1, show1_2],
    createdAt: new Date('2026-03-21').getTime(),
    reply: '谢谢你的建议，袖长的问题已经记进版型复盘的清单，下一版会试试 56cm。',
  },
  {
    id: 'demo-letter-2',
    type: '穿衣困扰',
    productName: '醋酸垂坠长裙',
    nickname: '南方有木',
    content:
      '个子 155cm，长裙的长度刚好到脚背，走路很好看。但是领口总是空着，配项链又显得太满，想问问大家会怎么处理。',
    photoUrls: [show2_1],
    createdAt: new Date('2026-03-18').getTime(),
    reply: '领口可以试试细链或小颗珍珠，也可以搭一条同色系丝巾，想看看你最后的选择。',
  },
  {
    id: 'demo-letter-3',
    type: '服装建议',
    productName: '桑蚕丝斜裁半裙',
    nickname: '晚风',
    content:
      '真丝半裙洗过两次之后光泽还在，但腰头的内衬有点翻卷。如果能把内衬固定一下，就更好了。',
    photoUrls: [show3_2],
    createdAt: new Date('2026-03-12').getTime(),
    reply: '腰头内衬翻卷是工艺问题，已经反馈给打版师，也可以寄回给我们免费固定。',
  },
]

const allLetters = computed(() =>
  [...submissions.letters, ...demoLetters].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)),
)

const myKey = computed(() => user.profile?.phone || '')

const visibleLetters = computed(() => {
  if (!onlyMine.value) return allLetters.value
  if (!user.isLogin) return []
  return allLetters.value.filter((item) => isMine(item))
})

/* 是否是当前用户写的信 */
function isMine(item) {
  if (!user.isLogin || !item?.id || String(item.id).startsWith('demo-letter')) return false
  return item.authorPhone
    ? item.authorPhone === myKey.value
    : item.nickname === user.profile?.nickname
}

function removePhoto(index) {
  letterForm.photos.splice(index, 1)
}

function handleFiles(event) {
  const files = Array.from(event.target.files || []).filter((file) =>
    file.type.startsWith('image/'),
  )
  const remaining = MAX_PHOTOS - letterForm.photos.length

  if (remaining <= 0) {
    ElMessage({ message: `最多上传 ${MAX_PHOTOS} 张图片`, type: 'warning' })
    event.target.value = ''
    return
  }

  if (files.length > remaining) {
    ElMessage({ message: `最多上传 ${MAX_PHOTOS} 张图片，已保留前 ${remaining} 张`, type: 'warning' })
  }

  files.slice(0, remaining).forEach((file) => {
    letterForm.photos.push({ name: file.name, url: URL.createObjectURL(file) })
  })
  event.target.value = ''
}

function editLetter(item) {
  editingId.value = item.id
  letterForm.type = item.type || ''
  letterForm.productId = item.productId || ''
  letterForm.content = item.content || ''
  letterForm.allowPublic = !!item.allowPublic
  letterForm.photos = (item.photoUrls || []).map((url, index) => ({
    name: item.photos?.[index] || `照片${index + 1}`,
    url,
  }))
  letterRef.value?.clearValidate()
  window.scrollTo({ top: 0, behavior: 'smooth' })
  ElMessage({ message: '已填入表单，可以修改后保存', duration: 2200 })
}

function cancelEdit() {
  draft.resetForm()
  letterRef.value?.clearValidate()
}

function removeLetter(item) {
  ElMessageBox.confirm('确定删除这封信吗？', '删除来信', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      submissions.removeLetter(item.id)
      if (editingId.value === item.id) draft.resetForm()
      ElMessage({ message: '已删除', duration: 1500 })
    })
    .catch(() => {})
}

async function submitLetter() {
  if (!user.isLogin) {
    ElMessage({ message: '请先登录后再寄信', type: 'warning' })
    router.push({ path: '/mine', query: { redirect: '/letters' } })
    return
  }

  const valid = await letterRef.value?.validate().catch(() => false)
  if (!valid) return

  const product = products.find((item) => item.id === letterForm.productId)
  const payload = {
    type: letterForm.type,
    productId: letterForm.productId,
    productName: product?.name || '',
    nickname: user.profile?.nickname || '匿名',
    authorPhone: user.profile?.phone || '',
    content: letterForm.content.trim(),
    photoUrls: letterForm.photos.map((photo) => photo.url),
    allowPublic: !!letterForm.allowPublic,
  }

  if (editingId.value) {
    submissions.updateLetter(editingId.value, payload)
    ElMessage({ message: '修改已保存', type: 'success', duration: 2200 })
  } else {
    submissions.addLetter(payload)
    ElMessage({ message: '来信已收到，谢谢你愿意说这些。', type: 'success', duration: 2600 })
  }

  draft.resetForm()
  letterRef.value?.clearValidate()
}
</script>

<template>
  <div class="letters">
    <ActiveBox
      class="letters__layout"
      name="南枝来信"
      :format="activityFormat"
      :schedule="letterSchedule"
    >
      <!-- 表单区：与南枝衣橱一致的明信片 -->
      <div class="submit-main">
        <header class="submit-head">
          <h2 class="nz-serif submit-head__title">服装反馈</h2>
          <button
            v-if="editingId"
            type="button"
            class="submit-head__cancel"
            @click="cancelEdit"
          >
            取消编辑
          </button>
        </header>

        <div class="postcard">
          <span class="postcard__script" aria-hidden="true">Postcard</span>

        <el-form
          ref="letterRef"
          :model="letterForm"
          :rules="letterRules"
          label-position="top"
          class="postcard__form"
          @submit.prevent="submitLetter"
        >
          <div class="postcard__col postcard__col--left">
            <el-form-item label="穿衣照片">
              <div class="postcard__uploader">
                <template v-if="letterForm.photos.length">
                  <div
                    v-for="(photo, index) in letterForm.photos"
                    :key="photo.name + index"
                    class="postcard__photo"
                  >
                    <img :src="photo.url" :alt="photo.name" />
                    <button
                      type="button"
                      class="postcard__photo-remove"
                      aria-label="删除图片"
                      @click="removePhoto(index)"
                    >
                      <span class="postcard__delete-icon"></span>
                    </button>
                  </div>
                  <label
                    v-if="letterForm.photos.length < MAX_PHOTOS"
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
            <el-form-item label="来信类型" prop="type">
              <el-radio-group v-model="letterForm.type" class="postcard__radios">
                <el-radio v-for="item in letterTypes" :key="item" :value="item">
                  {{ item }}
                </el-radio>
              </el-radio-group>
            </el-form-item>

            <el-form-item label="想说的话" prop="content" class="postcard__story">
              <el-input
                v-model="letterForm.content"
                type="textarea"
                :rows="4"
                :maxlength="MAX_CONTENT"
                show-word-limit
                placeholder="例如：我个子比较小，希望有一款短一些的衬衫，肩宽不要太大……"
              />
            </el-form-item>

            <el-form-item label="购买的商品">
              <el-select
                v-model="letterForm.productId"
                filterable
                clearable
                placeholder="选择购买的商品（选填）"
                popper-class="postcard-select-popper"
                class="postcard__select"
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
              <el-checkbox v-model="letterForm.allowPublic">
                公开发布，允许展示在官网首页或南枝来信
              </el-checkbox>
            </div>

            <button type="button" class="postcard__btn" @click="submitLetter">
              <el-icon><Promotion /></el-icon>
              <span>{{ editingId ? '保存修改' : '寄出这封信' }}</span>
            </button>
          </div>
        </el-form>
      </div>
      </div>
    </ActiveBox>

    <!-- 本期来信 -->
    <section id="letters-wall" class="nz-container records">
      <header class="records__head">
        <span class="records__head-side" aria-hidden="true"></span>
        <h2 class="nz-title">本期来信</h2>
        <div class="records__only">
          <span>只看我的</span>
          <el-switch v-model="onlyMine" size="small" />
        </div>
      </header>

      <div v-if="visibleLetters.length" class="letter-wall">
        <article v-for="item in visibleLetters" :key="item.id" class="letter">
          <span class="letter__stamp" aria-hidden="true">
            <i>南枝</i>
          </span>
          <span class="letter__postmark" aria-hidden="true">NANZHI · 来信</span>

          <header class="letter__head">
            <span class="letter__type">{{ item.type }}</span>
            <span v-if="item.productName" class="letter__product">
              关于「{{ item.productName }}」
            </span>
          </header>

          <div class="letter__body">
            <p class="letter__name">{{ item.nickname || '匿名' }}：</p>
            <p class="letter__content">{{ item.content }}</p>

            <div v-if="item.photoUrls?.length" class="letter__photos">
              <img
                v-for="(url, index) in item.photoUrls"
                :key="index"
                :src="url"
                :alt="`${item.nickname || '匿名'} 的照片`"
              />
            </div>

            <p class="letter__date">{{ formatDate(item.createdAt) }}</p>

            <p v-if="item.reply" class="letter__reply">
              <span class="letter__reply-label">南枝回复：</span>
              <span class="letter__reply-content">{{ item.reply }}</span>
            </p>
          </div>

          <div v-if="isMine(item)" class="letter__actions">
            <button type="button" class="letter__action" @click="editLetter(item)">编辑</button>
            <span class="letter__action-sep">/</span>
            <button type="button" class="letter__action" @click="removeLetter(item)">删除</button>
          </div>
        </article>
      </div>

      <p v-else class="records__empty">
        {{ onlyMine ? '你还没有写过信。' : '还没有收到来信。' }}
      </p>
    </section>
  </div>
</template>

<style scoped>
/* Hero */
.hero {
  padding: 0;
  background: transparent;
  border: 0;
}

.hero__inner {
  display: block;
}

.hero__title {
  margin-top: 0;
  font-size: clamp(30px, 3.2vw, 46px);
  line-height: 1.34;
  letter-spacing: 0.08em;
}

.hero__desc {
  max-width: none;
  margin-top: 16px;
  font-size: 13.5px;
  line-height: 2.1;
  color: var(--nz-ink-soft);
}

.stats {
  display: flex;
  gap: clamp(20px, 3vw, 40px);
  margin-top: 22px;
}

.stats li {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stats strong {
  font-size: 26px;
  font-weight: 400;
  color: var(--nz-brown);
}

.stats span {
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--nz-muted);
}

/* 布局：左侧活动说明与右侧插槽尺寸全部由 activeBox 组件固定 */
/* 布局：明信片宽度跟随 activeBox 插槽固定尺寸 */
.letters__layout {
  --postcard-w: var(--active-box-slot-w);
}

/* 右侧标题行：与南枝衣橱一致 */
.submit-main {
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

.submit-head__cancel {
  flex: none;
  margin-left: 12px;
  padding: 0;
  border: 0;
  background: none;
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--nz-muted);
  cursor: pointer;
  transition: color 0.25s var(--nz-ease);
}

.submit-head__cancel:hover {
  color: var(--nz-brown);
}

/* ================= 明信片（与南枝衣橱一致） ================= */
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

.postcard__form :deep(.el-select__wrapper:hover),
.postcard__form :deep(.el-select__wrapper.is-focused) {
  background: rgba(255, 253, 248, 0.52);
  box-shadow: 0 0 0 1px rgba(193, 166, 146, 0.55) inset;
}

.postcard__form :deep(.el-form-item__error) {
  padding-top: 3px;
  font-size: 11px;
  letter-spacing: 0.02em;
  color: #b3443a;
}

/* 来信类型：明信片风单选 */
.postcard__form :deep(.el-radio-group) {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 14px;
}

.postcard__form :deep(.el-radio) {
  height: auto;
  margin-right: 0;
}

.postcard__form :deep(.el-radio__inner) {
  border-color: #c1a996;
  background: rgba(255, 253, 248, 0.6);
}

.postcard__form :deep(.el-radio__label) {
  padding-left: 6px;
  font-size: 12px;
  letter-spacing: 0.04em;
  color: #5b4a3e;
}

.postcard__form :deep(.el-radio.is-checked .el-radio__inner) {
  border-color: var(--nz-brown);
  background: var(--nz-brown);
}

.postcard__form :deep(.el-radio.is-checked .el-radio__label) {
  color: var(--nz-brown);
}

/* 图片上传 */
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

/* 寄出按钮 */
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

/* 矮屏压缩，保证明信片完整显示 */
@media (max-height: 820px) {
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

/* 移动端：改为纸张卡片，单列表单（同南枝衣橱） */
@media (max-width: 900px) {
  .letters__layout {
    --postcard-w: min(560px, 92vw);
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

/* 侧栏 */
.side {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.side__block {
  padding: clamp(20px, 2.6vw, 28px);
  border: 1px solid var(--nz-line);
  background: rgba(255, 255, 255, 0.6);
}

.side__title {
  margin-top: 10px;
  font-size: 19px;
  font-weight: 400;
  letter-spacing: 0.1em;
}

.steps {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 18px;
}

.steps li {
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr);
  gap: 8px;
}

.steps__no {
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--nz-clay);
  padding-top: 3px;
}

.steps h4 {
  font-size: 12.5px;
  font-weight: 500;
  letter-spacing: 0.1em;
}

.steps p {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.9;
  color: var(--nz-ink-soft);
}

.side__card {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 12px;
  align-items: center;
  padding: clamp(20px, 2.6vw, 28px);
  background: var(--nz-cream);
  border: 1px solid rgba(74, 59, 50, 0.12);
  transition: all 0.35s var(--nz-ease);
}

.side__card:hover {
  background: #fff;
  transform: translateY(-2px);
}

.side__card > .el-icon:first-child {
  color: var(--nz-clay);
}

.side__card h4 {
  font-size: 15px;
  font-weight: 400;
  letter-spacing: 0.1em;
}

.side__card p {
  margin-top: 4px;
  font-size: 11.5px;
  line-height: 1.8;
  color: var(--nz-ink-soft);
}

.side__block--note {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 10px;
  align-items: start;
  background: transparent;
  color: var(--nz-muted);
}

.side__block--note .el-icon {
  margin-top: 3px;
}

/* ================= 本期来信：实体信件墙 ================= */
.records {
  /* 信件 + 标题 + 头部高度刚好占满一屏 */
  --records-pad-top: clamp(16px, 2.2vh, 28px);
  --records-pad-bottom: clamp(14px, 2vh, 24px);
  --records-head-h: 34px;
  --records-head-gap: clamp(14px, 1.8vh, 22px);

  min-height: calc(100vh - var(--nz-header-h));
  padding-top: var(--records-pad-top);
  padding-bottom: var(--records-pad-bottom);
}

@supports (height: 1dvh) {
  .records {
    min-height: calc(100dvh - var(--nz-header-h));
  }
}

.records__head {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 16px;
  height: var(--records-head-h);
  margin-bottom: var(--records-head-gap);
}

.records__head .nz-title {
  margin: 0;
  text-align: center;
  font-size: clamp(20px, 2vw, 24px);
}

/* 只看我的 */
.records__only {
  justify-self: end;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  letter-spacing: 0.1em;
  color: var(--nz-muted);
}

.records__empty {
  padding: 32px 0;
  text-align: center;
  font-size: 12.5px;
  letter-spacing: 0.06em;
  color: var(--nz-muted);
}

/* 每封信高度固定：占满一屏剩余高度 */
.letter-wall {
  --letter-h: calc(
    100vh - var(--nz-header-h) - var(--records-pad-top) - var(--records-head-h) -
      var(--records-head-gap) - var(--records-pad-bottom)
  );
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: var(--letter-h);
  gap: clamp(22px, 2.6vw, 36px);
  align-items: stretch;
}

@supports (height: 1dvh) {
  .letter-wall {
    --letter-h: calc(
      100dvh - var(--nz-header-h) - var(--records-pad-top) - var(--records-head-h) -
        var(--records-head-gap) - var(--records-pad-bottom)
    );
  }
}

/* 一封信：横线纸 + 邮票 + 邮戳 */
.letter {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 46px 26px 20px;
  border: 1px solid #e7d9c8;
  background-color: #fffdf8;
  background-image: repeating-linear-gradient(
    to bottom,
    transparent 0 25px,
    rgba(193, 166, 146, 0.16) 25px 26px
  );
  box-shadow:
    0 18px 40px rgba(74, 59, 50, 0.08),
    inset 0 0 46px rgba(232, 217, 199, 0.32);
  overflow: hidden;
  transform: rotate(-0.35deg);
  transition:
    transform 0.35s var(--nz-ease),
    box-shadow 0.35s var(--nz-ease);
}

.letter:nth-child(even) {
  transform: rotate(0.4deg);
}

.letter:nth-child(3n) {
  transform: rotate(0.7deg);
}

.letter:hover {
  transform: rotate(0) translateY(-3px);
  box-shadow:
    0 24px 54px rgba(74, 59, 50, 0.12),
    inset 0 0 46px rgba(232, 217, 199, 0.32);
}

/* 邮票 */
.letter__stamp {
  position: absolute;
  top: 14px;
  right: 16px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 54px;
  border: 1px dashed #c9a98f;
  background: repeating-linear-gradient(135deg, #f6ece0 0 6px, #fdf8f1 6px 12px);
  box-shadow: inset 0 0 0 3px #fffdf8;
  transform: rotate(6deg);
  pointer-events: none;
}

.letter__stamp i {
  font-style: normal;
  writing-mode: vertical-rl;
  font-family: var(--nz-serif);
  font-size: 12px;
  letter-spacing: 0.22em;
  color: #8a6753;
}

/* 邮戳 */
.letter__postmark {
  position: absolute;
  top: 16px;
  left: 22px;
  padding: 3px 10px;
  border: 1px dashed rgba(163, 130, 108, 0.5);
  border-radius: 999px;
  font-size: 9px;
  letter-spacing: 0.22em;
  color: rgba(138, 103, 83, 0.65);
  transform: rotate(-4deg);
  pointer-events: none;
}

.letter__head {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 10px;
  margin-bottom: 12px;
  padding-bottom: 10px;
  border-bottom: 1px dashed rgba(163, 130, 108, 0.4);
}

.letter__type {
  padding: 2px 9px;
  border: 1px solid rgba(178, 146, 124, 0.5);
  border-radius: 999px;
  background: rgba(246, 236, 224, 0.65);
  font-size: 10px;
  letter-spacing: 0.12em;
  color: #8a6753;
}

.letter__product {
  font-size: 11px;
  letter-spacing: 0.06em;
  color: var(--nz-muted);
}

/* 正文：称呼在上、内容首行缩进两字 */
.letter__body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
}

.letter__name {
  flex: none;
  margin-bottom: 2px;
  font-family: 'STXingkai', '华文行楷', 'STKaiti', '华文楷体', 'KaiTi', '楷体', cursive;
  font-size: 17px;
  line-height: 1.7;
  letter-spacing: 0.1em;
  color: #5b4a3e;
}

.letter__content {
  flex: 0 1 auto;
  min-height: 0;
  padding-right: 2px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(163, 130, 108, 0.35) transparent;
  font-family: 'STXingkai', '华文行楷', 'STKaiti', '华文楷体', 'KaiTi', '楷体', cursive;
  font-size: 15px;
  line-height: 26px;
  letter-spacing: 0.02em;
  color: #4c4038;
  text-indent: 2em;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.letter__content::-webkit-scrollbar {
  width: 4px;
}

.letter__content::-webkit-scrollbar-thumb {
  background: rgba(163, 130, 108, 0.35);
  border-radius: 2px;
}

.letter__photos {
  flex: none;
  display: flex;
  gap: 8px;
  height: 84px;
  margin-top: 12px;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
}

.letter__photos::-webkit-scrollbar {
  display: none;
}

.letter__photos img {
  flex: none;
  width: 84px;
  height: 84px;
  padding: 3px;
  border: 1px solid rgba(193, 166, 146, 0.45);
  background: #fffdf8;
  box-shadow: 0 4px 10px rgba(74, 59, 50, 0.08);
  object-fit: cover;
}

.letter__date {
  flex: none;
  margin-top: 12px;
  text-align: right;
  font-family: 'STXingkai', '华文行楷', 'STKaiti', '华文楷体', 'KaiTi', '楷体', cursive;
  font-size: 14px;
  line-height: 1.6;
  letter-spacing: 0.1em;
  color: #8a6753;
}

/* 日期下面的回复：写成信纸上的另一段字，不加卡片框 */
.letter__reply {
  flex: none;
  margin-top: 10px;
  font-family: var(--nz-serif);
  font-size: 13px;
  line-height: 26px;
  letter-spacing: 0.02em;
  color: #6b5343;
}

.letter__reply-label {
  margin-right: 2px;
  font-size: 12px;
  letter-spacing: 0.08em;
  color: #8a6753;
}

.letter__reply-content {
  color: #6b5343;
}

/* 我写的信：编辑 / 删除 */
.letter__actions {
  position: absolute;
  right: 22px;
  bottom: 14px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  opacity: 0.55;
  transition: opacity 0.25s var(--nz-ease);
}

.letter:hover .letter__actions,
.letter:focus-within .letter__actions {
  opacity: 1;
}

@media (hover: none) {
  .letter__actions {
    opacity: 1;
  }
}

.letter__action {
  padding: 2px 2px;
  border: 0;
  background: none;
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--nz-muted);
  cursor: pointer;
  transition: color 0.25s var(--nz-ease);
}

.letter__action:hover {
  color: var(--nz-brown);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.letter__action-sep {
  font-size: 10px;
  color: rgba(138, 103, 83, 0.45);
}

@media (max-width: 1024px) {
  .hero__inner {
    grid-template-columns: 1fr;
    align-items: start;
  }
}

@media (max-width: 900px) {
  .letter-wall {
    grid-template-columns: 1fr;
  }

  .letter {
    padding: 44px 20px 18px;
  }
}

@media (max-width: 560px) {
  .stats {
    gap: 24px;
  }
}
</style>
