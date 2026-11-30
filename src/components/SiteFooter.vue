<script setup>
import { contacts, afterSales, socials } from '@/data/brand'
import logoUrl from '@/assets/img/logo.webp'
import logoTextUrl from '@/assets/img/logo_txt.webp'

defineProps({
  // 与上一板块无缝衔接时去掉顶部间距
  flush: { type: Boolean, default: false },
})
</script>

<template>
  <footer class="footer" :class="{ 'footer--flush': flush }">
    <div class="footer__main nz-container">
      <div class="footer__brand">
        <div class="footer__logo-row">
          <img :src="logoUrl" alt="" class="footer__logo" />
          <span class="footer__word">
            <img :src="logoTextUrl" alt="南枝" class="footer__text" />
            <em class="footer__en">NANZHI</em>
          </span>
        </div>
      </div>

      <div class="footer__col">
        <h4 class="footer__title">关注南枝</h4>
        <ul class="footer__list">
          <li v-for="item in socials" :key="item.label" class="footer__item">
            <span class="footer__label">{{ item.label }}</span>
            <span class="footer__value">{{ item.handle }}</span>
          </li>
        </ul>
      </div>

      <div class="footer__col">
        <h4 class="footer__title">暖心提议</h4>
        <ul class="footer__list">
          <li v-for="item in afterSales" :key="item.label">
            <router-link v-if="item.to" :to="item.to" class="footer__link">
              {{ item.label }}
            </router-link>
            <span v-else class="footer__link footer__link--static">{{ item.label }}</span>
          </li>
        </ul>
      </div>

      <div class="footer__col">
        <h4 class="footer__title">联系我们</h4>
        <ul class="footer__list">
          <li v-for="item in contacts" :key="item.label" class="footer__item">
            <span class="footer__label">{{ item.label }}</span>
            <span class="footer__value">{{ item.value }}</span>
            <span class="footer__note">{{ item.note }}</span>
          </li>
        </ul>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  margin-top: clamp(24px, 4vw, 48px);
  background: #2f2823;
  color: #e8e0d7;
}

.footer--flush {
  margin-top: 0;
}

.footer__main {
  display: grid;
  grid-template-columns: 1.5fr 1fr 1fr 1fr;
  gap: clamp(24px, 4vw, 56px);
  padding: clamp(40px, 6vw, 72px) 0;
}

.footer__logo-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.footer__logo {
  width: 44px;
  height: 44px;
  object-fit: contain;
  filter: brightness(0) invert(1);
  opacity: 0.85;
}

.footer__word {
  display: flex;
  flex-direction: column;
}

.footer__text {
  height: 40px;
  width: auto;
  margin-left: 0;
  filter: brightness(0) invert(1);
  opacity: 0.86;
}

.footer__en {
  margin-top: -3px;
  margin-left: 2px;
  font-style: normal;
  font-size: 10px;
  letter-spacing: 0.34em;
  line-height: 1.4;
  color: rgba(232, 224, 215, 0.55);
}

.footer__title {
  font-family: var(--nz-serif);
  font-size: 13px;
  font-weight: 400;
  letter-spacing: 0.24em;
  color: #f5efe7;
}

.footer__list {
  margin-top: 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 12.5px;
}

.footer__item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.footer__label {
  font-size: 11px;
  letter-spacing: 0.14em;
  color: rgba(232, 224, 215, 0.45);
}

.footer__value {
  letter-spacing: 0.04em;
}

.footer__note {
  font-size: 11.5px;
  color: rgba(232, 224, 215, 0.45);
}

.footer__link {
  color: rgba(232, 224, 215, 0.72);
  transition: color 0.3s var(--nz-ease);
}

.footer__link:hover {
  color: #fff;
}

/* 暂未开放内容的条目：仅展示文案 */
.footer__link--static {
  color: rgba(232, 224, 215, 0.72);
}

@media (max-width: 1024px) {
  .footer__main {
    grid-template-columns: 1fr 1fr;
    gap: 32px 24px;
  }

  /* 品牌整行 → 暖心提议 / 关注南枝 一行 → 联系我们整行 */
  .footer__brand,
  .footer__col:last-child {
    grid-column: 1 / -1;
  }

  .footer__brand {
    order: 0;
  }

  .footer__col:nth-child(3) {
    order: 1;
  }

  .footer__col:nth-child(2) {
    order: 2;
  }

  .footer__col:last-child {
    order: 3;
  }
}

@media (max-width: 640px) {
  .footer__main {
    gap: 28px 20px;
  }
}
</style>
