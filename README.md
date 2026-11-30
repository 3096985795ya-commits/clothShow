# 南枝 NANZHI · 官网

Vite + Vue 3 项目，已集成 Vue Router、Pinia、Element Plus。

## 技术栈

- Vite 8
- Vue 3（`<script setup>` + Composition API）
- Vue Router 4（history 模式、路由懒加载、404 兜底）
- Pinia 状态管理（购物袋、浏览记录、登录态、互动投稿，均持久化到 localStorage）
- Element Plus（中文语言包、图标已全局注册）

## 常用命令

```bash
npm install      # 安装依赖
npm run dev      # 本地开发
npm run build    # 生产构建
npm run preview  # 预览构建产物
```

## 页面

| 路由 | 页面 | 状态 |
| --- | --- | --- |
| `/` | 首页 | 已完成：Banner（品牌理念 / 品牌概念 / 限时礼遇）、穿着有枝、南枝来信、新品、热门 |
| `/products` | 服装列表 | 已实现：搜索、分类、筛选、排序、分页 |
| `/products/:id` | 商品详情 | 已实现 |
| `/brand` | 品牌故事 | 已实现 |
| `/wardrobe` | 南枝衣橱 / 穿着有枝 | 已实现 |
| `/letters` | 南枝来信 / 穿着反馈 | 已实现 |
| `/mine` | 我的 | 已实现：登录、购物袋、浏览记录、退出 |

## 目录结构

```
├── public/                # 静态资源（不经过打包）
├── src/
│   ├── assets/img/        # 品牌 logo（png / gif）
│   ├── components/        # 头部、页脚、商品卡、购物袋抽屉等
│   ├── data/              # 品牌文案与商品 mock 数据
│   ├── directives/        # v-reveal 滚动进场指令
│   ├── router/            # 路由配置
│   ├── stores/            # cart / history / user / submissions
│   ├── styles/            # 全局样式与设计变量
│   ├── utils/             # 工具函数
│   ├── views/             # 页面级组件
│   ├── App.vue
│   └── main.js
├── jsconfig.json          # @ 别名提示
└── vite.config.js         # 别名、/api 代理、构建配置
```

## 约定

- 路径别名：`@` 指向 `src`
- 设计变量集中在 `src/styles/index.css`（色板、字体、间距、Element Plus 主题覆盖）
- 接口代理：`/api` 默认代理到 `http://localhost:8080`（见 `vite.config.js`）
- 目前商品、用户、投稿均为本地 mock，接后端时替换 `src/data`、`src/stores` 中的实现即可
- Element Plus 采用全量引入（`main.js`），如需按需引入可改用
  `unplugin-auto-import` + `unplugin-vue-components`
