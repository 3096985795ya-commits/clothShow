<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

import { brand, logoIdea } from '@/data/brand'
import logoGif from '@/assets/img/logo.gif'
import logoStill from '@/assets/img/logo.webp'
import sloganBg from '@/assets/img/slogan2.webp'

// 进入页面后先播放 8 秒 gif，再淡入静态图
const showGif = ref(true)
const gifMounted = ref(true)
// 加时间戳，确保每次进入页面 gif 都从头开始播放
const gifSrc = ref(`${logoGif}?t=${Date.now()}`)

let gifTimer = 0
let removeGifTimer = 0

onMounted(() => {
  gifTimer = window.setTimeout(() => {
    showGif.value = false
    // 等淡出结束后再把 gif 从 DOM 移除，避免继续占用资源
    removeGifTimer = window.setTimeout(() => {
      gifMounted.value = false
    }, 900)
  }, 8000)
})

onBeforeUnmount(() => {
  window.clearTimeout(gifTimer)
  window.clearTimeout(removeGifTimer)
})

// Slogan + 品牌故事 合并后的正文
const combinedStory = [
  '南枝，是关于独立与生长的表达。',
  '我们相信，每个女性都有自己的方向，不必迎合某种标准，也不需要被单一的风格定义。',
  '我们希望设计的不只是衣服，更是能够融入日常、陪伴生活的穿着体验。',
  '我们坚持自己的设计想法，也愿意倾听来自每一位穿着者的声音。',
  '无论是版型、面料、颜色，还是穿着时真实的感受与期待，我们都愿意认真对待。',
  '因为我们相信，好的品牌不只是创造者的独白，也应该是品牌与穿着者之间持续的交流。',
]

const combinedBgStyle = {
  backgroundImage: `linear-gradient(90deg, rgba(250, 248, 245, 0.92) 0%, rgba(250, 248, 245, 0.74) 34%, rgba(250, 248, 245, 0.22) 66%, rgba(250, 248, 245, 0) 100%), url(${sloganBg})`,
}
</script>

<template>
  <div class="brand-page">
    <!-- 01 Logo -->
    <section class="screen screen--logo">
      <div class="nz-container logo">
        <div class="logo__visual">
          <img
            :class="{ 'is-on': !showGif }"
            :src="logoStill"
            alt="南枝 logo"
            class="logo__img logo__img--still"
          />
          <img
            v-if="gifMounted"
            :class="{ 'is-off': !showGif }"
            :src="gifSrc"
            alt=""
            class="logo__img logo__img--gif"
          />
        </div>

        <div class="logo__text">
          <div class="block-eyebrow">
            <span class="nz-eyebrow">01 / LOGO</span>
            <span class="block-eyebrow__line" />
          </div>
          <h2 class="nz-serif block-title">{{ logoIdea.title }}</h2>
          <p
            v-for="(item, index) in logoIdea.paragraphs"
            :key="index"
            class="block-paragraph"
          >
            {{ item }}
          </p>
          <span class="block-rule" />
        </div>
      </div>
    </section>

    <!-- 02 Slogan + 品牌故事 -->
    <section class="screen screen--story" :style="combinedBgStyle">
      <div class="nz-container story">
        <div class="story__text">
          <div class="block-eyebrow">
            <span class="nz-eyebrow">02 / SLOGAN</span>
            <span class="block-eyebrow__line" />
          </div>
          <h2 class="nz-serif block-title">{{ brand.slogan }}</h2>

          <svg
            class="story__curves"
            viewBox="0 0 640 60"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M0 38 C 80 8 168 44 256 30"
              stroke="currentColor"
              stroke-width="0.8"
              stroke-linecap="round"
            />
          </svg>

          <p
            v-for="(item, index) in combinedStory"
            :key="index"
            class="story__paragraph"
            :class="{ 'story__paragraph--gap': index === 2 || index === 4 }"
          >
            {{ item }}
          </p>

          <p class="story__closing">
            <span>南枝，愿与你一起生长。</span>
            <span class="story__closing-line" />
          </p>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* 每个板块占满一屏（头部浮在内容上方，计入整屏高度） */
.screen {
  display: flex;
  align-items: center;
  min-height: 100vh;
  padding: clamp(48px, 7vw, 96px) 0;
}

@supports (min-height: 100dvh) {
  .screen {
    min-height: 100dvh;
  }
}

.screen--logo {
  background:
    linear-gradient(120deg, rgba(255, 255, 255, 0.55) 0%, rgba(255, 255, 255, 0) 48%),
    linear-gradient(135deg, #faf6ef 0%, #f4eee4 100%);
}

/* Logo 板块与菜单栏重叠；第二个板块高度 = 整屏 - 菜单栏，与第一板块无缝衔接 */
.screen--story {
  min-height: calc(100vh - var(--nz-header-h));
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
}

@supports (min-height: 100dvh) {
  .screen--story {
    min-height: calc(100dvh - var(--nz-header-h));
  }
}

/* ============ 通用文字块（Logo / Slogan） ============ */
.block-eyebrow {
  display: flex;
  align-items: center;
  gap: 18px;
}

.block-eyebrow__line {
  flex: 1 1 auto;
  max-width: 260px;
  height: 1px;
  background: var(--nz-line);
}

.block-title {
  margin-top: clamp(18px, 2.4vw, 30px);
  font-size: clamp(30px, 4vw, 48px);
  letter-spacing: 0.14em;
  line-height: 1.3;
}

.block-paragraph {
  margin-top: clamp(14px, 1.8vw, 20px);
  font-size: 13.5px;
  line-height: 2.2;
  color: var(--nz-ink-soft);
}

.block-rule {
  display: block;
  width: 96px;
  height: 1px;
  margin-top: clamp(28px, 3.4vw, 40px);
  background: var(--nz-clay);
}

/* ============ 01 Logo ============ */
.logo {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  align-items: center;
  gap: clamp(28px, 5vw, 80px);
}

.logo__visual {
  position: relative;
  aspect-ratio: 1 / 1;
  padding: clamp(24px, 4vw, 56px);
  background: radial-gradient(
    circle at 50% 45%,
    #fffdf9 0%,
    #f4ede3 58%,
    #ece3d6 100%
  );
  border: 1px solid rgba(255, 255, 255, 0.8);
  box-shadow:
    inset 0 0 70px rgba(255, 255, 255, 0.5),
    0 40px 70px -50px rgba(74, 59, 50, 0.45);
  overflow: hidden;
}

.logo__visual::before {
  content: '';
  position: absolute;
  inset: clamp(14px, 2.4vw, 26px);
  border: 1px solid rgba(74, 59, 50, 0.12);
  border-radius: 50%;
  pointer-events: none;
}

.logo__visual::after {
  content: '';
  position: absolute;
  width: 60%;
  height: 60%;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    rgba(255, 255, 255, 0.95) 0%,
    rgba(255, 255, 255, 0) 70%
  );
  pointer-events: none;
  animation: logo-breathe 7s ease-in-out infinite;
}

@keyframes logo-breathe {
  0%,
  100% {
    opacity: 0.65;
  }

  50% {
    opacity: 1;
  }
}

.logo__img {
  position: absolute;
  top: 50%;
  left: 50%;
  width: min(260px, 62%);
  transform: translate(-50%, -50%);
  mix-blend-mode: multiply;
  transition: opacity 0.8s var(--nz-ease);
}

.logo__img--still {
  z-index: 1;
  opacity: 0;
}

.logo__img--still.is-on {
  opacity: 1;
}

.logo__img--gif {
  z-index: 2;
  opacity: 1;
}

.logo__img--gif.is-off {
  opacity: 0;
}

.logo__text {
  min-width: 0;
}

/* ============ 02 Slogan + 品牌故事 ============ */
.story__text {
  max-width: 660px;
}

/* 标题下方的三根曲线装饰（参考设计稿） */
.story__curves {
  display: block;
  width: 100%;
  height: auto;
  margin: -4px 0 clamp(18px, 2.6vw, 28px);
  color: rgba(163, 130, 105, 0.55);
}

.story__paragraph {
  margin-top: 8px;
  font-size: 13px;
  line-height: 2.1;
  color: var(--nz-ink-soft);
}

.story__paragraph--gap {
  margin-top: 18px;
}

.story__closing {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 20px;
  margin-top: clamp(22px, 3vw, 34px);
  font-family: var(--nz-serif);
  font-size: clamp(17px, 1.6vw, 21px);
  letter-spacing: 0.06em;
  color: var(--nz-ink);
}

.story__closing > span:first-child {
  flex: 0 0 auto;
  white-space: nowrap;
}

.story__closing-line {
  flex: 1 1 auto;
  min-width: 24px;
  max-width: 220px;
  height: 1px;
  background: var(--nz-clay);
  opacity: 0.7;
}

/* ============ 响应式 ============ */
@media (max-width: 900px) {
  .screen {
    padding: clamp(36px, 8vw, 64px) 0;
  }

  .logo {
    grid-template-columns: 1fr;
  }

  .logo__visual {
    width: min(380px, 100%);
  }
}
</style>
