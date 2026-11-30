<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'

import SidebarBox from '@/components/SidebarBox.vue'
import { useUserStore } from '@/stores/user'
import { maskPhone } from '@/utils'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const user = useUserStore()
const profile = computed(() => user.profile || {})

/* 写入个人资料：兼容旧版 store 没有 updateProfile 的情况 */
function patchProfile(payload) {
  if (typeof user.updateProfile === 'function') {
    user.updateProfile(payload)
    return
  }
  if (user.profile) {
    user.profile = { ...user.profile, ...payload }
  }
}

/* ================= 昵称 ================= */
const nickname = ref(profile.value.nickname || '')

// 登录 / 资料变化 / 重新打开面板时同步昵称
watch(
  () => user.profile?.nickname,
  (value) => {
    nickname.value = value || ''
  },
)

watch(visible, (value) => {
  if (value) nickname.value = profile.value.nickname || ''
})

function saveNickname() {
  const value = nickname.value.trim()
  if (!value) {
    ElMessage({ message: '昵称不能为空', type: 'warning' })
    return
  }
  if (value.length > 20) {
    ElMessage({ message: '昵称最多 20 个字', type: 'warning' })
    return
  }
  patchProfile({ nickname: value })
  ElMessage({ message: '昵称已更新', type: 'success', duration: 1600 })
}

/* ================= 更换手机号 ================= */
// idle：展示当前手机号；verify：验证旧手机号；change：绑定新手机号
const phoneStep = ref('idle')
const phoneForm = reactive({
  oldPhone: '',
  oldCode: '',
  newPhone: '',
  newCode: '',
})
const countdown = ref(0)
let timer = null

function clearTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  countdown.value = 0
}

function startCountdown() {
  clearTimer()
  countdown.value = 60
  timer = setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0) clearTimer()
  }, 1000)
}

function startPhoneEdit() {
  phoneStep.value = 'verify'
  phoneForm.oldPhone = ''
  phoneForm.oldCode = ''
  phoneForm.newPhone = ''
  phoneForm.newCode = ''
  clearTimer()
}

function cancelPhoneEdit() {
  phoneStep.value = 'idle'
  clearTimer()
}

/* 第一步：验证原手机号 */
function sendOldCode() {
  if (countdown.value > 0) return
  if (!/^1[3-9]\d{9}$/.test(phoneForm.oldPhone)) {
    ElMessage({ message: '请输入正确的原手机号', type: 'warning' })
    return
  }
  if (phoneForm.oldPhone !== (profile.value.phone || '')) {
    ElMessage({ message: '原手机号与当前账号不一致', type: 'warning' })
    return
  }
  phoneForm.oldCode = '888888'
  startCountdown()
  ElMessage({ message: '演示环境验证码为 888888，已自动填入', type: 'success', duration: 2600 })
}

function verifyOldPhone() {
  if (phoneForm.oldPhone !== (profile.value.phone || '')) {
    ElMessage({ message: '原手机号与当前账号不一致', type: 'warning' })
    return
  }
  if (!/^\d{6}$/.test(phoneForm.oldCode)) {
    ElMessage({ message: '请输入 6 位验证码', type: 'warning' })
    return
  }
  phoneStep.value = 'change'
  clearTimer()
  ElMessage({ message: '身份验证通过，请设置新手机号', type: 'success', duration: 2000 })
}

/* 第二步：绑定新手机号 */
function sendNewCode() {
  if (countdown.value > 0) return
  if (!/^1[3-9]\d{9}$/.test(phoneForm.newPhone)) {
    ElMessage({ message: '请输入正确的新手机号', type: 'warning' })
    return
  }
  if (phoneForm.newPhone === (profile.value.phone || '')) {
    ElMessage({ message: '新手机号不能与原手机号相同', type: 'warning' })
    return
  }
  phoneForm.newCode = '888888'
  startCountdown()
  ElMessage({ message: '演示环境验证码为 888888，已自动填入', type: 'success', duration: 2600 })
}

function savePhone() {
  if (!/^1[3-9]\d{9}$/.test(phoneForm.newPhone)) {
    ElMessage({ message: '请输入正确的新手机号', type: 'warning' })
    return
  }
  if (!/^\d{6}$/.test(phoneForm.newCode)) {
    ElMessage({ message: '请输入 6 位验证码', type: 'warning' })
    return
  }
  patchProfile({ phone: phoneForm.newPhone })
  phoneStep.value = 'idle'
  clearTimer()
  ElMessage({ message: '手机号已更换', type: 'success', duration: 1800 })
}

onBeforeUnmount(clearTimer)
</script>

<template>
  <SidebarBox v-model="visible" name="账号设置">
    <div class="account">
      <!-- 昵称 -->
      <section class="account__section">
        <p class="account__label">昵称</p>
        <div class="account__row">
          <el-input v-model="nickname" maxlength="20" placeholder="请输入昵称" />
          <button type="button" class="account__btn" @click="saveNickname">保存</button>
        </div>
      </section>

      <!-- 手机号 -->
      <section class="account__section">
        <div class="account__head">
          <p class="account__label">手机号</p>
          <button
            v-if="phoneStep === 'idle'"
            type="button"
            class="account__link"
            @click="startPhoneEdit"
          >
            更换手机号
          </button>
        </div>

        <!-- 当前手机号 -->
        <template v-if="phoneStep === 'idle'">
          <p class="account__value">{{ maskPhone(profile.phone || '') }}</p>
        </template>

        <!-- 第一步：验证原手机号 -->
        <template v-else-if="phoneStep === 'verify'">
          <p class="account__hint">为保障账号安全，请先验证当前绑定的手机号</p>

          <div class="account__row">
            <el-input
              v-model="phoneForm.oldPhone"
              maxlength="11"
              placeholder="请输入原手机号"
            />
          </div>

          <div class="account__row account__row--code">
            <el-input
              v-model="phoneForm.oldCode"
              maxlength="6"
              placeholder="原手机号验证码"
            />
            <button
              type="button"
              class="account__code"
              :disabled="countdown > 0"
              @click="sendOldCode"
            >
              {{ countdown > 0 ? `${countdown}s 后重发` : '获取验证码' }}
            </button>
          </div>

          <div class="account__actions">
            <button type="button" class="nz-btn nz-btn--sm" @click="verifyOldPhone">
              验证身份
            </button>
            <button
              type="button"
              class="nz-btn nz-btn--ghost nz-btn--sm"
              @click="cancelPhoneEdit"
            >
              取消
            </button>
          </div>
        </template>

        <!-- 第二步：绑定新手机号 -->
        <template v-else>
          <p class="account__hint">身份验证通过，请绑定新的手机号</p>

          <div class="account__row">
            <el-input
              v-model="phoneForm.newPhone"
              maxlength="11"
              placeholder="请输入新手机号"
            />
          </div>

          <div class="account__row account__row--code">
            <el-input
              v-model="phoneForm.newCode"
              maxlength="6"
              placeholder="新手机号验证码"
            />
            <button
              type="button"
              class="account__code"
              :disabled="countdown > 0"
              @click="sendNewCode"
            >
              {{ countdown > 0 ? `${countdown}s 后重发` : '获取验证码' }}
            </button>
          </div>

          <div class="account__actions">
            <button type="button" class="nz-btn nz-btn--sm" @click="savePhone">
              确认更换
            </button>
            <button
              type="button"
              class="nz-btn nz-btn--ghost nz-btn--sm"
              @click="cancelPhoneEdit"
            >
              取消
            </button>
          </div>
        </template>
      </section>
    </div>
  </SidebarBox>
</template>

<style scoped>
.account {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.account__section {
  padding-bottom: 20px;
  border-bottom: 1px solid var(--nz-line);
}

.account__section:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.account__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.account__label {
  margin-bottom: 10px;
  font-size: 11px;
  letter-spacing: 0.16em;
  color: var(--nz-ink-soft);
}

.account__head .account__label {
  margin-bottom: 0;
}

.account__link {
  padding: 0;
  border: 0;
  background: none;
  font-size: 11px;
  letter-spacing: 0.04em;
  color: var(--nz-brown);
  cursor: pointer;
}

.account__link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* 行：输入框与按钮同高（32px） */
.account__row {
  display: flex;
  gap: 10px;
  align-items: center;
}

.account__row + .account__row {
  margin-top: 10px;
}

/* 输入框悬浮、聚焦样式保持不变 */
.account__row :deep(.el-input__wrapper),
.account__row :deep(.el-input__wrapper:hover),
.account__row :deep(.el-input__wrapper.is-focus) {
  height: 32px;
  background: #fff;
  box-shadow: 0 0 0 1px var(--nz-line) inset;
}

.account__btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 32px;
  padding: 0 16px;
  border: 1px solid var(--nz-brown);
  border-radius: 4px;
  background: var(--nz-brown);
  font-size: 11.5px;
  letter-spacing: 0.08em;
  color: #fdf8f1;
  cursor: pointer;
  transition: background-color 0.25s var(--nz-ease);
}

.account__btn:hover {
  background: #3b2f27;
}

.account__row--code .account__code {
  flex: none;
  min-width: 104px;
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--nz-line);
  background: transparent;
  font-size: 11.5px;
  letter-spacing: 0.04em;
  color: var(--nz-ink-soft);
  cursor: pointer;
}

/* 悬浮 / 聚焦时颜色保持不变 */
.account__row--code .account__code:hover,
.account__row--code .account__code:focus,
.account__row--code .account__code:focus-visible {
  border-color: var(--nz-line);
  background: transparent;
  color: var(--nz-ink-soft);
  outline: none;
}

.account__row--code .account__code:disabled {
  color: var(--nz-muted);
  cursor: not-allowed;
}

.account__hint {
  margin-bottom: 10px;
  font-size: 11px;
  line-height: 1.7;
  letter-spacing: 0.04em;
  color: var(--nz-muted);
}

.account__value {
  font-size: 13px;
  letter-spacing: 0.06em;
  color: var(--nz-ink);
}

.account__actions {
  display: flex;
  gap: 10px;
  margin-top: 14px;
}

/* 两个按钮各占一半宽度 */
.account__actions > * {
  flex: 1 1 0;
  min-width: 0;
}
</style>
