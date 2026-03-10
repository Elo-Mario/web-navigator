# Unified Web Navigator - 使用示例

本示例展示如何使用 unified-web-navigator 的各种高级功能。

## 基础使用

```typescript
import { Web, navigator } from './index';

// 简单搜索
const searchResult = await Web.search('AI 最新发展趋势');
console.log(searchResult.content.text);

// 获取网页内容
const fetchResult = await Web.fetch('https://example.com/article');
console.log(fetchResult.content.markdown);

// 浏览器交互
const interactResult = await Web.interact('https://example.com/login', [
  { type: 'fill', selector: '#username', value: 'user' },
  { type: 'fill', selector: '#password', value: 'pass' },
  { type: 'click', selector: '#login-btn' }
]);
```

## 中间件系统

```typescript
import { middlewareChain, rateLimitMiddleware, retryMiddleware, loggingMiddleware } from './middleware';
import { logger } from './logger';

// 添加限流中间件 (每分钟最多10个请求)
middlewareChain.usePre(rateLimitMiddleware(10, 60000));

// 添加重试中间件 (最多3次，指数退避)
middlewareChain.usePre(retryMiddleware(3, 1000));

// 添加日志中间件
middlewareChain.usePre(loggingMiddleware((msg, level, meta) => {
  logger[level](msg, 'Middleware', meta);
}));

// 执行请求
const result = await middlewareChain.execute(
  { intent: 'fetch', target: 'https://example.com' },
  async (req) => await navigator.execute(req)
);
```

## 日志系统

```typescript
import { logger, Logger, requestLogger, performanceLogger } from './logger';

// 基本日志
logger.info('任务开始', 'Task');
logger.warn('注意: 请求较慢', 'Network');
logger.error('请求失败', 'Network', { error: 'timeout' });

// 创建自定义日志记录器
const myLogger = new Logger({
  level: 'debug',
  toConsole: true,
  toFile: true,
  filePath: './logs/my-app.log',
  format: 'json'
});

// 性能计时
const endTimer = myLogger.time('数据处理', 'Processing');
// ... 执行操作 ...
endTimer(); // 自动记录耗时

// 请求日志
requestLogger.logRequest({ intent: 'search', target: 'test' });
requestLogger.logResponse({ success: true, duration: 1500 });

// 性能指标
performanceLogger.record('search', 1500);
const stats = performanceLogger.getStats('search');
console.log(`平均耗时: ${stats.avg}ms`);
```

## 限流系统

```typescript
import { RateLimiterManager, TokenBucket, SlidingWindow } from './rate-limiter';

// 创建限流管理器
const rateLimiter = new RateLimiterManager({
  requestsPerSecond: 5,
  burstCapacity: 10,
  requestsPerMinute: 100,
  maxConcurrency: 3,
  cooldownMs: 1000
});

// 配置域名限流
rateLimiter.configureDomain({
  domain: 'api.example.com',
  requestsPerSecond: 2,
  requestsPerMinute: 60,
  maxConcurrency: 2
});

// 执行限流控制的任务
const result = await rateLimiter.execute(
  'https://api.example.com/data',
  async () => {
    // 实际的请求逻辑
    return await fetch('https://api.example.com/data');
  }
);

// 获取统计信息
console.log(rateLimiter.getStats());
```

## 数据管道

```typescript
import { Validators, Cleaners, Pipeline, Pipelines } from './pipeline';

// URL 验证
const urlValidator = Validators.url();
const result = urlValidator('https://example.com');
console.log(result.valid ? '有效' : '无效');

// 组合验证器
const composedValidator = Validators.compose(
  Validators.required(),
  Validators.length(1, 100),
  Validators.url()
);

// 数据清洗
const cleaned = Cleaners.deepClean({
  name: '  Test  User  ',
  email: '<p>user@example.com</p>',
  tags: ['  a  ', '  b  ', null, '  c  ']
});
// 结果: { name: 'Test User', email: 'user@example.com', tags: ['a', 'b', 'c'] }

// 使用预设管道
const urlPipeline = Pipelines.urlCleaning();
const cleanUrl = urlPipeline.execute('  https://example.com/  ');
// 结果: 'https://example.com'

// 自定义管道
const textPipeline = new Pipeline<string>()
  .pipe(Cleaners.stripHtml)
  .pipe(Cleaners.collapseWhitespace)
  .pipe(text => text.toLowerCase());

const normalized = textPipeline.execute('<p>Hello   World</p>');
// 结果: 'hello world'
```

## 配置系统

```typescript
import { configManager, config, updateConfig, getConfigSummary } from './config';

// 从文件加载配置
configManager.loadFromFile('./config.json');

// 更新配置
updateConfig({
  network: { timeout: 30000 },
  cache: { enabled: true, ttl: 600000 }
});

// 获取当前配置
console.log(config);

// 获取配置摘要
console.log(getConfigSummary());

// 保存配置到文件
configManager.saveToFile('./config.json');

// 重置为默认配置
configManager.reset();
```

## 数据导出

```typescript
import { Web } from './index';

// 搜索并导出为 CSV
const result = await Web.search('TypeScript 教程');
await Web.exportCSV(
  result,
  ['title', 'url', 'snippet'],
  '~/output.csv'
);

// 导出为 JSON
await Web.exportJSON(result, '~/output.json');

// 导出为 Markdown
await Web.exportMarkdown(result, '搜索结果', '~/output.md');

// 批量导出
const results = [
  await Web.search('topic1'),
  await Web.search('topic2'),
  await Web.search('topic3')
];
await Web.export(results, {
  format: 'json',
  fields: ['title', 'url'],
  destination: '~/batch-output.json'
});
```

## 社交媒体操作

```typescript
import { Web } from './index';

// 小红书用户笔记
const xhsUser = await Web.xhs.user('username', 10);
console.log(xhsUser.content.items);

// 小红书笔记详情
const xhsNote = await Web.xhs.note('https://www.xiaohongshu.com/note/xxx');

// 微博用户
const weiboUser = await Web.weibo.user('username', 20);

// Twitter 用户推文
const tweets = await Web.twitter.user('elonmusk', 30);
```

## 完整示例：价格监控

```typescript
import { Web } from './index';
import { middlewareChain, rateLimitMiddleware, loggingMiddleware } from './middleware';
import { logger } from './logger';

// 配置中间件
middlewareChain.usePre(rateLimitMiddleware(10, 60000));
middlewareChain.usePre(loggingMiddleware((msg, level, meta) => {
  logger[level](msg, 'PriceMonitor', meta);
}));

// 监控商品价格
async function monitorPrices(urls: string[]) {
  const results = [];

  for (const url of urls) {
    try {
      // 获取页面内容
      const result = await Web.fetch(url, {
        selectors: {
          price: '.price',
          title: '.product-title'
        }
      });

      results.push({
        url,
        title: result.content.data.title,
        price: result.content.data.price,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error(`监控失败: ${url}`, 'PriceMonitor', { error });
    }
  }

  return results;
}

// 运行监控
const products = [
  'https://shop1.com/product/1',
  'https://shop2.com/product/2'
];

const prices = await monitorPrices(products);

// 导出结果
await Web.exportCSV(
  { content: { items: prices } },
  ['url', 'title', 'price', 'timestamp'],
  '~/prices.csv'
);
```

## 完整示例：批量数据采集

```typescript
import { Web } from './index';
import { Pipeline, Cleaners, Validators } from './pipeline';
import { RateLimiterManager } from './rate-limiter';

// 创建限流器
const limiter = new RateLimiterManager({
  requestsPerSecond: 2,
  maxConcurrency: 2
});

// 定义数据管道
const articlePipeline = new Pipeline()
  .pipe(data => ({
    ...data,
    content: Cleaners.stripHtml(data.content)
  }))
  .pipe(data => ({
    ...data,
    wordCount: data.content.split(/\s+/).length
  }));

// 采集文章
async function collectArticles(urls: string[]) {
  const articles = [];

  for (const url of urls) {
    const result = await limiter.execute(url, async () => {
      const response = await Web.fetch(url, {
        extractContent: true,
        selectors: {
          title: 'h1',
          author: '.author',
          content: '.article-content'
        }
      });

      // 通过管道处理数据
      return articlePipeline.execute({
        url,
        ...response.content.data,
        collectedAt: new Date().toISOString()
      });
    });

    articles.push(result);
  }

  return articles;
}

// 运行采集
const articleUrls = [
  'https://example.com/article1',
  'https://example.com/article2',
  'https://example.com/article3'
];

const articles = await collectArticles(articleUrls);

// 导出为 Markdown 报告
const markdown = articles.map(a => `
# ${a.title}

**作者**: ${a.author}
**字数**: ${a.wordCount}
**链接**: ${a.url}

${a.content.substring(0, 500)}...

---
`).join('\n');

await fs.writeFile('~/articles.md', markdown);
```
