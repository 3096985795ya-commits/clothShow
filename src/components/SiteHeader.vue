<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ShoppingBag, User, ArrowRight } from '@element-plus/icons-vue'

import ShopCar from '@/views/ShopCar.vue'
import OrderHistoryDrawer from '@/views/HistoryOrder.vue'
import BrowseHistory from '@/views/BrowseHistory.vue'
import AccountSettings from '@/views/AccountSettings.vue'
import { useCartStore } from '@/stores/cart'
import { useUserStore } from '@/stores/user'
import logoUrl from '@/assets/img/logo.webp'
import logoTextUrl from '@/assets/img/logo_txt.webp'

const route = useRoute()
const router = useRouter()
const cart = useCartStore()
const user = useUserStore()

// 登录成功后需要继续执行的动作
const AFTER_LOGIN_KEY = 'nanzhi_after_login'
const orderPanelOpen = ref(false)
const historyPanelOpen = ref(false)
const accountPanelOpen = ref(false)

const navs = [
  { label: '首页', to: '/' },
  { label: '服装', to: '/products' },
  { label: '南枝衣橱', to: '/wardrobe' },
  { label: '南枝来信', to: '/letters' },
  { label: '品牌故事', to: '/brand' },
]

const scrolled = ref(false)
const mobileOpen = ref(false)

const transparent = computed(() => !scrolled.value)

function handleScroll() {
  scrolled.value = window.scrollY > 16
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
  handleScroll()
  // 登录页回跳后，若之前是从「历史订单」过来的，直接打开面板
  takeAfterLoginAction()
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})

watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
    // 切页时路由会回到顶部，立即同步头部状态，避免残留旧页面的滚动状态
    handleScroll()
  },
)

function isActive(to) {
  return to === '/' ? route.path === '/' : route.path.startsWith(to)
}

function openOrders() {
  if (user.isLogin) {
    orderPanelOpen.value = true
    return
  }
  // 未登录：先去登录页，登录成功回来后再打开历史订单
  sessionStorage.setItem(AFTER_LOGIN_KEY, 'orders')
  router.push({ path: '/mine', query: { redirect: route.fullPath } })
}

/** 购物袋：未登录直接去登录页 */
function openCart() {
  if (!user.isLogin) {
    ElMessage({ message: '请先登录后再使用购物袋', type: 'warning', duration: 1600 })
    router.push({ path: '/mine', query: { redirect: route.fullPath } })
    return
  }
  cart.drawerOpen = true
}

function takeAfterLoginAction() {
  const pending = sessionStorage.getItem(AFTER_LOGIN_KEY)
  if (!pending) return
  sessionStorage.removeItem(AFTER_LOGIN_KEY)
  if (!user.isLogin) return
  if (pending === 'orders') orderPanelOpen.value = true
  if (pending === 'account') accountPanelOpen.value = true
}

/** 账号设置：需要登录 */
function openAccountSettings() {
  if (user.isLogin) {
    accountPanelOpen.value = true
    return
  }
  sessionStorage.setItem(AFTER_LOGIN_KEY, 'account')
  router.push({ path: '/mine', query: { redirect: route.fullPath } })
}

watch(
  () => user.isLogin,
  (logged) => {
    if (logged) {
      takeAfterLoginAction()
    } else {
      accountPanelOpen.value = false
    }
  },
)

function handleAccountCommand(command) {
  if (command === 'account') {
    router.push('/mine')
  } else if (command === 'logout') {
    user.logout()
    ElMessage({ message: '已退出登录', duration: 1500 })
  } else if (command === 'orders') {
    openOrders()
  } else if (command === 'history') {
    // 浏览记录不需要登录
    historyPanelOpen.value = true
  } else if (command === 'account-settings') {
    openAccountSettings()
  }
}

function logoutFromMobile() {
  mobileOpen.value = false
  user.logout()
  ElMessage({ message: '已退出登录', duration: 1500 })
}
</script>

<template>
  <header
    class="header header--overlay"
    :class="{ 'header--transparent': transparent }"
  >
    <div class="header__bar">
      <div class="header__inner nz-container--wide">
        <button class="icon-btn header__burger" aria-label="打开菜单" @click="mobileOpen = true">
          <svg class="burger-icon" viewBox="0 0 20 14" aria-hidden="true">
            <line x1="0" y1="1" x2="20" y2="1" />
            <line x1="0" y1="7" x2="13" y2="7" />
            <line x1="0" y1="13" x2="20" y2="13" />
          </svg>
        </button>

        <router-link to="/" class="brand">
          <img :src="logoUrl" alt="" class="brand__logo" />
          <span class="brand__word">
            <img :src="logoTextUrl" alt="南枝" class="brand__text" />
            <em class="brand__en">NANZHI</em>
          </span>
        </router-link>

        <nav class="nav">
          <router-link
            v-for="nav in navs"
            :key="nav.to"
            :to="nav.to"
            class="nav__link"
            :class="{ 'nav__link--active': isActive(nav.to) }"
          >
            {{ nav.label }}
          </router-link>
        </nav>

        <div class="actions">
          <button class="icon-btn" aria-label="购物袋" @click="openCart">
            <el-badge
              :value="cart.count"
              :hidden="!user.isLogin || !cart.count"
              :offset="[3, -2]"
            >
              <el-icon :size="17"><ShoppingBag /></el-icon>
            </el-badge>
          </button>

          <el-dropdown
            trigger="click"
            popper-class="nz-dropdown"
            placement="bottom-end"
            @command="handleAccountCommand"
          >
            <button class="icon-btn" :aria-label="user.isLogin ? '账户菜单' : '登录'">
              <el-icon :size="17"><User /></el-icon>
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-if="!user.isLogin" command="account">
                  登录
                </el-dropdown-item>
                <el-dropdown-item v-else command="logout">
                  退出登录
                </el-dropdown-item>
                <el-dropdown-item command="orders">历史订单</el-dropdown-item>
                <el-dropdown-item command="history">浏览记录</el-dropdown-item>
                <el-dropdown-item command="account-settings">账号设置</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>
    </div>
  </header>

  <ShopCar />
  <OrderHistoryDrawer v-model="orderPanelOpen" />
  <BrowseHistory v-model="historyPanelOpen" />
  <AccountSettings v-model="accountPanelOpen" />

  <el-drawer v-model="mobileOpen" direction="ltr" size="76%" :with-header="false">
    <div class="mobile">
      <div class="mobile__brand">
        <img :src="logoUrl" alt="" class="brand__logo" />
        <span class="mobile__brand-word">
          <img :src="logoTextUrl" alt="南枝" class="mobile__brand-text" />
          <em class="mobile__brand-en">NANZHI</em>
        </span>
      </div>
      <nav class="mobile__nav">
        <router-link
          v-for="nav in navs"
          :key="nav.to"
          :to="nav.to"
          class="mobile__link"
          :class="{ 'mobile__link--active': isActive(nav.to) }"
        >
          {{ nav.label }}
          <el-icon><ArrowRight /></el-icon>
        </router-link>
      </nav>
      <div class="mobile__footer">
        <button class="mobile__action" @click="mobileOpen = false; openCart()">
          购物袋（{{ cart.count }}）
        </button>
        <button
          v-if="user.isLogin"
          class="mobile__action mobile__action--ghost"
          @click="logoutFromMobile"
        >
          退出登录
        </button>
        <button
          v-else
          class="mobile__action mobile__action--ghost"
          @click="mobileOpen = false; router.push('/mine')"
        >
          登录 / 注册
        </button>
        <button
          class="mobile__action mobile__action--ghost"
          @click="mobileOpen = false; openOrders()"
        >
          历史订单
        </button>
        <button
          class="mobile__action mobile__action--ghost"
          @click="mobileOpen = false; historyPanelOpen = true"
        >
          浏览记录
        </button>
        <button
          class="mobile__action mobile__action--ghost"
          @click="mobileOpen = false; openAccountSettings()"
        >
          账号设置
        </button>
        <p class="nz-note">向阳而生，因你而丰盛。</p>
      </div>
    </div>
  </el-drawer>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 900;
  background: rgba(250, 248, 245, 0.94);
  backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--nz-line);
}

.header--transparent {
  background: transparent;
  border-color: transparent;
  backdrop-filter: none;
}

/* 首页顶部：头部浮在 Banner 之上，不占布局高度 */
.header--overlay {
  position: fixed;
  left: 0;
  right: 0;
}

.header__inner {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 24px;
  height: var(--nz-header-h);
}

.icon-btn.header__burger {
  display: none;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  cursor: default;
}

.brand__logo {
  width: 34px;
  height: 34px;
  object-fit: contain;
  mix-blend-mode: multiply;
}

.brand__word {
  display: flex;
  flex-direction: column;
}

.brand__text {
  height: 38px;
  width: auto;
  margin-left: -2px;
  mix-blend-mode: multiply;
}

.brand__en {
  margin-top: -4px;
  font-style: normal;
  font-size: 9px;
  letter-spacing: 0.34em;
  line-height: 1.4;
  color: var(--nz-muted);
}

.nav {
  display: flex;
  justify-content: center;
  gap: clamp(16px, 2.6vw, 40px);
}

.nav__link {
  position: relative;
  padding: 6px 0;
  font-size: 13px;
  letter-spacing: 0.16em;
  color: var(--nz-ink-soft);
  transition: color 0.3s var(--nz-ease);
}

.nav__link::after {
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

.nav__link:hover {
  color: var(--nz-ink);
}

.nav__link:hover::after,
.nav__link--active::after {
  transform: scaleX(1);
}

.nav__link--active {
  color: var(--nz-ink);
}

.actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border: 0;
  background: transparent;
  color: var(--nz-ink);
  transition: color 0.3s var(--nz-ease);
}

.icon-btn :deep(.el-badge__content) {
  background: var(--nz-brown);
  border: 0;
  font-size: 10px;
  height: 15px;
  line-height: 15px;
  padding: 0 5px;
}

.burger-icon {
  width: 19px;
  height: 14px;
  stroke: currentColor;
  stroke-width: 1.3;
  fill: none;
}

/* 移动端菜单 */
.mobile {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 8px 4px;
}

.mobile__brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--nz-line);
}

.mobile__brand-word {
  display: flex;
  flex-direction: column;
}

.mobile__brand-text {
  height: 34px;
  width: auto;
  mix-blend-mode: multiply;
}

.mobile__brand-en {
  margin-top: -4px;
  font-style: normal;
  font-size: 8px;
  letter-spacing: 0.3em;
  color: var(--nz-muted);
}

.mobile__nav {
  display: flex;
  flex-direction: column;
  padding: 16px 0;
}

.mobile__link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 4px;
  font-family: var(--nz-serif);
  font-size: 18px;
  letter-spacing: 0.1em;
  border-bottom: 1px solid var(--nz-line);
}

.mobile__link--active {
  color: var(--nz-brown);
}

.mobile__footer {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 24px;
}

.mobile__action {
  width: 100%;
  min-height: 44px;
  border: 1px solid var(--nz-brown);
  background: var(--nz-brown);
  color: #fff;
  font-size: 13px;
  letter-spacing: 0.12em;
}

.mobile__action--ghost {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  color: var(--nz-brown);
}

.mobile__footer .nz-note {
  margin-top: 8px;
  text-align: center;
}

@media (max-width: 1024px) {
  .nav {
    gap: 18px;
  }

  .nav__link {
    letter-spacing: 0.1em;
  }
}

@media (max-width: 900px) {
  .header__inner {
    grid-template-columns: auto 1fr auto;
    gap: 8px;
  }

  .icon-btn.header__burger {
    display: inline-flex;
  }

  .nav {
    display: none;
  }

  .brand {
    justify-self: center;
  }

  .brand__logo {
    width: 30px;
    height: 30px;
  }

  .brand__text {
    height: 32px;
  }

  .brand__en {
    font-size: 8px;
  }

  .actions {
    gap: 0;
  }

  .icon-btn {
    width: 34px;
    height: 34px;
  }
}
</style>

<style>
/* 右上角账户下拉菜单（teleport 到 body，需全局样式） */
.nz-dropdown.el-popper {
  padding: 0;
  border: 1px solid var(--nz-line);
  border-radius: 0;
  background: #faf8f5;
  box-shadow: 0 12px 30px rgba(74, 59, 50, 0.08);
}

.nz-dropdown .el-dropdown-menu {
  padding: 4px 0;
  background: transparent;
}

.nz-dropdown .el-dropdown-menu__item {
  padding: 8px 18px;
  font-size: 12px;
  letter-spacing: 0.08em;
  color: var(--nz-ink-soft);
}

.nz-dropdown .el-dropdown-menu__item:not(.is-disabled):hover,
.nz-dropdown .el-dropdown-menu__item:not(.is-disabled):focus {
  background: rgba(74, 59, 50, 0.06);
  color: var(--nz-brown);
}
</style>

