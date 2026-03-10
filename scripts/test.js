#!/usr/bin/env node
/**
 * Unified Web Navigator - 测试脚本
 *
 * 使用方法:
 *   node test.js [测试类型]
 *
 * 测试类型:
 *   all       - 运行所有测试 (默认)
 *   search    - 测试搜索功能
 *   fetch     - 测试网页抓取
 *   browser   - 测试浏览器交互
 *   social    - 测试社交媒体模板
 *   export    - 测试数据导出
 *   scheduler - 测试定时任务
 */

const fs = require('fs');
const path = require('path');

// 简单的测试框架
class TestRunner {
  constructor() {
    this.tests = [];
    this.passed = 0;
    this.failed = 0;
  }

  async test(name, fn) {
    this.tests.push({ name, fn });
  }

  async run() {
    console.log('\n========================================');
    console.log('Unified Web Navigator - 测试套件');
    console.log('========================================\n');

    for (const { name, fn } of this.tests) {
      try {
        await fn();
        console.log(`✓ ${name}`);
        this.passed++;
      } catch (error) {
        console.log(`✗ ${name}`);
        console.log(`  错误: ${error.message}`);
        this.failed++;
      }
    }

    console.log('\n----------------------------------------');
    console.log(`测试结果: ${this.passed} 通过, ${this.failed} 失败`);
    console.log('========================================\n');

    return this.failed === 0;
  }
}

const runner = new TestRunner();

// ============ 基础功能测试 ============

runner.test('检查 skill 目录结构', async () => {
  const requiredFiles = [
    'SKILL.md',
    'index.ts',
    'types.ts',
    'adapters/search-adapter.ts',
    'adapters/fetch-adapter.ts',
    'adapters/browser-adapter.ts',
    'routers/smart-router.ts',
    'exporters/csv-exporter.ts',
    'exporters/json-exporter.ts',
    'exporters/markdown-exporter.ts',
    'exporters/unified-exporter.ts',
    'schedulers/task-scheduler.ts',
    'templates/social-media.ts',
    'templates/data-collection.ts'
  ];

  const skillDir = path.join(process.env.HOME, '.claude/skills/unified-web-navigator');

  for (const file of requiredFiles) {
    const filePath = path.join(skillDir, file);
    if (!fs.existsSync(filePath)) {
      throw new Error(`缺少文件: ${file}`);
    }
  }
});

runner.test('检查依赖检查脚本', async () => {
  const scriptPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/scripts/check-deps.sh'
  );

  if (!fs.existsSync(scriptPath)) {
    throw new Error('check-deps.sh 不存在');
  }

  const stats = fs.statSync(scriptPath);
  if (!(stats.mode & 0o111)) {
    throw new Error('check-deps.sh 没有执行权限');
  }
});

// ============ 类型定义测试 ============

runner.test('检查类型定义完整性', async () => {
  const typesPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/types.ts'
  );

  const content = fs.readFileSync(typesPath, 'utf8');

  const requiredTypes = [
    'WebRequest',
    'WebResponse',
    'SearchResult',
    'FetchResult',
    'BrowserResult',
    'ExportConfig',
    'ScheduledTask'
  ];

  for (const type of requiredTypes) {
    if (!content.includes(type)) {
      throw new Error(`缺少类型定义: ${type}`);
    }
  }
});

// ============ 适配器测试 ============

runner.test('检查 SearchAdapter 实现', async () => {
  const adapterPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/adapters/search-adapter.ts'
  );

  const content = fs.readFileSync(adapterPath, 'utf8');

  if (!content.includes('export class SearchAdapter')) {
    throw new Error('SearchAdapter 类未导出');
  }

  if (!content.includes('async search(')) {
    throw new Error('search 方法未实现');
  }
});

runner.test('检查 FetchAdapter 实现', async () => {
  const adapterPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/adapters/fetch-adapter.ts'
  );

  const content = fs.readFileSync(adapterPath, 'utf8');

  if (!content.includes('export class FetchAdapter')) {
    throw new Error('FetchAdapter 类未导出');
  }

  if (!content.includes('async fetch(')) {
    throw new Error('fetch 方法未实现');
  }
});

runner.test('检查 BrowserAdapter 实现', async () => {
  const adapterPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/adapters/browser-adapter.ts'
  );

  const content = fs.readFileSync(adapterPath, 'utf8');

  if (!content.includes('export class BrowserAdapter')) {
    throw new Error('BrowserAdapter 类未导出');
  }

  const requiredMethods = ['open', 'snapshot', 'click', 'fill', 'scroll', 'screenshot', 'eval'];

  for (const method of requiredMethods) {
    if (!content.includes(`async ${method}(`)) {
      throw new Error(`${method} 方法未实现`);
    }
  }
});

// ============ 路由引擎测试 ============

runner.test('检查 SmartRouter 实现', async () => {
  const routerPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/routers/smart-router.ts'
  );

  const content = fs.readFileSync(routerPath, 'utf8');

  if (!content.includes('export class SmartRouter')) {
    throw new Error('SmartRouter 类未导出');
  }

  if (!content.includes('async execute(')) {
    throw new Error('execute 方法未实现');
  }

  if (!content.includes('analyzeRequest')) {
    throw new Error('analyzeRequest 方法未实现');
  }
});

// ============ 导出器测试 ============

runner.test('检查 CSV Exporter 实现', async () => {
  const exporterPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/exporters/csv-exporter.ts'
  );

  const content = fs.readFileSync(exporterPath, 'utf8');

  if (!content.includes('export class CSVExporter')) {
    throw new Error('CSVExporter 类未导出');
  }

  if (!content.includes('async export(')) {
    throw new Error('export 方法未实现');
  }
});

runner.test('检查 JSON Exporter 实现', async () => {
  const exporterPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/exporters/json-exporter.ts'
  );

  const content = fs.readFileSync(exporterPath, 'utf8');

  if (!content.includes('export class JSONExporter')) {
    throw new Error('JSONExporter 类未导出');
  }
});

runner.test('检查 Markdown Exporter 实现', async () => {
  const exporterPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/exporters/markdown-exporter.ts'
  );

  const content = fs.readFileSync(exporterPath, 'utf8');

  if (!content.includes('export class MarkdownExporter')) {
    throw new Error('MarkdownExporter 类未导出');
  }
});

// ============ 调度器测试 ============

runner.test('检查 TaskScheduler 实现', async () => {
  const schedulerPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/schedulers/task-scheduler.ts'
  );

  const content = fs.readFileSync(schedulerPath, 'utf8');

  if (!content.includes('export class TaskScheduler')) {
    throw new Error('TaskScheduler 类未导出');
  }

  const requiredMethods = ['addTask', 'removeTask', 'pauseTask', 'resumeTask', 'executeNow'];

  for (const method of requiredMethods) {
    if (!content.includes(`${method}(`)) {
      throw new Error(`${method} 方法未实现`);
    }
  }
});

// ============ 模板测试 ============

runner.test('检查 SocialMedia 模板', async () => {
  const templatePath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/templates/social-media.ts'
  );

  const content = fs.readFileSync(templatePath, 'utf8');

  if (!content.includes('export class SocialMediaTemplates')) {
    throw new Error('SocialMediaTemplates 类未导出');
  }

  const requiredMethods = ['xiaohongshuUserNotes', 'xiaohongshuNoteDetail', 'weiboUserPosts', 'twitterUserTweets'];

  for (const method of requiredMethods) {
    if (!content.includes(`static ${method}(`)) {
      throw new Error(`${method} 方法未实现`);
    }
  }
});

runner.test('检查 DataCollection 模板', async () => {
  const templatePath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/templates/data-collection.ts'
  );

  const content = fs.readFileSync(templatePath, 'utf8');

  if (!content.includes('export class DataCollectionTemplates')) {
    throw new Error('DataCollectionTemplates 类未导出');
  }

  const requiredMethods = ['batchCollection', 'priceMonitor', 'newsCollection'];

  for (const method of requiredMethods) {
    if (!content.includes(`static ${method}(`)) {
      throw new Error(`${method} 方法未实现`);
    }
  }
});

// ============ 主入口测试 ============

runner.test('检查主入口导出', async () => {
  const indexPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/index.ts'
  );

  const content = fs.readFileSync(indexPath, 'utf8');

  const requiredExports = [
    'UnifiedWebNavigator',
    'navigator',
    'Web',
    'smartRouter',
    'taskScheduler',
    'unifiedExporter'
  ];

  for (const exp of requiredExports) {
    // 支持 export class X, export const X, export function X, export { X }
    const exportPattern = new RegExp(`export\\s+(?:class|const|function|let|var)?\\s*\\{?\\s*${exp}\\b`);
    if (!exportPattern.test(content)) {
      throw new Error(`未导出: ${exp}`);
    }
  }
});

// ============ 新增模块测试 ============

runner.test('检查中间件系统', async () => {
  const middlewarePath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/middleware.ts'
  );

  const content = fs.readFileSync(middlewarePath, 'utf8');

  if (!content.includes('export class MiddlewareChain')) {
    throw new Error('MiddlewareChain 类未导出');
  }

  const requiredExports = ['middlewareChain', 'rateLimitMiddleware', 'retryMiddleware'];
  for (const exp of requiredExports) {
    if (!content.includes(`export function ${exp}`) && !content.includes(`export const ${exp}`)) {
      throw new Error(`未导出: ${exp}`);
    }
  }
});

runner.test('检查日志系统', async () => {
  const loggerPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/logger.ts'
  );

  const content = fs.readFileSync(loggerPath, 'utf8');

  if (!content.includes('export class Logger')) {
    throw new Error('Logger 类未导出');
  }

  if (!content.includes('export const logger')) {
    throw new Error('logger 单例未导出');
  }
});

runner.test('检查限流系统', async () => {
  const rateLimiterPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/rate-limiter.ts'
  );

  const content = fs.readFileSync(rateLimiterPath, 'utf8');

  const requiredClasses = ['TokenBucket', 'SlidingWindow', 'RateLimiterManager'];
  for (const cls of requiredClasses) {
    if (!content.includes(`export class ${cls}`)) {
      throw new Error(`${cls} 类未导出`);
    }
  }
});

runner.test('检查数据管道', async () => {
  const pipelinePath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/pipeline.ts'
  );

  const content = fs.readFileSync(pipelinePath, 'utf8');

  const requiredClasses = ['Validators', 'Cleaners', 'Pipeline'];
  for (const cls of requiredClasses) {
    if (!content.includes(`export class ${cls}`)) {
      throw new Error(`${cls} 类未导出`);
    }
  }
});

runner.test('检查配置系统', async () => {
  const configPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/config.ts'
  );

  const content = fs.readFileSync(configPath, 'utf8');

  if (!content.includes('export class ConfigManager')) {
    throw new Error('ConfigManager 类未导出');
  }
});

// ============ 文档测试 ============

runner.test('检查 SKILL.md 文档', async () => {
  const docPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/SKILL.md'
  );

  const content = fs.readFileSync(docPath, 'utf8');

  const requiredSections = [
    '快速开始',
    '使用方式',
    '工具选择逻辑',
    '目录结构'
  ];

  for (const section of requiredSections) {
    if (!content.includes(section)) {
      throw new Error(`文档缺少章节: ${section}`);
    }
  }
});

// ============ 运行测试 ============

async function main() {
  const success = await runner.run();

  if (success) {
    console.log('🎉 所有测试通过！Skill 已就绪。\n');
    console.log('新增功能:');
    console.log('  ✓ 中间件系统 (middleware.ts)');
    console.log('  ✓ 日志系统 (logger.ts)');
    console.log('  ✓ 限流系统 (rate-limiter.ts)');
    console.log('  ✓ 数据管道 (pipeline.ts)');
    console.log('  ✓ 配置系统 (config.ts)\n');
    console.log('使用方式:');
    console.log('  1. 依赖检查: bash ~/.claude/skills/unified-web-navigator/scripts/check-deps.sh');
    console.log('  2. 基础测试: node scripts/test.js');
    console.log('  3. 功能测试: node scripts/test-functional.js');
    console.log('  4. 查看示例: cat EXAMPLES.md');
    console.log('  5. 自然语言: 直接描述需求\n');
    process.exit(0);
  } else {
    console.log('⚠️  部分测试失败，请检查实现。\n');
    process.exit(1);
  }
}

main().catch(console.error);
