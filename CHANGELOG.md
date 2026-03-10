# Changelog

## [1.0.0] - 2026-03-10

### Features

#### Core Modules
- **Search Adapter** (`adapters/search-adapter.ts`)
  - 支持基础搜索和高级搜索
  - 结果去重和排序
  - 批量搜索支持
  - 时间过滤

- **Fetch Adapter** (`adapters/fetch-adapter.ts`)
  - HTTP 请求获取网页内容
  - 内存缓存（TTL）
  - 重试机制（指数退避）
  - HTML 转 Markdown
  - 批量获取支持

- **Browser Adapter** (`adapters/browser-adapter.ts`)
  - CDP 浏览器控制
  - 元素等待和交互
  - 会话管理（Profile 持久化）
  - 性能指标收集
  - 截图功能

#### New Modules

- **Middleware System** (`middleware.ts`)
  - 中间件链式执行
  - 内置中间件：限流、重试、验证、缓存、日志
  - 前置/后置处理支持
  - 错误处理中间件

- **Logger** (`logger.ts`)
  - 多级别日志：debug, info, warn, error
  - 控制台和文件输出
  - 日志轮转
  - 结构化 JSON 格式
  - 性能指标记录

- **Rate Limiter** (`rate-limiter.ts`)
  - 令牌桶限流
  - 滑动窗口限流
  - 信号量并发控制
  - 域名级限流
  - 自适应限流

- **Data Pipeline** (`pipeline.ts`)
  - 可组合验证器
  - 数据清洗和去重
  - 模糊去重（Levenshtein 距离）
  - 数据质量评分
  - 预设管道

- **Configuration** (`config.ts`)
  - 默认配置管理
  - 文件加载/保存
  - 环境变量覆盖
  - 配置验证

#### Export Modules
- **CSV Exporter** - 支持字段选择和转义
- **JSON Exporter** - 格式化输出
- **Markdown Exporter** - 模板支持
- **Unified Exporter** - 统一接口，批量导出

#### Templates
- **Social Media** - 小红书、微博、Twitter 模板
- **Data Collection** - 价格监控、新闻采集、文章采集

#### Scheduler
- 定时任务调度
- Cron 表达式支持
- 任务暂停/恢复

### Design Rationale

采用三层架构设计：
1. **统一入口层** - 意图识别、任务编排、结果格式化
2. **工具层** - WebSearch、WebFetch、Browser CDP
3. **智能路由** - 自动选择最优工具并降级

新增模块采用单一职责原则：
- 每个模块专注于一个功能领域
- 清晰的接口定义
- 可组合使用

### Notes & Caveats

- Browser Adapter 需要 Chrome 浏览器
- 限流配置需根据目标站点调整
- 日志文件默认保存在 `~/.claude/skills/unified-web-navigator/logs/`
- 配置文件支持 JSON 格式

### Testing

- 基础测试：15 项全部通过
- 功能测试：16 项全部通过
- 测试命令：`node scripts/test.js` 和 `node scripts/test-functional.js`
