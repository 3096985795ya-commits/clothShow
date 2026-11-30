<script setup>
/**
 * 活动说明区块（公共组件）
 * 左侧固定展示：活动名称 / 活动形式 / 时间安排（竖向时间轴）
 * 右侧为插槽，尺寸由组件统一控制（可通过 --active-box-slot-w / --active-box-slot-h 覆盖）
 */
defineProps({
  /** 活动名称 */
  name: {
    type: String,
    default: '',
  },
  /** 活动形式说明 */
  format: {
    type: String,
    default: '',
  },
  /** 时间安排：[{ time, title, text }] */
  schedule: {
    type: Array,
    default: () => [],
  },
  /** 左侧标签文案（一般不需要改） */
  formatLabel: {
    type: String,
    default: '活动形式',
  },
  scheduleLabel: {
    type: String,
    default: '时间安排',
  },
})
</script>

<template>
  <section class="active-box">
    <div class="active-box__layout">
      <div class="active-box__copy">
        <header class="active-box__head">
          <h2 class="nz-title active-box__title">{{ name }}</h2>
        </header>

        <div v-if="format" class="active-box__format">
          <span class="nz-eyebrow">{{ formatLabel }}</span>
          <p>{{ format }}</p>
        </div>

        <div v-if="schedule.length" class="active-box__schedule">
          <span class="nz-eyebrow">{{ scheduleLabel }}</span>
          <div class="active-box__flow">
            <article v-for="(step, index) in schedule" :key="index" class="active-box__flow-item">
              <div class="active-box__flow-head">
                <span class="active-box__flow-time">{{ step.time }}</span>
              </div>
              <h3 class="active-box__flow-title">{{ step.title }}</h3>
              <p v-if="step.text" class="active-box__flow-text">{{ step.text }}</p>
            </article>
          </div>
        </div>
      </div>

      <div class="active-box__slot">
        <slot />
      </div>
    </div>
  </section>
</template>

<style scoped>
.active-box {
  /* 左侧说明栏固定宽度 */
  --active-box-left-w: clamp(280px, 25vw, 360px);
  --active-box-gap: clamp(24px, 3vw, 48px);
  /* 右侧插槽固定尺寸（与南枝衣橱的明信片一致：宽度同比例，高度按 3:2） */
  --active-box-slot-w: min(
    1360px,
    calc(96vw - var(--active-box-left-w) - var(--active-box-gap)),
    calc((100vh - var(--nz-header-h) - 120px) * 1.5)
  );
  --active-box-slot-h: calc(var(--active-box-slot-w) / 1.5);

  /* 首屏区块：高度、上下留白均以南枝衣橱为准 */
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 100vh;
  padding: calc(var(--nz-header-h) + clamp(12px, 2vh, 26px)) 2vw clamp(20px, 3vh, 36px);
}

@supports (min-height: 100dvh) {
  .active-box {
    min-height: 100dvh;
  }
}

.active-box__layout {
  display: grid;
  grid-template-columns: var(--active-box-left-w) var(--active-box-slot-w);
  gap: var(--active-box-gap);
  align-items: start;
  width: fit-content;
}

.active-box__copy {
  min-width: 0;
}

.active-box__title {
  margin: 0;
}

.active-box__format {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: clamp(18px, 2.6vh, 28px);
  padding: clamp(12px, 2vh, 18px) 0;
  border-top: 1px solid var(--nz-line);
  border-bottom: 1px solid var(--nz-line);
}

.active-box__format > .nz-eyebrow {
  display: block;
}

.active-box__format p {
  font-size: 12.5px;
  line-height: 1.95;
  color: var(--nz-ink-soft);
}

.active-box__schedule {
  margin-top: clamp(18px, 2.6vh, 28px);
}

.active-box__schedule > .nz-eyebrow {
  display: block;
  margin-bottom: clamp(12px, 1.8vh, 18px);
}

/* 竖向时间轴：左侧一条竖线 + 圆点 */
.active-box__flow {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: clamp(20px, 2.8vh, 30px);
  padding-left: 18px;
}

.active-box__flow::before {
  content: '';
  position: absolute;
  top: 8px;
  bottom: 8px;
  left: 3px;
  width: 1px;
  background: rgba(74, 59, 50, 0.18);
}

.active-box__flow-item {
  position: relative;
}

.active-box__flow-item::before {
  content: '';
  position: absolute;
  top: 6px;
  left: -18px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--nz-brown);
}

.active-box__flow-head {
  display: flex;
  align-items: baseline;
  gap: 0;
}

.active-box__flow-time {
  font-size: 11px;
  line-height: 1.75;
  letter-spacing: 0.1em;
  color: var(--nz-muted);
}

.active-box__flow-title {
  margin-top: 6px;
  font-size: 16px;
  font-weight: 400;
  letter-spacing: 0.06em;
}

.active-box__flow-text {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.85;
  color: var(--nz-ink-soft);
}

/* 右侧插槽：尺寸固定，内容不撑开布局 */
.active-box__slot {
  width: var(--active-box-slot-w);
  height: var(--active-box-slot-h);
  min-width: 0;
}

@media (max-width: 900px) {
  .active-box {
    display: block;
    min-height: 100vh;
    padding: calc(var(--nz-header-h) + 16px) 4vw 28px;
  }

  @supports (min-height: 100dvh) {
    .active-box {
      min-height: 100dvh;
    }
  }

  .active-box__layout {
    display: flex;
    flex-direction: column;
    gap: 28px;
    width: 100%;
    max-width: 560px;
    margin-inline: auto;
  }

  .active-box__slot {
    width: 100%;
    height: auto;
  }
}

@media (max-height: 820px) {
  .active-box {
    padding-top: calc(var(--nz-header-h) + 10px);
    padding-bottom: 18px;
  }

  .active-box__format {
    margin-top: 14px;
    padding: 10px 0;
  }

  .active-box__format p {
    font-size: 12px;
    line-height: 1.8;
  }

  .active-box__schedule {
    margin-top: 16px;
  }

  .active-box__schedule > .nz-eyebrow {
    margin-bottom: 10px;
  }

  .active-box__flow {
    gap: 18px;
  }

  .active-box__flow-title {
    margin-top: 4px;
    font-size: 15px;
  }

  .active-box__flow-text {
    margin-top: 3px;
    font-size: 11.5px;
    line-height: 1.7;
  }
}

@media (max-height: 680px) {
  .active-box {
    padding-top: calc(var(--nz-header-h) + 8px);
    padding-bottom: 14px;
  }

  .active-box__title {
    font-size: clamp(26px, 4.6vw, 34px);
  }

  .active-box__format {
    margin-top: 10px;
    padding: 6px 0;
  }

  .active-box__format p {
    font-size: 11.5px;
    line-height: 1.65;
  }

  .active-box__schedule {
    margin-top: 10px;
  }

  .active-box__schedule > .nz-eyebrow {
    margin-bottom: 8px;
  }

  .active-box__flow {
    gap: 12px;
  }

  .active-box__flow-time {
    font-size: 10px;
  }

  .active-box__flow-title {
    margin-top: 3px;
    font-size: 14px;
  }

  .active-box__flow-text {
    margin-top: 2px;
    font-size: 10.5px;
    line-height: 1.6;
  }
}
</style>
