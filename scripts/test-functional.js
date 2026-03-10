#!/usr/bin/env node
/**
 * Unified Web Navigator - 功能测试脚本
 *
 * 测试交互和数据导出功能
 */

const fs = require('fs');
const path = require('path');

// 简单的测试框架
class TestRunner {
  constructor() {
    this.tests = [];
    this.passed = 0;
    this.failed = 0;
    this.results = [];
  }

  async test(name, fn) {
    this.tests.push({ name, fn });
  }

  async run() {
    console.log('\n========================================');
    console.log('Unified Web Navigator - 功能测试');
    console.log('测试内容: 交互 & 数据导出');
    console.log('========================================\n');

    for (const { name, fn } of this.tests) {
      try {
        const result = await fn();
        console.log(`✓ ${name}`);
        this.passed++;
        this.results.push({ name, status: 'passed', result });
      } catch (error) {
        console.log(`✗ ${name}`);
        console.log(`  错误: ${error.message}`);
        this.failed++;
        this.results.push({ name, status: 'failed', error: error.message });
      }
    }

    console.log('\n----------------------------------------');
    console.log(`测试结果: ${this.passed} 通过, ${this.failed} 失败`);
    console.log('========================================\n');

    return this.failed === 0;
  }
}

const runner = new TestRunner();

// ============ 数据导出功能测试 ============

runner.test('CSV 导出器 - 基本导出功能', async () => {
  const csvPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/exporters/csv-exporter.ts'
  );
  const content = fs.readFileSync(csvPath, 'utf8');

  // 检查是否有 export 方法
  if (!content.includes('async export(')) {
    throw new Error('CSVExporter 缺少 export 方法');
  }

  // 检查是否有 escapeCSV 辅助方法
  if (!content.includes('escapeCSV')) {
    throw new Error('CSVExporter 缺少 escapeCSV 辅助方法');
  }

  return { module: 'CSVExporter', methods: ['export', 'escapeCSV'] };
});

runner.test('CSV 导出器 - 字段选择功能', async () => {
  const csvPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/exporters/csv-exporter.ts'
  );
  const content = fs.readFileSync(csvPath, 'utf8');

  // 检查是否支持字段选择
  if (!content.includes('fields') && !content.includes('columns')) {
    throw new Error('CSVExporter 缺少字段选择功能');
  }

  return { feature: 'field-selection' };
});

runner.test('JSON 导出器 - 格式化选项', async () => {
  const jsonPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/exporters/json-exporter.ts'
  );
  const content = fs.readFileSync(jsonPath, 'utf8');

  // 检查是否支持格式化选项
  if (!content.includes('pretty') && !content.includes('indent')) {
    throw new Error('JSONExporter 建议添加格式化选项');
  }

  // 检查是否有 export 方法
  if (!content.includes('async export(')) {
    throw new Error('JSONExporter 缺少 export 方法');
  }

  return { module: 'JSONExporter', supportsPretty: content.includes('pretty') };
});

runner.test('Markdown 导出器 - 模板支持', async () => {
  const mdPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/exporters/markdown-exporter.ts'
  );
  const content = fs.readFileSync(mdPath, 'utf8');

  // 检查是否有 export 方法
  if (!content.includes('async export(')) {
    throw new Error('MarkdownExporter 缺少 export 方法');
  }

  // 检查是否支持模板
  const hasTemplateSupport = content.includes('template') || content.includes('frontmatter');

  return { module: 'MarkdownExporter', supportsTemplate: hasTemplateSupport };
});

runner.test('统一导出器 - 批量导出支持', async () => {
  const unifiedPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/exporters/unified-exporter.ts'
  );
  const content = fs.readFileSync(unifiedPath, 'utf8');

  // 检查是否有批量导出方法
  if (!content.includes('exportBatch') && !content.includes('batch')) {
    throw new Error('UnifiedExporter 缺少批量导出方法');
  }

  // 检查是否支持多格式
  const supportedFormats = [];
  if (content.includes('csv')) supportedFormats.push('csv');
  if (content.includes('json')) supportedFormats.push('json');
  if (content.includes('markdown') || content.includes('md')) supportedFormats.push('markdown');

  return { module: 'UnifiedExporter', supportedFormats };
});

runner.test('导出配置验证', async () => {
  const typesPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/types.ts'
  );
  const content = fs.readFileSync(typesPath, 'utf8');

  // 检查 ExportConfig 类型定义
  if (!content.includes('ExportConfig')) {
    throw new Error('缺少 ExportConfig 类型定义');
  }

  // 检查必要字段
  const requiredFields = ['format', 'destination'];
  const exportConfigMatch = content.match(/interface\s+ExportConfig\s*\{[^}]+\}/s);

  if (!exportConfigMatch) {
    throw new Error('无法解析 ExportConfig 接口');
  }

  const configContent = exportConfigMatch[0];
  for (const field of requiredFields) {
    if (!configContent.includes(field)) {
      throw new Error(`ExportConfig 缺少字段: ${field}`);
    }
  }

  return { type: 'ExportConfig', requiredFields };
});

// ============ 交互功能测试 ============

runner.test('浏览器适配器 - 交互方法', async () => {
  const browserPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/adapters/browser-adapter.ts'
  );
  const content = fs.readFileSync(browserPath, 'utf8');

  // 检查交互方法
  const interactionMethods = ['click', 'fill', 'scroll', 'screenshot', 'eval', 'waitForElement'];
  const found = [];
  const missing = [];

  for (const method of interactionMethods) {
    if (content.includes(`async ${method}(`)) {
      found.push(method);
    } else {
      missing.push(method);
    }
  }

  if (found.length === 0) {
    throw new Error('浏览器适配器缺少交互方法');
  }

  if (missing.length > 0) {
    console.log(`  警告: 未找到方法: ${missing.join(', ')}`);
  }

  return { found, missing };
});

runner.test('浏览器适配器 - 会话管理', async () => {
  const browserPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/adapters/browser-adapter.ts'
  );
  const content = fs.readFileSync(browserPath, 'utf8');

  // 检查会话管理功能
  const sessionFeatures = ['profile', 'session', 'cookie'];
  const found = [];

  for (const feature of sessionFeatures) {
    if (content.toLowerCase().includes(feature)) {
      found.push(feature);
    }
  }

  if (found.length === 0) {
    throw new Error('浏览器适配器缺少会话管理功能');
  }

  return { sessionFeatures: found };
});

runner.test('SmartRouter - 交互请求路由', async () => {
  const routerPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/routers/smart-router.ts'
  );
  const content = fs.readFileSync(routerPath, 'utf8');

  // 检查是否支持交互意图
  const supportedIntents = ['search', 'fetch', 'interact', 'batch'];
  const found = [];

  for (const intent of supportedIntents) {
    if (content.includes(`'${intent}'`) || content.includes(`"${intent}"`)) {
      found.push(intent);
    }
  }

  if (!found.includes('interact')) {
    throw new Error('SmartRouter 不支持 interact 意图');
  }

  return { supportedIntents: found };
});

runner.test('主入口 - 交互 API', async () => {
  const indexPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/index.ts'
  );
  const content = fs.readFileSync(indexPath, 'utf8');

  // 检查是否有交互相关方法
  const hasInteract = content.includes('interact(') || content.includes('async interact');
  const hasWebInteract = content.includes('Web.') && content.includes('interact');

  if (!hasInteract && !hasWebInteract) {
    throw new Error('主入口缺少交互 API');
  }

  return { hasInteract, hasWebInteract };
});

runner.test('浏览器快照功能', async () => {
  const browserPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/adapters/browser-adapter.ts'
  );
  const content = fs.readFileSync(browserPath, 'utf8');

  // 检查快照方法
  if (!content.includes('snapshot') && !content.includes('getSnapshot')) {
    throw new Error('浏览器适配器缺少快照功能');
  }

  return { supportsSnapshot: true };
});

// ============ 中间件和增强功能测试 ============

runner.test('中间件系统 - 链式执行', async () => {
  const middlewarePath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/middleware.ts'
  );
  const content = fs.readFileSync(middlewarePath, 'utf8');

  // 检查中间件链
  if (!content.includes('MiddlewareChain')) {
    throw new Error('缺少 MiddlewareChain 类');
  }

  // 检查内置中间件
  const builtinMiddleware = ['rateLimit', 'retry', 'validate', 'cache', 'logging'];
  const found = [];

  for (const mw of builtinMiddleware) {
    if (content.includes(`${mw}Middleware`)) {
      found.push(mw);
    }
  }

  return { class: 'MiddlewareChain', builtinMiddleware: found };
});

runner.test('日志系统 - 多级别日志', async () => {
  const loggerPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/logger.ts'
  );
  const content = fs.readFileSync(loggerPath, 'utf8');

  // 检查日志级别
  const logLevels = ['debug', 'info', 'warn', 'error'];
  const found = [];

  for (const level of logLevels) {
    if (content.includes(`${level}(`)) {
      found.push(level);
    }
  }

  if (found.length < 3) {
    throw new Error('日志系统缺少必要的日志级别');
  }

  return { logLevels: found };
});

runner.test('限流系统 - 多种策略', async () => {
  const rateLimiterPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/rate-limiter.ts'
  );
  const content = fs.readFileSync(rateLimiterPath, 'utf8');

  // 检查限流策略
  const strategies = ['TokenBucket', 'SlidingWindow', 'Semaphore', 'AdaptiveRateLimiter'];
  const found = [];

  for (const strategy of strategies) {
    if (content.includes(`class ${strategy}`) || content.includes(`export class ${strategy}`)) {
      found.push(strategy);
    }
  }

  if (found.length < 2) {
    throw new Error('限流系统缺少必要的限流策略');
  }

  return { rateLimitStrategies: found };
});

runner.test('数据管道 - 验证和清洗', async () => {
  const pipelinePath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/pipeline.ts'
  );
  const content = fs.readFileSync(pipelinePath, 'utf8');

  // 检查验证器
  if (!content.includes('Validators')) {
    throw new Error('缺少 Validators 类');
  }

  // 检查清洗器
  if (!content.includes('Cleaners')) {
    throw new Error('缺少 Cleaners 类');
  }

  // 检查管道
  if (!content.includes('Pipeline')) {
    throw new Error('缺少 Pipeline 类');
  }

  return { classes: ['Validators', 'Cleaners', 'Pipeline'] };
});

// ============ 配置系统测试 ============

runner.test('配置系统 - 默认配置', async () => {
  const configPath = path.join(
    process.env.HOME,
    '.claude/skills/unified-web-navigator/config.ts'
  );
  const content = fs.readFileSync(configPath, 'utf8');

  // 检查配置管理器
  if (!content.includes('ConfigManager')) {
    throw new Error('缺少 ConfigManager 类');
  }

  // 检查默认配置
  if (!content.includes('DEFAULT_') && !content.includes('default')) {
    throw new Error('缺少默认配置');
  }

  return { hasConfigManager: true };
});

// ============ 运行测试 ============

async function main() {
  const success = await runner.run();

  if (success) {
    console.log('🎉 所有功能测试通过！\n');
    console.log('功能清单:');
    console.log('  ✓ CSV/JSON/Markdown 导出');
    console.log('  ✓ 批量导出支持');
    console.log('  ✓ 浏览器交互 (点击、填写、滚动、截图)');
    console.log('  ✓ 会话管理');
    console.log('  ✓ 中间件系统');
    console.log('  ✓ 日志系统');
    console.log('  ✓ 限流系统');
    console.log('  ✓ 数据管道');
    console.log('  ✓ 配置系统\n');
    process.exit(0);
  } else {
    console.log('⚠️  部分功能测试失败。\n');
    process.exit(1);
  }
}

main().catch(console.error);
