---
name: unified-web-navigator
version: 1.0.0
author: Claude Code + User
description: |
  统一网络浏览与数据采集工具。一站式解决搜索、网页抓取、社交媒体操作、定时监控、数据导出需求。

  核心能力：
  1. 智能路由 - 自动选择最优工具链（WebSearch → WebFetch → Browser CDP）
  2. 统一接口 - 一个入口处理所有网络任务
  3. 状态持久 - 登录态跨 session 保持
  4. 批量处理 - 支持多任务并行执行
  5. 定时监控 - 可配置定时任务自动采集
  6. 数据导出 - 支持 CSV/JSON/Markdown 多种格式
changelog:
  - version: 1.0.0
    date: 2026-03-10
    changes:
      - 初始版本：整合搜索、抓取、浏览器三层能力
      - 实现智能路由引擎
      - 添加定时监控和数据导出功能
---

# Unified Web Navigator

## 设计理念

**"用户只关心结果，不关心工具。"**

你只需要描述需求，系统会自动：
1. 分析任务类型
2. 选择最优工具组合
3. 处理登录和状态
4. 返回统一格式结果

## 三层架构

```
┌─────────────────────────────────────────┐
│  unified-web-navigator (统一入口层)      │
│  - 意图识别                              │
│  - 任务编排                              │
│  - 结果格式化                            │
└─────────────────────────────────────────┘
                   │
        ┌──────────┼──────────┐
        ▼          ▼          ▼
   ┌─────────┐ ┌─────────┐ ┌─────────┐
   │WebSearch│ │WebFetch │ │ Browser │
   │ (搜索)  │ │ (抓取)  │ │ (交互)  │
   └─────────┘ └─────────┘ └─────────┘
        │          │          │
        └──────────┴──────────┘
                   │
        ┌─────────────────────────┐
        │    智能路由决策引擎      │
        │  (自动选择 + 降级策略)   │
        └─────────────────────────┘
```

## 快速开始

### 基础搜索

```
用户: 搜索最新的 AI 发展趋势
系统: 使用 WebSearch → 返回结构化结果
```

### 网页内容获取

```
用户: 获取 https://example.com/article 的内容
系统: 尝试 WebFetch → 失败 → 自动降级到 Browser CDP
```

### 社交媒体操作

```
用户: 查看小红书 @username 的最新笔记
系统: 直接启动 Browser CDP（社交媒体不走 WebFetch）
```

### 定时监控

```
用户: 每小时检查一次这个页面的价格变化
系统: 配置定时任务 → 按计划执行 → 变化时通知
```

### 批量数据采集

```
用户: 批量获取这 50 个链接的标题和摘要
系统: 并行处理 → 统一格式化 → 导出 CSV
```

## 使用方式

**直接描述需求即可**，无需指定工具。

系统支持的自然语言指令：
- "搜索 XXX"
- "打开 XXX 网站"
- "获取 XXX 页面的内容"
- "监控 XXX 页面的变化"
- "导出数据到 XXX 格式"
- "批量处理这些链接"

## 代码使用示例

### 基础搜索

```typescript
import { Web } from './index';

// 简单搜索
const result = await Web.search('AI 最新发展趋势');
console.log(result.content.text);
```

### 社交媒体采集

```typescript
// 小红书用户笔记
const xhsResult = await Web.xhs.user('username', 10);

// 小红书笔记详情
const noteResult = await Web.xhs.note('https://www.xiaohongshu.com/note/xxx');

// 微博用户
const weiboResult = await Web.weibo.user('username', 20);

// Twitter 用户推文
const twitterResult = await Web.twitter.user('elonmusk', 30);
```

### 数据采集

```typescript
// 价格监控
const prices = await Web.collect.prices([
  'https://shop.com/product/1',
  'https://shop.com/product/2'
]);

// 新闻采集
const news = await Web.collect.news([
  'https://news.site/feed',
  'https://tech.blog/rss'
], 5);

// 批量文章采集
const articles = await Web.collect.articles(urls);

// 图片采集
const images = await Web.collect.images(pageUrls);
```

### 定时监控

```typescript
// 添加定时任务
const taskId = Web.schedule({
  id: 'price-monitor-001',
  name: '价格监控',
  cron: '@hourly',  // 每小时执行
  type: 'monitor',
  target: 'https://shop.com/product/1',
  changeDetection: {
    enabled: true,
    onChange: 'notify'
  },
  export: {
    enabled: true,
    format: 'csv',
    outputPath: '~/data/prices.csv',
    fields: ['price', 'timestamp']
  }
});

// 查看所有任务
const tasks = Web.getTasks();

// 暂停/恢复任务
Web.pauseTask(taskId);
Web.resumeTask(taskId);

// 移除任务
Web.unschedule(taskId);
```

### 数据导出

```typescript
// 导出为 CSV
await Web.exportCSV(result, ['title', 'url', 'content'], '~/output.csv');

// 导出为 JSON
await Web.exportJSON(result, '~/output.json');

// 导出为 Markdown
await Web.exportMarkdown(result, '采集报告', '~/output.md');

// 批量导出
await Web.export([result1, result2, result3], {
  format: 'json',
  fields: ['title', 'url'],
  destination: '~/batch-output.json'
});
```

### 高级用法

```typescript
import { navigator, SocialMedia, DataCollector } from './index';

// 使用模板
const request = SocialMedia.xiaohongshu.user('username', 10);
const result = await navigator.execute(request);

// 使用数据采集模板
const priceRequest = DataCollector.prices(productUrls);
const priceResult = await navigator.execute(priceRequest);

// 自定义导出配置
await navigator.export(priceResult, {
  format: 'csv',
  fields: ['product', 'price', 'currency'],
  destination: '~/prices.csv'
});
```

## 高级配置

### 自定义路由策略

如果自动路由不满足需求，可以显式指定：

```typescript
{
  strategy: 'force-browser',  // 强制使用浏览器
  headless: false,            // 可视化操作
  keepSession: true           // 保持登录态
}
```

### 定时任务配置

```typescript
{
  schedule: '0 * * * *',      // cron 表达式
  task: 'monitor-price',
  target: 'https://example.com/product',
  onChange: 'notify'          // 变化时通知
}
```

### 数据导出配置

```typescript
{
  format: 'csv',              // csv | json | markdown
  fields: ['title', 'url', 'content', 'timestamp'],
  destination: '~/data/output.csv'
}
```

## 工具选择逻辑

系统按以下规则自动选择工具：

| 场景 | 首选工具 | 降级策略 |
|------|---------|---------|
| 纯搜索 | WebSearch | 无 |
| 已知 URL 的静态页面 | WebFetch | Browser CDP |
| 社交媒体/内容平台 | Browser CDP | 无 |
| 需要登录的页面 | Browser CDP | 无 |
| 动态渲染页面 | Browser CDP | 无 |
| 批量任务 | 并行处理 | 串行降级 |

## 状态管理

- **登录态**：保存在独立 Chrome profile 中，跨 session 保持
- **Cookies**：自动同步到 profile
- **LocalStorage**：持久化保存

## 错误处理

- **网络超时**：自动重试 3 次
- **工具失败**：自动降级到下一层
- **登录过期**：检测后提示重新登录
- **反爬拦截**：自动调整请求频率

## 目录结构

```
unified-web-navigator/
├── SKILL.md              # 本文件
├── adapters/
│   ├── search-adapter.ts     # WebSearch 封装
│   ├── fetch-adapter.ts      # WebFetch 封装
│   └── browser-adapter.ts    # Browser CDP 封装
├── routers/
│   └── smart-router.ts       # 智能路由引擎
├── exporters/
│   ├── csv-exporter.ts       # CSV 导出
│   ├── json-exporter.ts      # JSON 导出
│   └── markdown-exporter.ts  # Markdown 导出
├── schedulers/
│   └── task-scheduler.ts     # 定时任务调度
└── templates/
    ├── social-media.ts       # 社交媒体模板
    └── data-collection.ts    # 数据采集模板
```

## 依赖

- Node.js >= 18
- Chrome 浏览器
- agent-browser (npm 全局安装)
- playwright (可选，备用方案)

## 安装检查

```bash
bash ~/.claude/skills/unified-web-navigator/scripts/check-deps.sh
```
