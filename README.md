# Unified Web Navigator

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue.svg)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)

一站式网络浏览与数据采集工具，统一搜索、网页抓取、浏览器交互、数据导出和定时监控功能。

## 设计理念

**"用户只关心结果，不关心工具。"**

只需描述需求，系统自动：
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

## 功能特性

### 核心功能
- 🔍 **智能搜索** - 自动选择最优搜索策略
- 🌐 **网页抓取** - 支持静态和动态页面
- 🖱️ **浏览器交互** - CDP 控制，点击、填写、截图
- 📊 **数据导出** - CSV、JSON、Markdown 格式
- ⏰ **定时任务** - Cron 表达式支持

### 增强模块
- 🔧 **中间件系统** - 限流、重试、验证、缓存、日志
- 📝 **结构化日志** - 多级别、文件轮转、JSON 格式
- ⏱️ **智能限流** - 令牌桶、滑动窗口、自适应限流
- 🔄 **数据管道** - 验证、清洗、去重、质量评分
- ⚙️ **配置系统** - 默认配置、文件加载、环境变量

## 快速开始

### 安装

```bash
# 克隆仓库
git clone https://github.com/imnairo/web-navigator.git
cd web-navigator

# 安装依赖
npm install

# 检查依赖
bash scripts/check-deps.sh
```

### 基础使用

```typescript
import { Web, navigator } from './index';

// 搜索
const result = await Web.search('AI 最新发展趋势');
console.log(result.content.text);

// 获取网页
const page = await Web.fetch('https://example.com/article');
console.log(page.content.markdown);

// 浏览器交互
const login = await Web.interact('https://example.com/login', [
  { type: 'fill', selector: '#username', value: 'user' },
  { type: 'fill', selector: '#password', value: 'pass' },
  { type: 'click', selector: '#login-btn' }
]);

// 社交媒体
const xhs = await Web.xhs.user('username', 10);
const weibo = await Web.weibo.user('username', 20);
const tweets = await Web.twitter.user('elonmusk', 30);

// 导出数据
await Web.exportCSV(result, ['title', 'url', 'snippet'], './output.csv');
await Web.exportJSON(result, './output.json');
```

### 高级用法

```typescript
import { middlewareChain, rateLimitMiddleware, loggingMiddleware } from './middleware';
import { logger } from './logger';
import { RateLimiterManager } from './rate-limiter';

// 配置中间件
middlewareChain.usePre(rateLimitMiddleware(10, 60000));
middlewareChain.usePre(loggingMiddleware((msg, level, meta) => {
  logger[level](msg, 'App', meta);
}));

// 限流控制
const limiter = new RateLimiterManager({
  requestsPerSecond: 5,
  maxConcurrency: 3
});

const result = await limiter.execute('https://api.example.com', async () => {
  return await fetchData();
});
```

## 项目结构

```
web-navigator/
├── adapters/
│   ├── search-adapter.ts      # 搜索适配器
│   ├── fetch-adapter.ts       # 抓取适配器
│   └── browser-adapter.ts     # 浏览器适配器
├── routers/
│   └── smart-router.ts        # 智能路由
├── exporters/
│   ├── csv-exporter.ts        # CSV 导出
│   ├── json-exporter.ts       # JSON 导出
│   ├── markdown-exporter.ts   # Markdown 导出
│   └── unified-exporter.ts    # 统一导出
├── schedulers/
│   └── task-scheduler.ts      # 定时任务
├── templates/
│   ├── social-media.ts        # 社交媒体模板
│   └── data-collection.ts     # 数据采集模板
├── scripts/
│   ├── check-deps.sh          # 依赖检查
│   ├── test.js                # 基础测试
│   └── test-functional.js     # 功能测试
├── index.ts                   # 主入口
├── types.ts                   # 类型定义
├── config.ts                  # 配置系统
├── middleware.ts              # 中间件系统
├── logger.ts                  # 日志系统
├── rate-limiter.ts            # 限流系统
├── pipeline.ts                # 数据管道
├── SKILL.md                   # 使用文档
├── EXAMPLES.md                # 使用示例
├── CHANGELOG.md               # 变更日志
├── README.md                  # 本文件
├── package.json               # 包配置
└── tsconfig.json              # TS 配置
```

## 测试

```bash
# 基础测试（20项）
node scripts/test.js

# 功能测试（16项）
node scripts/test-functional.js
```

## 依赖

- Node.js >= 18
- Chrome 浏览器
- agent-browser (npm 全局安装)

## 贡献

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

## 作者

- GitHub: [@imnairo](https://github.com/imnairo)

---

**使用 Claude Code 开发** | 会话 ID: `69912911-4d78-4aeb-b510-6aaf6723b1a0`
