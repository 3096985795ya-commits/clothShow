<script setup>
</script>

<template>
  <div class="not-found">
    <div class="not-found__inner">
      <span class="nz-eyebrow">404 / NOT FOUND</span>
      <p class="not-found__desc">你访问的页面可能已经移动或下架。</p>
      <div class="not-found__actions">
        <router-link to="/" class="nz-btn">回到首页</router-link>
        <router-link to="/products" class="nz-btn nz-btn--ghost">全部商品</router-link>
      </div>
    </div>
  </div>
</template>

<style scoped>
.not-found {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-width: min(520px, 90vw);
}

.not-found__inner {
  text-align: center;
}

.not-found__desc {
  margin-top: 16px;
  font-size: 13px;
  line-height: 2;
  color: var(--nz-ink-soft);
}

.not-found__actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 32px;
}

@media (max-width: 480px) {
  .not-found__actions {
    flex-direction: column;
  }
}
</style>
