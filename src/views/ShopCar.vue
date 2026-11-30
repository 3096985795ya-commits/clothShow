<script setup>
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete } from '@element-plus/icons-vue'

import SidebarBox from '@/components/SidebarBox.vue'
import ProductVisual from '@/components/ProductVisual.vue'
import { products } from '@/data/products'
import { useCartStore } from '@/stores/cart'
import { useUserStore } from '@/stores/user'
import { formatPrice } from '@/utils'

const cart = useCartStore()
const user = useUserStore()
const router = useRouter()

const productIndex = new Map(products.map((item) => [item.id, item]))

function imageOf(item) {
  const product = productIndex.get(item.id)
  return product?.images?.[0] || product?.image || ''
}

function changeQty(item, step) {
  cart.updateQty(item.key, item.qty + step)
}

const payments = [
  { label: '微信支付', value: 'wechat' },
  { label: '支付宝', value: 'alipay' },
]
const payment = ref('wechat')

/* ============ 收货地址 ============ */
const addresses = ref([
  {
    id: 1,
    name: user.profile?.nickname || '南枝用户',
    phone: user.profile?.phone || '138 0000 8888',
    detail: '浙江省杭州市拱墅区丝联 166 创意园 B-3',
    isDefault: true,
  },
])
const selectedAddressId = ref(
  addresses.value.find((item) => item.isDefault)?.id ?? addresses.value[0]?.id ?? null,
)
const selectedAddress = computed(
  () =>
    addresses.value.find((item) => item.id === selectedAddressId.value) ||
    addresses.value.find((item) => item.isDefault) ||
    addresses.value[0],
)

const sortedAddresses = computed(() =>
  [...addresses.value].sort((a, b) => Number(b.isDefault) - Number(a.isDefault)),
)

const addressDialogOpen = ref(false)
const addressFormOpen = ref(false)
const editingAddressId = ref(null)
const addressForm = reactive({ name: '', phone: '', detail: '', isDefault: false })

function openAddressManager() {
  addressDialogOpen.value = true
}

function startAddAddress() {
  editingAddressId.value = null
  addressForm.name = ''
  addressForm.phone = ''
  addressForm.detail = ''
  addressForm.isDefault = addresses.value.length === 0
  addressFormOpen.value = true
}

function startEditAddress(addr) {
  editingAddressId.value = addr.id
  addressForm.name = addr.name
  addressForm.phone = addr.phone
  addressForm.detail = addr.detail
  addressForm.isDefault = addr.isDefault
  addressFormOpen.value = true
}

function saveAddress() {
  if (!addressForm.name.trim() || !addressForm.phone.trim() || !addressForm.detail.trim()) {
    ElMessage({ message: '请完整填写收货人、手机号和详细地址', type: 'warning' })
    return
  }

  if (editingAddressId.value) {
    const target = addresses.value.find((item) => item.id === editingAddressId.value)
    if (target) {
      target.name = addressForm.name
      target.phone = addressForm.phone
      target.detail = addressForm.detail
      if (addressForm.isDefault) {
        setDefaultAddress(target.id)
      } else if (target.isDefault) {
        target.isDefault = false
        if (!addresses.value.some((item) => item.isDefault) && addresses.value[0]) {
          addresses.value[0].isDefault = true
        }
      }
      selectedAddressId.value = target.id
    }
  } else {
    const id = Date.now()
    addresses.value.push({
      id,
      name: addressForm.name,
      phone: addressForm.phone,
      detail: addressForm.detail,
      isDefault: false,
    })
    if (addressForm.isDefault || addresses.value.length === 1) {
      setDefaultAddress(id)
    }
    selectedAddressId.value = id
  }

  addressFormOpen.value = false
  ElMessage({ message: '收货地址已保存', duration: 1500 })
}

function removeAddress(id) {
  addresses.value = addresses.value.filter((item) => item.id !== id)
  if (addresses.value.length && !addresses.value.some((item) => item.isDefault)) {
    addresses.value[0].isDefault = true
  }
  if (!addresses.value.some((item) => item.id === selectedAddressId.value)) {
    selectedAddressId.value =
      (addresses.value.find((item) => item.isDefault) || addresses.value[0])?.id ?? null
  }
}

function setDefaultAddress(id) {
  addresses.value.forEach((item) => {
    item.isDefault = item.id === id
  })
}

function selectAddress(addr) {
  selectedAddressId.value = addr.id
  addressDialogOpen.value = false
}

/* ============ 结算 ============ */
const payDialogOpen = ref(false)
let payTimer = 0

const qrCells = (() => {
  const size = 21
  const cells = []
  const inFinder = (x, y) =>
    (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7)
  let seed = 20260601
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (inFinder(x, y)) continue
      seed = (seed * 1103515245 + 12345) % 2147483648
      if (seed % 100 < 45) cells.push([x, y])
    }
  }
  return cells
})()

const payLabel = computed(() => (payment.value === 'alipay' ? '支付宝' : '微信'))

function checkout() {
  if (cart.isEmpty) return
  if (!user.isLogin) {
    cart.drawerOpen = false
    ElMessage({ message: '请先登录后再结算', type: 'warning', duration: 1800 })
    router.push({ path: '/mine' })
    return
  }
  payDialogOpen.value = true
  window.clearTimeout(payTimer)
  payTimer = window.setTimeout(() => {
    payDialogOpen.value = false
    payTimer = 0
    cart.clear()
    cart.drawerOpen = false
    ElMessage({ message: '支付成功', type: 'success', duration: 2000 })
  }, 5000)
}

function cancelPayment() {
  if (payTimer) {
    window.clearTimeout(payTimer)
    payTimer = 0
  }
}

onBeforeUnmount(() => {
  window.clearTimeout(payTimer)
})

function clearCart() {
  ElMessageBox.confirm('确定清空购物袋吗？', '清空购物袋', {
    confirmButtonText: '清空',
    cancelButtonText: '再想想',
    type: 'warning',
  })
    .then(() => {
      cart.clear()
      ElMessage({ message: '购物袋已清空', duration: 1500 })
    })
    .catch(() => {})
}

// 打开购物袋时，滚动位置由 SidebarBox 统一处理
</script>

<template>
  <SidebarBox v-model="cart.drawerOpen" name="购物袋">
    <div class="drawer">
      <div v-if="cart.isEmpty" class="drawer__empty">
        <el-empty description="购物袋还是空的">
          <button
            class="nz-btn nz-btn--ghost nz-btn--sm"
            @click="cart.drawerOpen = false; router.push('/products')"
          >
            去挑选衣服
          </button>
        </el-empty>
      </div>

      <template v-else>
        <div class="list-head">
          <span>共 {{ cart.count }} 件</span>
          <button type="button" class="list-head__clear" @click="clearCart">
            清空购物袋
          </button>
        </div>

        <ul class="list">
          <li v-for="item in cart.items" :key="item.key" class="item">
            <router-link
              :to="`/products/${item.id}`"
              class="item__media"
              @click="cart.drawerOpen = false"
            >
              <ProductVisual
                :image="imageOf(item)"
                :tone="item.tone"
                :variant="item.visual"
                ratio="3 / 4"
              />
            </router-link>

            <div class="item__body">
              <p class="item__series">{{ item.series }}系列</p>

              <div class="item__name-row">
                <h4 class="item__name">{{ item.name }}</h4>
                <button
                  class="item__remove"
                  aria-label="移除"
                  @click="cart.remove(item.key)"
                >
                  <el-icon><Delete /></el-icon>
                </button>
              </div>

              <div class="item__spec-row">
                <p class="item__spec">{{ item.color }} · {{ item.size }}</p>
                <div class="qty">
                  <span class="qty__label">数量</span>
                  <div class="qty__control">
                    <button
                      type="button"
                      class="qty__btn"
                      aria-label="减少数量"
                      @click="changeQty(item, -1)"
                    >
                      −
                    </button>
                    <span class="qty__value">{{ item.qty }}</span>
                    <button
                      type="button"
                      class="qty__btn"
                      aria-label="增加数量"
                      @click="changeQty(item, 1)"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <span class="item__price">{{ formatPrice(item.price * item.qty) }}</span>
            </div>
          </li>
        </ul>

        <div class="summary">
          <section class="drawer-block drawer-block--address">
            <div class="drawer-block__head">
              <span class="drawer-block__label">收货地址</span>
              <button
                type="button"
                class="drawer-block__action"
                @click="openAddressManager"
              >
                地址管理
              </button>
            </div>

            <template v-if="selectedAddress">
              <p class="drawer-block__value">
                {{ selectedAddress.name }} · {{ selectedAddress.phone }}
                <span v-if="selectedAddress.isDefault" class="drawer-block__tag">默认</span>
              </p>
              <p class="drawer-block__value drawer-block__value--sub">
                {{ selectedAddress.detail }}
              </p>
            </template>
            <p v-else class="drawer-block__value">暂无收货地址</p>
          </section>

          <section class="drawer-block">
            <span class="drawer-block__label">支付方式</span>
            <div class="payments">
              <button
                v-for="item in payments"
                :key="item.value"
                type="button"
                class="payment"
                :class="{ 'payment--on': payment === item.value }"
                @click="payment = item.value"
              >
                {{ item.label }}
              </button>
            </div>
          </section>

          <div class="summary__row">
            <span>商品合计</span>
            <strong>{{ formatPrice(cart.total) }}</strong>
          </div>

          <button class="nz-btn summary__btn" @click="checkout">去结算</button>
        </div>
      </template>
    </div>

    <el-dialog
      v-model="payDialogOpen"
      class="pay-dialog"
      title="收款二维码"
      width="320px"
      align-center
      append-to-body
      @close="cancelPayment"
    >
      <div class="pay">
        <p class="pay__amount">{{ formatPrice(cart.total) }}</p>
        <div class="pay__qr">
          <svg viewBox="0 0 21 21" role="img" aria-label="收款二维码">
            <rect width="21" height="21" fill="#fff" />
            <g fill="#2c2621">
              <rect x="0" y="0" width="7" height="7" />
              <rect x="14" y="0" width="7" height="7" />
              <rect x="0" y="14" width="7" height="7" />
              <rect
                v-for="(cell, index) in qrCells"
                :key="index"
                :x="cell[0]"
                :y="cell[1]"
                width="1"
                height="1"
              />
            </g>
            <g fill="#fff">
              <rect x="1" y="1" width="5" height="5" />
              <rect x="15" y="1" width="5" height="5" />
              <rect x="1" y="15" width="5" height="5" />
            </g>
            <g fill="#2c2621">
              <rect x="2" y="2" width="3" height="3" />
              <rect x="16" y="2" width="3" height="3" />
              <rect x="2" y="16" width="3" height="3" />
            </g>
          </svg>
        </div>
        <p class="pay__text">请使用{{ payLabel }}扫码支付</p>
        <p class="pay__note">演示环境，5 秒后自动完成支付</p>
      </div>
    </el-dialog>

    <el-dialog
      v-model="addressDialogOpen"
      class="addr-dialog"
      title="收货地址"
      width="min(560px, 92vw)"
      append-to-body
    >
      <div class="addr-manager">
        <template v-if="!addressFormOpen">
          <div class="addr-manager__head">
            <span class="addr-manager__count">已保存 {{ addresses.length }} 个地址</span>
            <button
              type="button"
              class="addr-manager__add"
              @click="startAddAddress"
            >
              + 新增地址
            </button>
          </div>

          <ul v-if="addresses.length" class="addr-list">
            <li
              v-for="addr in sortedAddresses"
              :key="addr.id"
              class="addr-card"
              :class="{ 'addr-card--selected': selectedAddressId === addr.id }"
              @click="selectAddress(addr)"
            >
              <div class="addr-card__head">
                <span class="addr-card__name">{{ addr.name }}</span>
                <span class="addr-card__phone">{{ addr.phone }}</span>
                <span v-if="addr.isDefault" class="addr-card__tag">默认</span>
              </div>
              <p class="addr-card__detail">{{ addr.detail }}</p>
              <div class="addr-card__actions">
                <button type="button" @click.stop="startEditAddress(addr)">编辑</button>
                <button type="button" @click.stop="removeAddress(addr.id)">删除</button>
              </div>
            </li>
          </ul>

          <p v-else class="addr-empty">还没有收货地址，先添加一个吧。</p>
        </template>

        <div v-else class="addr-form">
          <h4 class="addr-form__title">
            {{ editingAddressId ? '编辑收货地址' : '新增收货地址' }}
          </h4>

          <label class="addr-field">
            <span class="addr-field__label">收货人</span>
            <el-input v-model="addressForm.name" placeholder="请输入收货人姓名" />
          </label>
          <label class="addr-field">
            <span class="addr-field__label">手机号</span>
            <el-input v-model="addressForm.phone" placeholder="请输入手机号" />
          </label>
          <label class="addr-field">
            <span class="addr-field__label">详细地址</span>
            <el-input
              v-model="addressForm.detail"
              type="textarea"
              :rows="2"
              placeholder="省 / 市 / 区 / 详细地址"
            />
          </label>

          <el-checkbox v-model="addressForm.isDefault" class="addr-form__check">
            设为默认地址
          </el-checkbox>

          <div class="addr-form__actions">
            <button type="button" class="nz-btn nz-btn--sm" @click="saveAddress">
              保存
            </button>
            <button
              type="button"
              class="nz-btn nz-btn--ghost nz-btn--sm"
              @click="addressFormOpen = false"
            >
              取消
            </button>
          </div>
        </div>
      </div>
    </el-dialog>
  </SidebarBox>
</template>

<style scoped>
.drawer {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  gap: 0;
}

.drawer__empty {
  padding-top: 60px;
}

.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--nz-line);
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--nz-muted);
}

.list-head__clear {
  padding: 0;
  border: 0;
  background: none;
  font-size: 11px;
  letter-spacing: 0.06em;
  color: var(--nz-muted);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.list {
  display: flex;
  flex-direction: column;
}

.item {
  display: grid;
  grid-template-columns: 76px 1fr;
  gap: 14px;
  padding: 18px 0;
  border-bottom: 1px solid var(--nz-line);
}

.item__media {
  display: block;
  overflow: hidden;
}

.item__body {
  min-width: 0;
}

.item__series {
  font-size: 11px;
  letter-spacing: 0.16em;
  color: var(--nz-muted);
}

.item__name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.item__name {
  flex: 1;
  min-width: 0;
  font-family: var(--nz-serif);
  font-size: 15px;
  font-weight: 400;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item__remove {
  flex: 0 0 auto;
  padding: 0 2px;
  border: 0;
  background: none;
  color: var(--nz-muted);
}

.item__spec-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 2px;
}

.item__spec {
  min-width: 0;
  font-size: 12px;
  color: var(--nz-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item__price {
  display: block;
  margin-top: 6px;
  font-size: 13px;
}

.qty {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
}

.qty__label {
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--nz-muted);
}

.qty__control {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--nz-line);
  background: #fff;
}

.qty__btn {
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  background: none;
  font-size: 13px;
  line-height: 1;
  color: var(--nz-ink-soft);
}

.qty__value {
  min-width: 26px;
  font-size: 12px;
  text-align: center;
  color: var(--nz-ink);
}

.summary {
  margin-top: auto;
}

.drawer-block {
  padding: 14px 0;
  border-bottom: 1px solid var(--nz-line);
}

.drawer-block__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
}

.drawer-block__label {
  font-size: 11px;
  letter-spacing: 0.16em;
  color: var(--nz-ink-soft);
}

.drawer-block__action {
  padding: 0;
  border: 0;
  background: none;
  font-size: 11px;
  color: var(--nz-muted);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.drawer-block__value {
  font-size: 12.5px;
  color: var(--nz-ink-soft);
}

.drawer-block__value--sub {
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.8;
  color: var(--nz-muted);
}

.drawer-block__tag {
  display: inline-block;
  margin-left: 8px;
  padding: 0 6px;
  border: 1px solid var(--nz-brown);
  font-size: 10px;
  letter-spacing: 0.08em;
  color: var(--nz-brown);
}

.drawer-block--address {
  height: 104px;
  overflow: hidden;
}

.drawer-block--address .drawer-block__value {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.payments {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.payment {
  padding: 6px 12px;
  border: 1px solid var(--nz-line);
  background: transparent;
  font-size: 12px;
  color: var(--nz-ink-soft);
}

.payment--on {
  background: var(--nz-brown);
  border-color: var(--nz-brown);
  color: #fff;
}

.summary__row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding-top: 16px;
  font-size: 13px;
  letter-spacing: 0.08em;
}

.summary__row strong {
  font-family: var(--nz-serif);
  font-size: 22px;
  font-weight: 400;
}

.summary__btn {
  width: 100%;
  margin-top: 16px;
}

/* ============ 支付弹窗 ============ */
.pay {
  text-align: center;
}

.pay__amount {
  font-family: var(--nz-serif);
  font-size: 26px;
  letter-spacing: 0.04em;
  color: var(--nz-ink);
}

.pay__qr {
  width: 200px;
  height: 200px;
  margin: 16px auto 0;
  padding: 10px;
  border: 1px solid var(--nz-line);
  background: #fff;
}

.pay__qr svg {
  display: block;
  width: 100%;
  height: 100%;
}

.pay__text {
  margin-top: 14px;
  font-size: 12.5px;
  letter-spacing: 0.06em;
  color: var(--nz-ink-soft);
}

.pay__note {
  margin-top: 4px;
  font-size: 11px;
  color: var(--nz-muted);
}

/* ============ 地址管理 ============ */
.addr-manager {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.addr-manager__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.addr-manager__count {
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--nz-muted);
}

.addr-manager__add {
  padding: 0;
  border: 0;
  background: none;
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--nz-brown);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.addr-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.addr-card {
  padding: 14px 16px;
  border: 1px solid var(--nz-line);
  background: #fff;
  cursor: pointer;
}

.addr-card--selected {
  border-color: var(--nz-brown);
}

.addr-card__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
}

.addr-card__name {
  font-family: var(--nz-serif);
  font-size: 15px;
  color: var(--nz-ink);
}

.addr-card__phone {
  font-size: 12px;
  letter-spacing: 0.04em;
  color: var(--nz-ink-soft);
}

.addr-card__tag {
  margin-left: auto;
  padding: 1px 6px;
  border: 1px solid var(--nz-brown);
  font-size: 10px;
  letter-spacing: 0.08em;
  color: var(--nz-brown);
}

.addr-card__detail {
  font-size: 12px;
  line-height: 1.9;
  color: var(--nz-muted);
}

.addr-card__actions {
  display: flex;
  justify-content: flex-end;
  gap: 14px;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--nz-line);
}

.addr-card__actions button {
  padding: 0;
  border: 0;
  background: none;
  font-size: 11px;
  color: var(--nz-muted);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.addr-empty {
  padding: 18px 0;
  font-size: 12px;
  color: var(--nz-muted);
}

.addr-form {
  padding: 16px;
  border: 1px dashed var(--nz-line);
  background: rgba(255, 255, 255, 0.6);
}

.addr-form__title {
  margin-bottom: 14px;
  font-family: var(--nz-serif);
  font-size: 15px;
  font-weight: 400;
  letter-spacing: 0.06em;
  color: var(--nz-ink);
}

.addr-field {
  display: block;
  margin-bottom: 12px;
}

.addr-field__label {
  display: block;
  margin-bottom: 6px;
  font-size: 11px;
  letter-spacing: 0.14em;
  color: var(--nz-muted);
}

.addr-form__check {
  margin: 2px 0 14px;
}

.addr-form__check :deep(.el-checkbox__label) {
  font-size: 12px;
  color: var(--nz-ink-soft);
}

/* 输入框悬浮、聚焦样式保持不变；文本域不可拖拽缩放 */
.addr-form :deep(.el-input__wrapper),
.addr-form :deep(.el-input__wrapper:hover),
.addr-form :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px var(--nz-line) inset;
}

.addr-form :deep(.el-textarea__inner),
.addr-form :deep(.el-textarea__inner:hover),
.addr-form :deep(.el-textarea__inner:focus) {
  box-shadow: 0 0 0 1px var(--nz-line) inset;
  resize: none;
}

.addr-form__actions {
  display: flex;
  gap: 10px;
}
</style>

<style>
/* 地址管理弹窗（teleport 到 body，需要全局样式） */
.addr-dialog.el-dialog {
  padding: 0;
  border-radius: 0;
  background: #faf8f5;
}

.addr-dialog .el-dialog__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin: 0;
  padding: 22px 26px 0;
}

.addr-dialog .el-dialog__title {
  font-family: var(--nz-serif);
  font-size: 20px;
  line-height: 1.4;
  letter-spacing: 0.1em;
  color: var(--nz-ink);
}

.addr-dialog .el-dialog__headerbtn {
  position: static;
  top: auto;
  right: auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin: 0;
  padding: 0;
}

.addr-dialog .el-dialog__body {
  max-height: 70vh;
  padding: 18px 26px 26px;
  overflow-y: auto;
}

@media (max-width: 640px) {
  .addr-dialog .el-dialog__header {
    padding: 20px 20px 0;
  }

  .addr-dialog .el-dialog__body {
    padding: 14px 20px 20px;
  }
}
</style>
<style>
/* 支付二维码弹窗（teleport 到 body，需要全局样式） */
.pay-dialog.el-dialog {
  padding: 0;
  border-radius: 0;
  background: #faf8f5;
}

.pay-dialog .el-dialog__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin: 0;
  padding: 20px 24px 0;
}

.pay-dialog .el-dialog__title {
  font-family: var(--nz-serif);
  font-size: 18px;
  line-height: 1.4;
  letter-spacing: 0.1em;
  color: var(--nz-ink);
}

.pay-dialog .el-dialog__headerbtn {
  position: static;
  top: auto;
  right: auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin: 0;
  padding: 0;
}

.pay-dialog .el-dialog__body {
  padding: 16px 24px 24px;
}
</style>