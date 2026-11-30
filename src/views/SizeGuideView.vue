<script setup>
const sizeRows = [
  ['XS', '150-158 / 40-45kg', '78-82', '60-64', '84-88'],
  ['S', '155-162 / 45-50kg', '82-86', '64-68', '88-92'],
  ['M', '158-165 / 50-55kg', '86-90', '68-72', '92-96'],
  ['L', '160-168 / 55-62kg', '90-94', '72-76', '96-100'],
  ['XL', '165-172 / 62-70kg', '94-100', '76-82', '100-104'],
]
</script>

<template>
  <div class="guide-page">
    <div class="nz-container guide-page__inner">

      <nav class="guide-crumbs">
        <router-link to="/">首页</router-link>
        <span>/</span>
        <em>尺码与版型指南</em>
      </nav>

      <header class="guide-head">
        <h1 class="nz-serif guide-head__title">尺码与版型指南</h1>
      </header>

      <article class="guide-body">
        <h4>📏 第一步：准备一把软尺，倾听身体的真实数据</h4>
        <p>
          请不要紧勒，保持自然呼吸，将软尺贴合身体曲线测量。建议穿着轻薄贴身的衣物，或者裸身测量更准确。
        </p>
        <ul>
          <li><strong>胸围</strong>：经过胸部最高点，水平环绕一圈。</li>
          <li><strong>腰围</strong>：找到腰部最细处（通常在肋骨最下缘与肚脐之间），水平环绕一圈。</li>
          <li><strong>臀围</strong>：双腿自然并拢，经过臀部最丰满处，水平环绕一圈。</li>
          <li><strong>肩宽</strong>：从后背左肩骨端点，沿后颈根部，水平量至右肩骨端点。</li>
        </ul>

        <h4>👗 第二步：认识南枝的版型语言</h4>
        <p>南枝不做“千人一面”的衣服，我们通过不同的版型，包容每一种身形：</p>
        <div>
          <p>
            <strong>【H型 | 直筒版型】</strong>：线条流畅，不强调腰身。适合大多数身材，遮肉显瘦，自带松弛感，是日常通勤的首选。
          </p>
          <p>
            <strong>【A型 | 伞形版型】</strong>：上窄下宽，重心在下。完美修饰梨形身材，隐藏假胯宽和粗大腿，轻盈飘逸。
          </p>
          <p>
            <strong>【X型 | 收腰版型】</strong>：强调腰线，凸显女性曲线。适合沙漏型身材，或者想要优化身材比例的女生。
          </p>
          <p>
            <strong>【O型 | 茧型版型】</strong>：肩线和下摆收缩，中间宽大。对苹果型身材极其友好，舒适且带有慵懒的文艺感。
          </p>
        </div>

        <h4>📊 第三步：找到你的专属尺码（单位：cm）</h4>
        <p class="guide-note">注：以下为标准参考表。</p>
        <div class="guide__table-wrap">
          <table class="guide__table">
            <thead>
              <tr>
                <th>尺码</th>
                <th>建议身高 / 体重</th>
                <th>胸围</th>
                <th>腰围</th>
                <th>臀围</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in sizeRows" :key="row[0]">
                <td v-for="(cell, index) in row" :key="index">{{ cell }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped>
.guide__table-wrap {
  margin-top: 6px;
  overflow-x: auto;
}

.guide__table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  white-space: nowrap;
}

.guide__table th,
.guide__table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--nz-line);
  font-weight: 400;
  text-align: left;
}

.guide__table th {
  font-size: 11px;
  letter-spacing: 0.06em;
  color: var(--nz-muted);
}
</style>
