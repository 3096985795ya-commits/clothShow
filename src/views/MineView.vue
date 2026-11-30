<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, ArrowRight, Lock, ShoppingBag, Clock, ChatLineRound } from '@element-plus/icons-vue'

import ProductVisual from '@/components/ProductVisual.vue'
import ProductCard from '@/components/ProductCard.vue'
import OrderHistoryDrawer from '@/views/HistoryOrder.vue'
import { products } from '@/data/products'
import { useCartStore } from '@/stores/cart'
import { useHistoryStore } from '@/stores/history'
import { useSubmissionStore } from '@/stores/submissions'
import { useUserStore } from '@/stores/user'
import { formatDate, formatPrice, maskPhone } from '@/utils'
import logoUrl from '@/assets/img/logo.webp'

const route = useRoute()
const router = useRouter()
const cart = useCartStore()
const history = useHistoryStore()
const submissions = useSubmissionStore()
const user = useUserStore()

const redirectTarget = computed(() => {
  const redirect = route.query.redirect
  return typeof redirect === 'string' && redirect.startsWith('/') ? redirect : '/'
})

/* ================= 登录 ================= */
const loginRef = ref()
const loginForm = reactive({ phone: '', code: '' })
const agreed = ref(false)
const codeSent = ref(false)
const countdown = ref(0)
let timer = null

const loginRules = {
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '手机号格式看起来不对', trigger: 'blur' },
  ],
  code: [
    { required: true, message: '请输入验证码', trigger: 'blur' },
    { len: 6, message: '验证码为 6 位数字', trigger: 'blur' },
  ],
}

function sendCode() {
  if (countdown.value > 0) return
  if (!/^1[3-9]\d{9}$/.test(loginForm.phone)) {
    ElMessage({ message: '请先输入正确的手机号', type: 'warning' })
    return
  }
  codeSent.value = true
  loginForm.code = '888888'
  countdown.value = 60
  ElMessage({
    message: '演示环境验证码为 888888，已自动填入',
    type: 'success',
    duration: 3000,
  })
  timer = setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0) clearInterval(timer)
  }, 1000)
}

async function submitLogin() {
  if (!agreed.value) {
    ElMessage({ message: '请先阅读并同意《用户协议》与《隐私政策》', type: 'warning' })
    return
  }
  const valid = await loginRef.value?.validate().catch(() => false)
  if (!valid) return

  user.login(loginForm.phone)
  ElMessage({ message: '登录成功', type: 'success', duration: 2400 })
  loginForm.code = ''
  router.replace(redirectTarget.value)
}

function logout() {
  ElMessageBox.confirm('退出后购物袋与浏览记录会保留在本机。', '退出登录', {
    confirmButtonText: '退出',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      user.logout()
      ElMessage({ message: '已退出登录', duration: 1800 })
    })
    .catch(() => {})
}

/* ================= 历史订单 ================= */
const orderPanelOpen = ref(false)

/* ================= 中心 ================= */
const tabs = computed(() => [
  { key: 'cart', label: '购物车', count: cart.count, icon: ShoppingBag },
  { key: 'history', label: '浏览记录', count: history.count, icon: Clock },
  {
    key: 'records',
    label: '我的互动',
    count: submissions.outfitCount + submissions.letterCount + submissions.feedbackCount,
    icon: ChatLineRound,
  },
])

const activeTab = ref(['cart', 'history', 'records'].includes(route.query.tab) ? route.query.tab : 'cart')

watch(activeTab, (value) => {
  router.replace({ path: '/mine', query: { tab: value } })
})

watch(
  () => route.query.tab,
  (value) => {
    if (['cart', 'history', 'records'].includes(value)) activeTab.value = value
  },
)

const joinedAt = computed(() =>
  user.profile?.joinedAt ? formatDate(user.profile.joinedAt) : '—',
)

const avatarText = computed(() => user.profile?.phone?.slice(-2) || '南')

// 会员中心已移除：已登录用户访问 /mine 直接回首页
onMounted(() => {
  if (user.isLogin) router.replace(redirectTarget.value)
})

// 浏览记录里只存了快照，推荐区需要回查完整商品数据
const recommended = computed(() =>
  history.items
    .map((item) => products.find((product) => product.id === item.id))
    .filter(Boolean)
    .slice(0, 4),
)

function checkout() {
  if (cart.isEmpty) {
    ElMessage({ message: '购物袋还是空的', type: 'warning' })
    return
  }
  ElMessage({
    message: '结算流程为演示，正式环境将接入支付与物流。',
    type: 'success',
    duration: 2600,
  })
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
  <div class="mine">
    <!-- 未登录 -->
    <section v-if="!user.isLogin" class="login">
      <div class="nz-container login__inner">
        <div class="login__visual">
          <div class="login__frame">
            <img :src="logoUrl" alt="南枝 logo" />
          </div>
          <h1 class="nz-serif login__title">以耳倾听，以枝生长</h1>
        </div>

        <div class="login__panel">
          <h2 class="nz-serif login__headline">欢迎回到南枝</h2>
          <p class="login__sub">首次登录将自动创建账户</p>

          <el-form
            ref="loginRef"
            :model="loginForm"
            :rules="loginRules"
            label-position="top"
            class="login__form"
            @submit.prevent="submitLogin"
          >
            <el-form-item label="手机号" prop="phone">
              <el-input
                v-model="loginForm.phone"
                maxlength="11"
                placeholder="请输入手机号"
                :prefix-icon="Lock"
              />
            </el-form-item>

            <el-form-item label="验证码" prop="code">
              <div class="code-row">
                <el-input
                  v-model="loginForm.code"
                  maxlength="6"
                  placeholder="6 位验证码"
                />
                <button
                  type="button"
                  class="code-btn"
                  :disabled="countdown > 0"
                  @click="sendCode"
                >
                  {{ countdown > 0 ? `${countdown}s 后重发` : '获取验证码' }}
                </button>
              </div>
            </el-form-item>

            <button type="button" class="nz-btn login__btn" @click="submitLogin">
              登录
            </button>
          </el-form>

          <div class="login__terms">
            <el-checkbox v-model="agreed" size="small" />
            <p class="login__note">
              登录即表示同意
              <button type="button" class="login__terms-link">《用户协议》</button>
              与
              <button type="button" class="login__terms-link">《隐私政策》</button>。
            </p>
          </div>

          <router-link to="/products" class="nz-link login__link">
            先随便逛逛
            <el-icon><ArrowRight /></el-icon>
          </router-link>
        </div>
      </div>
    </section>

    <!-- 已登录 -->
    <template v-else>
      <section class="profile">
        <div class="nz-container profile__inner">
          <div class="profile__main">
            <div class="profile__avatar nz-serif">{{ avatarText }}</div>
            <div>
              <span class="nz-eyebrow">MEMBER / 会员中心</span>
              <h1 class="nz-serif profile__name">{{ user.profile?.nickname }}</h1>
              <p class="profile__meta">
                {{ maskPhone(user.profile?.phone) }} · {{ user.profile?.level }} · 加入于 {{ joinedAt }}
              </p>
            </div>
          </div>

          <div class="profile__actions">
            <button
              type="button"
              class="nz-btn nz-btn--ghost nz-btn--sm"
              @click="orderPanelOpen = true"
            >
              历史订单
            </button>
            <router-link to="/letters" class="nz-btn nz-btn--ghost nz-btn--sm">
              写一封来信
            </router-link>
            <button class="profile__logout" @click="logout">退出登录</button>
          </div>
        </div>
      </section>

      <div class="nz-container center">
        <nav class="tabs">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            class="tab"
            :class="{ 'tab--active': activeTab === tab.key }"
            @click="activeTab = tab.key"
          >
            <el-icon><component :is="tab.icon" /></el-icon>
            {{ tab.label }}
            <span class="tab__count">{{ tab.count }}</span>
          </button>
        </nav>

        <!-- 购物车 -->
        <div v-if="activeTab === 'cart'" class="panel">
          <template v-if="cart.items.length">
            <div class="cart__list">
              <article v-for="item in cart.items" :key="item.key" class="cart__item">
                <router-link :to="`/products/${item.id}`" class="cart__media">
                  <ProductVisual :tone="item.tone" :variant="item.visual" ratio="3 / 4" />
                </router-link>

                <div class="cart__body">
                  <p class="cart__series">{{ item.series }}系列 · {{ item.en }}</p>
                  <router-link :to="`/products/${item.id}`" class="cart__name">
                    {{ item.name }}
                  </router-link>
                  <p class="cart__spec">{{ item.color }} · {{ item.size }}</p>
                  <p class="cart__price">{{ formatPrice(item.price) }}</p>
                </div>

                <div class="cart__right">
                  <el-input-number
                    :model-value="item.qty"
                    :min="1"
                    :max="99"
                    size="small"
                    @update:model-value="(val) => cart.updateQty(item.key, val)"
                  />
                  <p class="cart__subtotal">{{ formatPrice(item.price * item.qty) }}</p>
                  <button class="cart__remove" @click="cart.remove(item.key)">
                    <el-icon><Delete /></el-icon>
                    移除
                  </button>
                </div>
              </article>
            </div>

            <div class="cart__footer">
              <div>
                <p class="cart__total">
                  合计
                  <strong>{{ formatPrice(cart.total) }}</strong>
                </p>
                <p class="nz-note">满 ¥599 顺丰包邮 · 支持 7 天无理由退换</p>
              </div>
              <div class="cart__footer-actions">
                <router-link to="/products" class="nz-btn nz-btn--ghost nz-btn--sm">
                  继续挑选
                </router-link>
                <button class="nz-btn nz-btn--sm" @click="checkout">去结算</button>
              </div>
            </div>
          </template>

          <el-empty v-else description="购物袋还是空的">
            <router-link to="/products" class="nz-btn nz-btn--ghost nz-btn--sm">
              去挑选衣服
            </router-link>
          </el-empty>
        </div>

        <!-- 浏览记录 -->
        <div v-else-if="activeTab === 'history'" class="panel">
          <template v-if="history.items.length">
            <div class="panel__head">
              <p class="nz-note">最近看过 {{ history.count }} 件 · 最多保留 24 条</p>
              <button class="panel__action" @click="clearHistory">清空记录</button>
            </div>

            <div class="history">
              <article v-for="item in history.items" :key="item.id" class="history__item">
                <router-link :to="`/products/${item.id}`" class="history__media">
                  <ProductVisual :tone="item.tone" :variant="item.visual" ratio="3 / 4" />
                </router-link>
                <div class="history__body">
                  <p class="history__series">{{ item.series }}系列</p>
                  <router-link :to="`/products/${item.id}`" class="history__name">
                    {{ item.name }}
                  </router-link>
                  <p class="history__price">{{ formatPrice(item.price) }}</p>
                  <p class="history__time">{{ formatDate(item.viewedAt) }}</p>
                </div>
                <button class="history__remove" @click="history.remove(item.id)">
                  <el-icon><Delete /></el-icon>
                </button>
              </article>
            </div>
          </template>

          <el-empty v-else description="还没有浏览记录">
            <router-link to="/products" class="nz-btn nz-btn--ghost nz-btn--sm">
              去看看新品
            </router-link>
          </el-empty>
        </div>

        <!-- 我的互动 -->
        <div v-else class="panel records">
          <div class="records__stats">
            <router-link to="/wardrobe" class="stat">
              <strong class="nz-serif">{{ submissions.outfitCount }}</strong>
              <span>穿搭投稿</span>
              <em>去南枝衣橱</em>
            </router-link>
            <router-link to="/letters" class="stat">
              <strong class="nz-serif">{{ submissions.letterCount }}</strong>
              <span>南枝来信</span>
              <em>再写一封</em>
            </router-link>
            <router-link :to="{ path: '/letters', query: { tab: 'feedback' } }" class="stat">
              <strong class="nz-serif">{{ submissions.feedbackCount }}</strong>
              <span>穿着反馈</span>
              <em>补充反馈</em>
            </router-link>
          </div>

          <div class="records__lists">
            <div>
              <h3 class="records__title">最近来信</h3>
              <p v-if="!submissions.letters.length" class="records__empty">还没有写过信。</p>
              <ul v-else class="records__list">
                <li v-for="item in submissions.letters.slice(0, 3)" :key="item.id" class="record">
                  <div class="record__head">
                    <span>{{ item.type }}</span>
                    <span>{{ formatDate(item.createdAt) }}</span>
                  </div>
                  <p>{{ item.content }}</p>
                </li>
              </ul>
            </div>

            <div>
              <h3 class="records__title">最近反馈</h3>
              <p v-if="!submissions.feedbacks.length" class="records__empty">还没有提交反馈。</p>
              <ul v-else class="records__list">
                <li v-for="item in submissions.feedbacks.slice(0, 3)" :key="item.id" class="record">
                  <div class="record__head">
                    <span>{{ item.productName }}</span>
                    <span>{{ formatDate(item.createdAt) }}</span>
                  </div>
                  <p>{{ item.content }}</p>
                </li>
              </ul>
            </div>
          </div>

          <div class="records__recommend">
            <h3 class="records__title">根据你的浏览</h3>
            <div v-if="recommended.length" class="nz-grid">
              <ProductCard
                v-for="item in recommended"
                :key="item.id"
                :product="item"
                :show-quick-add="false"
              />
            </div>
            <p v-else class="records__empty">
              逛过几件衣服后，这里会出现你可能喜欢的款式。
            </p>
          </div>
        </div>
      </div>
    </template>

    <OrderHistoryDrawer v-model="orderPanelOpen" />
  </div>
</template>

<style scoped>
/* ============ 登录 ============ */
.login {
  display: flex;
  align-items: center;
  min-height: 100vh;
  padding: calc(var(--nz-header-h) + clamp(16px, 2.4vw, 32px)) 0 clamp(32px, 5vw, 64px);
  background:
    radial-gradient(60% 60% at 15% 20%, #f5eee5 0%, transparent 65%),
    var(--nz-bg);
}

@supports (min-height: 100dvh) {
  .login {
    min-height: 100dvh;
  }
}

.login__inner {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(24px, 5vw, 80px);
  align-items: center;
}

.login__visual {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.login__frame {
  display: grid;
  place-items: center;
  width: min(100%, 380px);
  aspect-ratio: 1 / 1;
  background: radial-gradient(circle at 50% 45%, #fffdf9, #ebe2d5);
  border-radius: 50% 50% 46% 54% / 48% 52% 48% 52%;
  box-shadow: 0 30px 70px rgba(74, 59, 50, 0.1);
}

.login__frame img {
  width: 56%;
  mix-blend-mode: multiply;
}

.login__title {
  margin-top: 28px;
  font-size: clamp(20px, 2.2vw, 26px);
  letter-spacing: 0.18em;
}

.login__panel {
  padding: clamp(26px, 4vw, 48px);
  background: #fff;
  border: 1px solid var(--nz-line);
}

.login__headline {
  margin-top: 12px;
  font-size: clamp(24px, 2.6vw, 32px);
  letter-spacing: 0.1em;
}

.login__sub {
  margin-top: 6px;
  font-size: 12px;
  color: var(--nz-muted);
}

.login__form {
  margin-top: 28px;
  --el-color-danger: #a9786a;
}

/* 输入框悬浮、聚焦时保持原样 */
.login__form :deep(.el-input__wrapper),
.login__form :deep(.el-input__wrapper:hover),
.login__form :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px var(--nz-line) inset;
}

.code-row {
  display: flex;
  gap: 10px;
  width: 100%;
}

.code-btn {
  flex-shrink: 0;
  min-width: 108px;
  border: 1px solid var(--nz-brown);
  background: transparent;
  color: var(--nz-brown);
  font-size: 12px;
  letter-spacing: 0.06em;
  transition: all 0.3s var(--nz-ease);
}

.code-btn:disabled {
  border-color: var(--nz-line);
  color: var(--nz-muted);
  cursor: not-allowed;
}

.login__btn {
  width: 100%;
  margin-top: 8px;
}

.login__terms {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--nz-line);
}

.login__terms :deep(.el-checkbox) {
  height: auto;
  margin-right: 0;
}

.login__note {
  margin: 0;
  font-size: 12px;
  line-height: 1.9;
  color: var(--nz-muted);
}

.login__terms-link {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.login__link {
  margin-top: 20px;
  padding-bottom: 0;
  border-bottom: 0;
}

/* ============ 会员中心 ============ */
.profile {
  border-bottom: 1px solid var(--nz-line);
  background: linear-gradient(180deg, #f2ece4, var(--nz-bg));
}

.profile__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: calc(var(--nz-header-h) + clamp(32px, 5vw, 56px)) 0 clamp(32px, 5vw, 56px);
}

.profile__main {
  display: flex;
  align-items: center;
  gap: 20px;
}

.profile__avatar {
  display: grid;
  place-items: center;
  width: 68px;
  height: 68px;
  border-radius: 50%;
  background: var(--nz-brown);
  color: #f6f0e8;
  font-size: 19px;
  letter-spacing: 0.06em;
}

.profile__name {
  margin-top: 6px;
  font-size: clamp(22px, 2.6vw, 30px);
  letter-spacing: 0.08em;
}

.profile__meta {
  margin-top: 4px;
  font-size: 11.5px;
  letter-spacing: 0.06em;
  color: var(--nz-muted);
}

.profile__actions {
  display: flex;
  align-items: center;
  gap: 18px;
}

.profile__logout {
  border: 0;
  background: none;
  padding: 0 0 3px;
  font-size: 12px;
  letter-spacing: 0.1em;
  color: var(--nz-muted);
  border-bottom: 1px solid var(--nz-line);
  transition: all 0.3s var(--nz-ease);
}

.center {
  padding-top: clamp(24px, 4vw, 40px);
}

/* 标签 */
.tabs {
  display: flex;
  gap: 8px;
  border-bottom: 1px solid var(--nz-line);
}

.tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 14px 20px;
  border: 0;
  border-bottom: 1px solid transparent;
  background: none;
  font-size: 13px;
  letter-spacing: 0.12em;
  color: var(--nz-muted);
  transition: all 0.3s var(--nz-ease);
}

.tab--active {
  color: var(--nz-ink);
  border-color: var(--nz-brown);
}

.tab__count {
  display: inline-grid;
  place-items: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: var(--nz-cream);
  font-size: 10px;
  color: var(--nz-ink-soft);
}

.panel {
  padding: clamp(20px, 3vw, 32px) 0;
}

.panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 16px;
}

.panel__action {
  border: 0;
  background: none;
  padding: 0;
  font-size: 11.5px;
  color: var(--nz-muted);
  border-bottom: 1px solid var(--nz-line);
}

/* 购物车 */
.cart__list {
  display: flex;
  flex-direction: column;
  border-top: 1px solid var(--nz-line);
}

.cart__item {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr) auto;
  gap: 18px;
  padding: 20px 0;
  border-bottom: 1px solid var(--nz-line);
}

.cart__media {
  display: block;
}

.cart__series {
  font-size: 10.5px;
  letter-spacing: 0.14em;
  color: var(--nz-muted);
}

.cart__name {
  display: inline-block;
  margin-top: 4px;
  font-family: var(--nz-serif);
  font-size: 17px;
  letter-spacing: 0.04em;
}

.cart__spec {
  margin-top: 2px;
  font-size: 12px;
  color: var(--nz-muted);
}

.cart__price {
  margin-top: 8px;
  font-size: 13px;
}

.cart__right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: space-between;
  gap: 8px;
}

.cart__subtotal {
  font-family: var(--nz-serif);
  font-size: 16px;
}

.cart__remove {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 0;
  background: none;
  padding: 0;
  font-size: 11px;
  color: var(--nz-muted);
}

.cart__footer {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  padding-top: 24px;
}

.cart__total {
  font-size: 13px;
  letter-spacing: 0.08em;
}

.cart__total strong {
  margin-left: 10px;
  font-family: var(--nz-serif);
  font-size: 26px;
  font-weight: 400;
}

.cart__footer-actions {
  display: flex;
  gap: 10px;
}

/* 浏览记录 */
.history {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(14px, 2vw, 24px);
}

.history__item {
  position: relative;
}

.history__body {
  padding-top: 10px;
}

.history__series {
  font-size: 10.5px;
  letter-spacing: 0.14em;
  color: var(--nz-muted);
}

.history__name {
  display: block;
  margin-top: 2px;
  font-family: var(--nz-serif);
  font-size: 15px;
}

.history__price {
  margin-top: 4px;
  font-size: 12.5px;
}

.history__time {
  margin-top: 2px;
  font-size: 10.5px;
  color: var(--nz-muted);
}

.history__remove {
  position: absolute;
  top: 8px;
  right: 8px;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border: 0;
  background: rgba(255, 255, 255, 0.85);
  color: var(--nz-ink-soft);
  opacity: 0;
  transition: opacity 0.3s var(--nz-ease);
}

.history__item:hover .history__remove {
  opacity: 1;
}

/* 互动记录 */
.records__stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(14px, 2vw, 24px);
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 22px 24px;
  background: #fff;
  border: 1px solid var(--nz-line);
  transition: all 0.35s var(--nz-ease);
}

.stat:hover {
  border-color: rgba(74, 59, 50, 0.35);
  transform: translateY(-2px);
}

.stat strong {
  font-size: 28px;
  font-weight: 400;
  color: var(--nz-brown);
}

.stat span {
  font-size: 12px;
  color: var(--nz-ink-soft);
}

.stat em {
  margin-top: 8px;
  font-style: normal;
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--nz-muted);
}

.records__lists {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(20px, 3vw, 40px);
  margin-top: 32px;
}

.records__title {
  padding-bottom: 10px;
  border-bottom: 1px solid var(--nz-line);
  font-size: 11.5px;
  font-weight: 500;
  letter-spacing: 0.18em;
  color: var(--nz-ink-soft);
}

.records__empty {
  padding: 18px 0;
  font-size: 12px;
  color: var(--nz-muted);
}

.records__list {
  display: flex;
  flex-direction: column;
}

.record {
  padding: 14px 0;
  border-bottom: 1px solid var(--nz-line);
}

.record__head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 11px;
  color: var(--nz-muted);
}

.record p {
  margin-top: 6px;
  font-size: 12.5px;
  line-height: 1.9;
  color: var(--nz-ink-soft);
}

.records__recommend {
  margin-top: 36px;
  padding-top: 24px;
  border-top: 1px solid var(--nz-line);
}

.records__recommend .nz-grid {
  margin-top: 20px;
}

@media (max-width: 1024px) {
  .login__inner {
    grid-template-columns: 1fr;
  }

  .login__visual {
    display: none;
  }

  .history {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .records__lists {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .profile__inner {
    flex-direction: column;
    align-items: flex-start;
  }

  .tabs {
    overflow-x: auto;
    scrollbar-width: none;
  }

  .tabs::-webkit-scrollbar {
    display: none;
  }

  .tab {
    flex-shrink: 0;
    gap: 6px;
    padding: 12px 10px;
    font-size: 11.5px;
    letter-spacing: 0.06em;
    white-space: nowrap;
  }

  .cart__item {
    grid-template-columns: 76px minmax(0, 1fr);
  }

  .cart__right {
    grid-column: 2;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }

  .cart__footer {
    flex-direction: column;
    align-items: flex-start;
  }

  .cart__footer-actions {
    width: 100%;
  }

  .cart__footer-actions > * {
    flex: 1;
    text-align: center;
  }

  .history {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .records__stats {
    grid-template-columns: 1fr;
  }
}
</style>
