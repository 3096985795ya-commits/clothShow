<script setup>
import { computed, ref, watch } from 'vue'

/**
 * 商品视觉占位图
 * 用低饱和色板 + 抽象线条模拟面料垂坠感，避免依赖外部图片。
 * 接入真实商品图后，可直接替换为 <img>。
 */
const props = defineProps({
  tone: { type: Number, default: 0 },
  variant: { type: Number, default: 0 },
  ratio: { type: String, default: '3 / 4' },
  image: { type: String, default: '' },
  alt: { type: String, default: '' },
})

const palettes = [
  { bg: ['#f3eee7', '#ddd3c6'], ink: '#8b7a67' },
  { bg: ['#eae5de', '#c9bfb2'], ink: '#6f6357' },
  { bg: ['#e7ebe4', '#c3cbbd'], ink: '#6e7a68' },
  { bg: ['#efe6e2', '#d6c3bc'], ink: '#8a6f66' },
  { bg: ['#e9eaec', '#c6cbd2'], ink: '#6b727c' },
  { bg: ['#ece7e1', '#b9aa9c'], ink: '#5f5248' },
]

const palette = computed(() => palettes[Math.abs(props.tone) % palettes.length])
const activeVariant = computed(() => Math.abs(props.variant) % 5)

const imageFailed = ref(false)

watch(
  () => props.image,
  () => {
    imageFailed.value = false
  },
)

function handleImageError() {
  imageFailed.value = true
}

const drape = [
  'M30 -20 C90 100 20 240 80 420',
  'M95 -20 C155 100 85 240 145 420',
  'M160 -20 C220 100 150 240 210 420',
  'M225 -20 C285 100 215 240 275 420',
]

const arcs = [
  'M150 410 C 20 300 20 100 150 -10',
  'M150 410 C 280 300 280 100 150 -10',
  'M150 340 C 60 260 60 140 150 40',
  'M150 340 C 240 260 240 140 150 40',
]

const twig = [
  'M150 420 C 150 300 118 246 56 206',
  'M150 420 C 150 300 182 246 244 206',
  'M150 320 C 118 262 126 196 168 164',
  'M168 164 C 200 122 188 78 148 56',
  'M56 206 C 84 196 100 178 106 152',
]

const folds = [
  'M-20 330 C 70 300 110 250 150 120',
  'M-20 380 C 80 340 130 280 176 130',
  'M20 420 C 110 370 160 300 200 150',
  'M80 420 C 150 370 190 300 226 170',
  'M140 420 C 190 370 220 310 250 190',
]

const weave = Array.from({ length: 13 }, (_, index) => 12 + index * 22)
</script>

<template>
  <div
    class="visual"
    :style="{
      aspectRatio: ratio,
      background: `linear-gradient(150deg, ${palette.bg[0]} 0%, ${palette.bg[1]} 100%)`,
    }"
  >
    <img
      v-if="image && !imageFailed"
      class="visual__photo"
      :src="image"
      :alt="alt"
      loading="lazy"
      @error="handleImageError"
    />

    <template v-else>
      <svg
        class="visual__art"
        viewBox="0 0 300 400"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
      <g v-if="activeVariant === 0" fill="none" :stroke="palette.ink" stroke-width="1.3">
        <path
          v-for="(d, index) in drape"
          :key="d"
          :d="d"
          :opacity="0.18 + index * 0.05"
        />
      </g>

      <g v-else-if="activeVariant === 1" fill="none" :stroke="palette.ink" stroke-width="1.2">
        <path
          v-for="(d, index) in arcs"
          :key="d"
          :d="d"
          :opacity="0.2 + index * 0.07"
        />
        <ellipse
          cx="150"
          cy="200"
          rx="104"
          ry="132"
          :stroke="palette.ink"
          stroke-width="0.8"
          opacity="0.14"
        />
      </g>

      <g v-else-if="activeVariant === 2">
        <g :stroke="palette.ink" stroke-width="0.8" opacity="0.28">
          <line
            v-for="x in weave"
            :key="`v-${x}`"
            :x1="x"
            y1="-20"
            :x2="x + 40"
            y2="420"
          />
          <line
            v-for="y in weave"
            :key="`h-${y}`"
            x1="-20"
            :y1="y + 30"
            x2="320"
            :y2="y - 10"
          />
        </g>
        <circle cx="150" cy="200" r="86" fill="#fff" opacity="0.28" />
      </g>

      <g v-else-if="activeVariant === 3" fill="none" :stroke="palette.ink" stroke-width="1.4">
        <path
          v-for="(d, index) in twig"
          :key="d"
          :d="d"
          :opacity="0.24 + index * 0.06"
        />
      </g>

      <g v-else fill="none" :stroke="palette.ink" stroke-width="1.1">
        <path
          v-for="(d, index) in folds"
          :key="d"
          :d="d"
          :opacity="0.18 + index * 0.06"
        />
      </g>
    </svg>

      <span class="visual__glow" />
    </template>

    <slot />
  </div>
</template>

<style scoped>
.visual {
  position: relative;
  overflow: hidden;
  width: 100%;
  isolation: isolate;
}

.visual__art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transition: transform 1.4s var(--nz-ease);
}

.visual__photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 1.4s var(--nz-ease);
}

.visual__glow {
  position: absolute;
  inset: -30%;
  background: radial-gradient(
    55% 45% at 28% 18%,
    rgba(255, 255, 255, 0.6),
    transparent 70%
  );
  pointer-events: none;
}

.visual:hover .visual__art {
  transform: scale(1.04);
}

.visual:hover .visual__photo {
  transform: scale(1.04);
}
</style>
