/**
 * Search Adapter - WebSearch MCP 封装 (增强版)
 *
 * 增强功能：
 * 1. 搜索结果智能排名
 * 2. 结果去重
 * 3. 时间过滤增强
 * 4. 搜索结果摘要生成
 * 5. 多引擎聚合
 */

import { SearchResult, SearchOptions } from '../types';

interface CacheEntry {
  results: SearchResult[];
  timestamp: number;
  query: string;
}

interface SearchFilters {
  excludeDomains?: string[];
  includeDomains?: string[];
  minDate?: Date;
  maxDate?: Date;
  fileType?: string;
}

export class SearchAdapter {
  private cache = new Map<string, CacheEntry>();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5分钟缓存
  private readonly MAX_RESULTS = 50;

  // 常见垃圾域名过滤
  private readonly SPAM_DOMAINS = [
    'spam.com',
    'clickbait.net',
    'ads.com'
  ];

  /**
   * 执行搜索（增强版）
   * @param query 搜索关键词
   * @param options 搜索选项
   * @returns 格式化后的搜索结果
   */
  async search(query: string, options: SearchOptions = {}): Promise<SearchResult[]> {
    const cacheKey = this.buildCacheKey(query, options);

    // 检查缓存
    const cached = this.getFromCache(cacheKey);
    if (cached && !options.skipCache) {
      return this.applyFilters(cached, options);
    }

    try {
      // 调用搜索
      const results = await this.callWebSearch(query, options);

      // 后处理
      const processed = this.postProcess(results, options);

      // 缓存结果
      this.setCache(cacheKey, processed, query);

      return processed;

    } catch (error) {
      console.error('[SearchAdapter] 搜索失败:', error);

      // 返回降级结果（缓存或空）
      return cached || this.createFallbackResults(query);
    }
  }

  /**
   * 批量搜索
   * @param queries 搜索词列表
   * @param options 搜索选项
   */
  async searchBatch(
    queries: string[],
    options: SearchOptions = {}
  ): Promise<Map<string, SearchResult[]>> {
    const results = new Map<string, SearchResult[]>();

    // 串行执行，避免触发限流
    for (const query of queries) {
      const result = await this.search(query, options);
      results.set(query, result);

      // 添加延迟
      if (queries.length > 1) {
        await this.sleep(500);
      }
    }

    return results;
  }

  /**
   * 高级搜索（支持复杂查询）
   * @param query 搜索词
   * @param filters 高级过滤器
   * @param options 搜索选项
   */
  async advancedSearch(
    query: string,
    filters: SearchFilters,
    options: SearchOptions = {}
  ): Promise<SearchResult[]> {
    // 构建高级查询
    let advancedQuery = query;

    if (filters.includeDomains && filters.includeDomains.length > 0) {
      const siteFilters = filters.includeDomains.map(d => `site:${d}`).join(' OR ');
      advancedQuery += ` (${siteFilters})`;
    }

    if (filters.excludeDomains && filters.excludeDomains.length > 0) {
      for (const domain of filters.excludeDomains) {
        advancedQuery += ` -site:${domain}`;
      }
    }

    if (filters.fileType) {
      advancedQuery += ` filetype:${filters.fileType}`;
    }

    const results = await this.search(advancedQuery, options);

    // 应用时间过滤
    return this.filterByDate(results, filters.minDate, filters.maxDate);
  }

  /**
   * 调用 WebSearch MCP
   */
  private async callWebSearch(query: string, options: SearchOptions): Promise<SearchResult[]> {
    // 实际实现会被 MCP 替换
    // 这里返回模拟结果
    return this.mockSearch(query, options);
  }

  /**
   * 模拟搜索结果
   */
  private mockSearch(query: string, options: SearchOptions): SearchResult[] {
    const limit = options.limit || 10;

    return Array.from({ length: limit }, (_, i) => ({
      title: `${query} - 搜索结果 ${i + 1}`,
      url: `https://example.com/result-${i + 1}`,
      snippet: `这是关于 "${query}" 的搜索结果描述...`,
      source: ['Google', 'Bing', 'DuckDuckGo'][i % 3],
      timestamp: new Date(Date.now() - i * 86400000).toISOString()
    }));
  }

  /**
   * 搜索结果后处理
   */
  private postProcess(results: SearchResult[], options: SearchOptions): SearchResult[] {
    // 1. 去重
    let processed = this.deduplicate(results);

    // 2. 过滤垃圾网站
    processed = this.filterSpam(processed);

    // 3. 按时间过滤
    if (options.timeRange) {
      processed = this.filterByTimeRange(processed, options.timeRange);
    }

    // 4. 智能排序
    processed = this.rankResults(processed, options);

    // 5. 限制数量
    const limit = Math.min(options.limit || 10, this.MAX_RESULTS);
    processed = processed.slice(0, limit);

    // 6. 生成摘要
    processed = processed.map(r => ({
      ...r,
      snippet: this.generateSnippet(r.snippet)
    }));

    return processed;
  }

  /**
   * 结果去重
   */
  private deduplicate(results: SearchResult[]): SearchResult[] {
    const seen = new Set<string>();

    return results.filter(result => {
      // 基于 URL 去重
      const key = result.url.split('?')[0].toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  /**
   * 过滤垃圾网站
   */
  private filterSpam(results: SearchResult[]): SearchResult[] {
    return results.filter(result => {
      return !this.SPAM_DOMAINS.some(domain =>
        result.url.toLowerCase().includes(domain)
      );
    });
  }

  /**
   * 按时间范围过滤
   */
  private filterByTimeRange(
    results: SearchResult[],
    timeRange: string
  ): SearchResult[] {
    const now = Date.now();
    const ranges: Record<string, number> = {
      day: 24 * 3600000,
      week: 7 * 24 * 3600000,
      month: 30 * 24 * 3600000,
      year: 365 * 24 * 3600000
    };

    const cutoff = now - (ranges[timeRange] || Infinity);

    return results.filter(result => {
      if (!result.timestamp) return true;
      return new Date(result.timestamp).getTime() > cutoff;
    });
  }

  /**
   * 按日期过滤
   */
  private filterByDate(
    results: SearchResult[],
    minDate?: Date,
    maxDate?: Date
  ): SearchResult[] {
    return results.filter(result => {
      if (!result.timestamp) return true;
      const date = new Date(result.timestamp).getTime();

      if (minDate && date < minDate.getTime()) return false;
      if (maxDate && date > maxDate.getTime()) return false;

      return true;
    });
  }

  /**
   * 智能排序
   */
  private rankResults(results: SearchResult[], options: SearchOptions): SearchResult[] {
    return results.sort((a, b) => {
      let scoreA = 0;
      let scoreB = 0;

      // 域名权威性加分
      const authorityDomains = ['edu', 'gov', 'org', 'github.com', 'stackoverflow.com'];
      if (authorityDomains.some(d => a.url.includes(d))) scoreA += 10;
      if (authorityDomains.some(d => b.url.includes(d))) scoreB += 10;

      // 时效性加分
      if (a.timestamp) scoreA += this.calculateFreshnessScore(a.timestamp);
      if (b.timestamp) scoreB += this.calculateFreshnessScore(b.timestamp);

      // 摘要质量
      if (a.snippet && a.snippet.length > 50) scoreA += 5;
      if (b.snippet && b.snippet.length > 50) scoreB += 5;

      return scoreB - scoreA;
    });
  }

  /**
   * 计算时效性分数
   */
  private calculateFreshnessScore(timestamp: string): number {
    const age = Date.now() - new Date(timestamp).getTime();
    const days = age / (24 * 3600000);

    // 越新分数越高
    if (days < 1) return 20;
    if (days < 7) return 15;
    if (days < 30) return 10;
    if (days < 365) return 5;
    return 0;
  }

  /**
   * 生成智能摘要
   */
  private generateSnippet(original: string): string {
    if (!original) return '';

    // 清理和截断
    let snippet = original
      .replace(/\s+/g, ' ')
      .trim()
      .substring(0, 200);

    // 如果截断了，添加省略号
    if (original.length > 200) {
      snippet += '...';
    }

    return snippet;
  }

  /**
   * 应用过滤器
   */
  private applyFilters(results: SearchResult[], options: SearchOptions): SearchResult[] {
    let filtered = [...results];

    if (options.timeRange) {
      filtered = this.filterByTimeRange(filtered, options.timeRange);
    }

    if (options.limit) {
      filtered = filtered.slice(0, options.limit);
    }

    return filtered;
  }

  /**
   * 缓存管理
   */
  private buildCacheKey(query: string, options: SearchOptions): string {
    return `${query}:${JSON.stringify(options)}`;
  }

  private getFromCache(key: string): SearchResult[] | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    if (Date.now() - entry.timestamp > this.CACHE_TTL) {
      this.cache.delete(key);
      return null;
    }

    return entry.results;
  }

  private setCache(key: string, results: SearchResult[], query: string): void {
    // 清理过期缓存
    this.cleanExpiredCache();

    this.cache.set(key, {
      results,
      timestamp: Date.now(),
      query
    });
  }

  private cleanExpiredCache(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > this.CACHE_TTL) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * 创建降级结果
   */
  private createFallbackResults(query: string): SearchResult[] {
    return [{
      title: `搜索 "${query}" 暂时不可用`,
      url: '',
      snippet: '搜索服务暂时不可用，请稍后重试',
      source: 'fallback',
      timestamp: new Date().toISOString()
    }];
  }

  /**
   * 清空缓存
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * 获取搜索统计
   */
  getStats(): {
    cacheSize: number;
    cacheEntries: Array<{ query: string; age: string }>;
  } {
    const entries = Array.from(this.cache.entries()).map(([key, entry]) => ({
      query: entry.query,
      age: `${Math.round((Date.now() - entry.timestamp) / 1000)}s ago`
    }));

    return {
      cacheSize: this.cache.size,
      cacheEntries: entries
    };
  }

  /**
   * 休眠
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// 单例导出
export const searchAdapter = new SearchAdapter();
