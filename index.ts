/**
 * Unified Web Navigator - 主入口
 *
 * 这是统一的网络浏览与数据采集工具入口。
 * 一站式解决搜索、网页抓取、社交媒体操作、定时监控、数据导出需求。
 */

import { smartRouter } from './routers/smart-router';
import { taskScheduler } from './schedulers/task-scheduler';
import { unifiedExporter } from './exporters/unified-exporter';
import { SocialMedia, SocialMediaTemplates } from './templates/social-media';
import { DataCollector, DataCollectionTemplates } from './templates/data-collection';
import {
  WebRequest,
  WebResponse,
  ExportConfig,
  ScheduledTask
} from './types';

// ============ 核心 API ============

export class UnifiedWebNavigator {
  /**
   * 执行网络任务
   * 自动选择最优工具并执行
   */
  async execute(request: WebRequest): Promise<WebResponse> {
    return smartRouter.execute(request);
  }

  /**
   * 搜索
   * @param query 搜索关键词
   * @param options 搜索选项
   */
  async search(query: string, options: any = {}): Promise<WebResponse> {
    return this.execute({
      intent: 'search',
      target: query,
      params: { searchOptions: options }
    });
  }

  /**
   * 获取网页内容
   * @param url 目标 URL
   * @param options 抓取选项
   */
  async fetch(url: string, options: any = {}): Promise<WebResponse> {
    return this.execute({
      intent: 'fetch',
      target: url,
      params: { fetchOptions: options }
    });
  }

  /**
   * 浏览器交互
   * @param url 目标 URL
   * @param actions 交互动作
   * @param options 浏览器选项
   */
  async interact(
    url: string,
    actions?: any[],
    options: any = {}
  ): Promise<WebResponse> {
    return this.execute({
      intent: 'interact',
      target: url,
      params: {
        browserOptions: options,
        actions
      }
    });
  }

  /**
   * 批量采集
   * @param urls URL 列表
   * @param options 采集选项
   */
  async batch(urls: string[], options: any = {}): Promise<WebResponse> {
    return this.execute({
      intent: 'batch',
      target: urls[0],
      params: {
        batchTargets: urls,
        ...options
      }
    });
  }

  // ============ 社交媒体 API ============

  /**
   * 小红书用户笔记
   */
  async xiaohongshuUser(username: string, limit?: number): Promise<WebResponse> {
    const request = SocialMedia.xiaohongshu.user(username, limit);
    return this.execute(request);
  }

  /**
   * 小红书笔记详情
   */
  async xiaohongshuNote(url: string): Promise<WebResponse> {
    const request = SocialMedia.xiaohongshu.note(url);
    return this.execute(request);
  }

  /**
   * 小红书搜索
   */
  async xiaohongshuSearch(keyword: string): Promise<WebResponse> {
    const request = SocialMedia.xiaohongshu.search(keyword);
    return this.execute(request);
  }

  /**
   * 微博用户
   */
  async weiboUser(username: string, limit?: number): Promise<WebResponse> {
    const request = SocialMedia.weibo.user(username, limit);
    return this.execute(request);
  }

  /**
   * 微博搜索
   */
  async weiboSearch(keyword: string): Promise<WebResponse> {
    const request = SocialMedia.weibo.search(keyword);
    return this.execute(request);
  }

  /**
   * Twitter 用户推文
   */
  async twitterUser(username: string, limit?: number): Promise<WebResponse> {
    const request = SocialMedia.twitter.user(username, limit);
    return this.execute(request);
  }

  /**
   * Twitter 搜索
   */
  async twitterSearch(keyword: string): Promise<WebResponse> {
    const request = SocialMedia.twitter.search(keyword);
    return this.execute(request);
  }

  // ============ 数据采集 API ============

  /**
   * 价格监控
   */
  async monitorPrices(urls: string[]): Promise<WebResponse> {
    const request = DataCollector.prices(urls);
    return this.execute(request);
  }

  /**
   * 新闻采集
   */
  async collectNews(sources: string[], limit?: number): Promise<WebResponse> {
    const request = DataCollector.news(sources, limit);
    return this.execute(request);
  }

  /**
   * 文章采集
   */
  async collectArticles(urls: string[]): Promise<WebResponse> {
    const request = DataCollector.articles(urls);
    return this.execute(request);
  }

  /**
   * 图片采集
   */
  async collectImages(pageUrls: string[]): Promise<WebResponse> {
    const request = DataCollector.images(pageUrls);
    return this.execute(request);
  }

  // ============ 定时监控 API ============

  /**
   * 添加定时任务
   */
  scheduleTask(task: ScheduledTask): string {
    return taskScheduler.addTask(task);
  }

  /**
   * 移除定时任务
   */
  unscheduleTask(taskId: string): boolean {
    return taskScheduler.removeTask(taskId);
  }

  /**
   * 暂停定时任务
   */
  pauseTask(taskId: string): boolean {
    return taskScheduler.pauseTask(taskId);
  }

  /**
   * 恢复定时任务
   */
  resumeTask(taskId: string): boolean {
    return taskScheduler.resumeTask(taskId);
  }

  /**
   * 获取所有任务
   */
  getScheduledTasks(): ScheduledTask[] {
    return taskScheduler.getAllTasks();
  }

  // ============ 数据导出 API ============

  /**
   * 导出数据
   */
  async export(response: WebResponse, config: ExportConfig): Promise<string> {
    return unifiedExporter.exportFromResponse(response, config);
  }

  /**
   * 批量导出
   */
  async exportBatch(responses: WebResponse[], config: ExportConfig): Promise<string> {
    return unifiedExporter.exportBatch(responses, config);
  }

  /**
   * 导出为 CSV
   */
  async exportCSV(
    response: WebResponse,
    fields: string[],
    outputPath: string
  ): Promise<string> {
    return this.export(response, {
      format: 'csv',
      fields,
      destination: outputPath
    });
  }

  /**
   * 导出为 JSON
   */
  async exportJSON(
    response: WebResponse,
    outputPath: string
  ): Promise<string> {
    return this.export(response, {
      format: 'json',
      fields: [],
      destination: outputPath
    });
  }

  /**
   * 导出为 Markdown
   */
  async exportMarkdown(
    response: WebResponse,
    title: string,
    outputPath: string
  ): Promise<string> {
    return this.export(response, {
      format: 'markdown',
      fields: [],
      destination: outputPath
    });
  }
}

// ============ 便捷使用方式 ============

// 创建默认实例
export const navigator = new UnifiedWebNavigator();

// 导出便捷函数
export const Web = {
  // 基础操作
  search: (query: string, opts?: any) => navigator.search(query, opts),
  fetch: (url: string, opts?: any) => navigator.fetch(url, opts),
  interact: (url: string, actions?: any[], opts?: any) =>
    navigator.interact(url, actions, opts),
  batch: (urls: string[], opts?: any) => navigator.batch(urls, opts),

  // 社交媒体
  xhs: {
    user: (username: string, limit?: number) =>
      navigator.xiaohongshuUser(username, limit),
    note: (url: string) => navigator.xiaohongshuNote(url),
    search: (keyword: string) => navigator.xiaohongshuSearch(keyword)
  },
  weibo: {
    user: (username: string, limit?: number) =>
      navigator.weiboUser(username, limit),
    search: (keyword: string) => navigator.weiboSearch(keyword)
  },
  twitter: {
    user: (username: string, limit?: number) =>
      navigator.twitterUser(username, limit),
    search: (keyword: string) => navigator.twitterSearch(keyword)
  },

  // 数据采集
  collect: {
    prices: (urls: string[]) => navigator.monitorPrices(urls),
    news: (sources: string[], limit?: number) =>
      navigator.collectNews(sources, limit),
    articles: (urls: string[]) => navigator.collectArticles(urls),
    images: (urls: string[]) => navigator.collectImages(urls)
  },

  // 定时任务
  schedule: (task: ScheduledTask) => navigator.scheduleTask(task),
  unschedule: (taskId: string) => navigator.unscheduleTask(taskId),
  getTasks: () => navigator.getScheduledTasks(),

  // 导出
  export: (response: WebResponse, config: ExportConfig) =>
    navigator.export(response, config),
  exportCSV: (response: WebResponse, fields: string[], path: string) =>
    navigator.exportCSV(response, fields, path),
  exportJSON: (response: WebResponse, path: string) =>
    navigator.exportJSON(response, path),
  exportMarkdown: (response: WebResponse, title: string, path: string) =>
    navigator.exportMarkdown(response, title, path)
};

// ============ 导出所有模块 ============

export * from './types';
export { smartRouter } from './routers/smart-router';
export { taskScheduler } from './schedulers/task-scheduler';
export { unifiedExporter } from './exporters/unified-exporter';
export { SocialMedia, SocialMediaTemplates } from './templates/social-media';
export { DataCollector, DataCollectionTemplates } from './templates/data-collection';
export { searchAdapter } from './adapters/search-adapter';
export { fetchAdapter } from './adapters/fetch-adapter';
export { browserAdapter } from './adapters/browser-adapter';
export { csvExporter } from './exporters/csv-exporter';
export { jsonExporter } from './exporters/json-exporter';
export { markdownExporter } from './exporters/markdown-exporter';
export { configManager, config, getConfig, updateConfig, saveConfig, resetConfig, getConfigSummary } from './config';
export { middlewareChain, MiddlewareChain, rateLimitMiddleware, retryMiddleware, validateMiddleware, cacheMiddleware, loggingMiddleware } from './middleware';
export { logger, Logger, requestLogger, performanceLogger } from './logger';
export { rateLimiterManager, RateLimiterManager, TokenBucket, SlidingWindow, Semaphore, DomainRateLimiter, AdaptiveRateLimiter } from './rate-limiter';
export { Validators, Cleaners, Deduplicators, Pipeline, QualityScorer, Pipelines, validate, clean } from './pipeline';

// 默认导出
export default navigator;
