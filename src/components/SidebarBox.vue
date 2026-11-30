<script setup>
import { computed, ref } from 'vue'
import { Close } from '@element-plus/icons-vue'

/**
 * 通用侧边栏面板
 * - 顶部：标题（由 name 传入）+ 取消/关闭按钮
 * - 下方：固定宽高的内容区，具体内容用默认插槽传入
 */
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  /** 顶部标题 */
  name: { type: String, default: '' },
  /** 面板宽度（固定） */
  width: { type: String, default: 'min(430px, 92vw)' },
  /** 面板高度（固定） */
  height: { type: String, default: '100vh' },
})

const emit = defineEmits(['update:modelValue', 'close'])

const bodyRef = ref()

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

function close() {
  visible.value = false
  emit('close')
}

/* 关闭后把内容区滚动位置复位，下次打开仍从顶部开始 */
function handleClosed() {
  if (bodyRef.value) bodyRef.value.scrollTop = 0
}
</script>

<template>
  <el-drawer
    v-model="visible"
    direction="rtl"
    :size="width"
    :with-header="false"
    class="sidebar-box"
    body-class="sidebar-box__body"
    append-to-body
    @closed="handleClosed"
  >
    <div class="sidebar" :style="{ width, height }">
      <header class="sidebar__head">
        <h2 class="sidebar__title">{{ name }}</h2>
        <button type="button" class="sidebar__close" aria-label="关闭" @click="close">
          <el-icon><Close /></el-icon>
        </button>
      </header>

      <div ref="bodyRef" class="sidebar__content">
        <slot />
      </div>
    </div>
  </el-drawer>
</template>

<style scoped>
.sidebar {
  --sidebar-head-h: 58px;

  display: flex;
  flex-direction: column;
  max-width: 100%;
  background: var(--nz-bg);
}

.sidebar__head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: var(--sidebar-head-h);
  padding: 0 24px;
  border-bottom: 1px solid var(--nz-line);
}

.sidebar__title {
  margin: 0;
  font-family: var(--nz-serif);
  font-size: 19px;
  font-weight: 400;
  line-height: 1.4;
  letter-spacing: 0.16em;
  color: var(--nz-ink);
}

.sidebar__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--nz-ink-soft);
  cursor: pointer;
  transition: color 0.25s var(--nz-ease);
}

.sidebar__close:hover {
  color: var(--nz-brown);
}

/* 内容区：宽高固定，内容超出时内部滚动 */
.sidebar__content {
  flex: 1 1 auto;
  width: 100%;
  height: calc(100% - var(--sidebar-head-h));
  min-height: 0;
  padding: 18px 24px 24px;
  overflow-y: auto;
}
</style>

<style>
/* el-drawer 本体（teleport 到 body，需要全局样式） */
.sidebar-box .el-drawer__body {
  padding: 0;
  overflow: hidden;
}

.sidebar-box {
  background: var(--nz-bg);
}
</style>
