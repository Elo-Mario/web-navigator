/**
 * Data Collection Templates - 数据采集模板
 *
 * 职责：
 * 1. 通用数据采集流程
 * 2. 价格监控
 * 3. 新闻采集
 * 4. 竞品监控
 * 5. 批量 URL 采集
 */

import { WebRequest, WebResponse, BatchTask, ExportConfig } from '../types';

export interface CollectionConfig {
  /** 采集名称 */
  name: string;
  /** 目标 */
  targets: string[];
  /** 采集模式 */
  mode: 'sequential' | 'parallel';
  /** 并发数（并行模式） */
  concurrency?: number;
  /** 重试次数 */
  retries?: number;
  /** 延迟（毫秒） */
  delay?: number;
  /** 导出配置 */
  export?: ExportConfig;
  /** 变化检测 */
  changeDetection?: {
    enabled: boolean;
    field: string;
  };
}

export class DataCollectionTemplates {
  /**
   * 通用批量采集
   * @param urls URL 列表
   * @param options 采集选项
   * @returns 批量任务请求
   */
  static batchCollection(
    urls: string[],
    options: {
      concurrency?: number;
      delay?: number;
      retries?: number;
    } = {}
  ): WebRequest {
    const {
      concurrency = 3,
      delay = 1000,
      retries = 3
    } = options;

    return {
      intent: 'batch',
      target: urls[0], // 第一个 URL
      params: {
        batchTargets: urls,
        fetchOptions: {
          retries,
          timeout: 30000
        },
        browserOptions: {
          waitForLoad: true,
          loadTimeout: 5000
        }
      }
    };
  }

  /**
   * 价格监控采集
   * @param urls 商品页面 URL 列表
   * @returns 采集请求
   */
  static priceMonitor(urls: string[]): WebRequest {
    return {
      intent: 'monitor',
      target: urls[0],
      params: {
        batchTargets: urls,
        browserOptions: {
          headless: false, // 价格监控可能需要处理验证码
          waitForLoad: true
        },
        actions: [
          { type: 'wait', params: { ms: 3000 } },
          {
            type: 'eval',
            value: this.getPriceExtractionScript()
          }
        ]
      }
    };
  }

  /**
   * 新闻采集
   * @param sources 新闻源 URL 列表
   * @param limit 每源采集数量
   * @returns 采集请求
   */
  static newsCollection(
    sources: string[],
    limit: number = 5
  ): WebRequest {
    return {
      intent: 'batch',
      target: sources[0],
      params: {
        batchTargets: sources,
        fetchOptions: {
          parseLinks: true,
          timeout: 20000
        },
        browserOptions: {
          waitForLoad: true
        },
        actions: [
          { type: 'wait', params: { ms: 2000 } },
          {
            type: 'eval',
            value: this.getNewsExtractionScript(limit)
          }
        ]
      }
    };
  }

  /**
   * 竞品监控
   * @param competitors 竞品页面配置
   * @returns 采集请求
   */
  static competitorMonitor(
    competitors: Array<{
      name: string;
      url: string;
      selectors: Record<string, string>;
    }>
  ): WebRequest {
    const urls = competitors.map(c => c.url);

    return {
      intent: 'batch',
      target: urls[0],
      params: {
        batchTargets: urls,
        browserOptions: {
          headless: false,
          waitForLoad: true
        },
        actions: [
          { type: 'wait', params: { ms: 3000 } },
          {
            type: 'eval',
            value: this.getCompetitorExtractionScript(competitors)
          }
        ]
      }
    };
  }

  /**
   * 文章采集
   * @param articleUrls 文章 URL 列表
   * @returns 采集请求
   */
  static articleCollection(articleUrls: string[]): WebRequest {
    return {
      intent: 'batch',
      target: articleUrls[0],
      params: {
        batchTargets: articleUrls,
        fetchOptions: {
          parseImages: true,
          parseLinks: true,
          timeout: 20000
        }
      }
    };
  }

  /**
   * RSS 风格采集
   * @param rssUrls RSS 源 URL 列表
   * @returns 采集请求
   */
  static rssCollection(rssUrls: string[]): WebRequest {
    return {
      intent: 'batch',
      target: rssUrls[0],
      params: {
        batchTargets: rssUrls,
        fetchOptions: {
          timeout: 15000
        }
      }
    };
  }

  /**
   * 图片批量采集
   * @param pageUrls 包含图片的页面 URL
   * @returns 采集请求
   */
  static imageCollection(pageUrls: string[]): WebRequest {
    return {
      intent: 'batch',
      target: pageUrls[0],
      params: {
        batchTargets: pageUrls,
        browserOptions: {
          waitForLoad: true
        },
        actions: [
          { type: 'wait', params: { ms: 2000 } },
          { type: 'scroll', params: { direction: 'down', distance: 5000 } },
          { type: 'wait', params: { ms: 2000 } },
          {
            type: 'eval',
            value: this.getImageExtractionScript()
          }
        ]
      }
    };
  }

  /**
   * 搜索结果采集
   * @param queries 搜索关键词列表
   * @param engine 搜索引擎
   * @returns 采集请求
   */
  static searchCollection(
    queries: string[],
    engine: 'google' | 'bing' | 'baidu' = 'google'
  ): WebRequest {
    return {
      intent: 'batch',
      target: queries[0],
      params: {
        batchTargets: queries,
        searchOptions: {
          limit: 10
        }
      }
    };
  }

  // ============ 提取脚本 ============

  private static getPriceExtractionScript(): string {
    return `
      (function() {
        const result = {
          productName: document.querySelector('h1')?.textContent?.trim() ||
                      document.querySelector('.product-title')?.textContent?.trim() || '',
          price: document.querySelector('.price')?.textContent?.trim() ||
                 document.querySelector('[data-price]')?.getAttribute('data-price') ||
                 document.querySelector('.price-current')?.textContent?.trim() || '',
          originalPrice: document.querySelector('.original-price')?.textContent?.trim() || '',
          currency: document.querySelector('.currency')?.textContent?.trim() || '¥',
          availability: document.querySelector('.stock')?.textContent?.trim() ||
                       document.querySelector('.availability')?.textContent?.trim() || '未知'
        };
        return JSON.stringify(result);
      })()
    `.replace(/\s+/g, ' ');
  }

  private static getNewsExtractionScript(limit: number): string {
    return `
      (function() {
        const articles = [];
        const selectors = [
          'article',
          '.news-item',
          '.post-item',
          '[class*="article"]',
          '[class*="news"]'
        ];

        let items = [];
        for (const sel of selectors) {
          items = document.querySelectorAll(sel);
          if (items.length > 0) break;
        }

        items.forEach((item, index) => {
          if (index >= ${limit}) return;

          const titleEl = item.querySelector('h1, h2, h3, .title, [class*="title"]');
          const linkEl = item.querySelector('a');
          const descEl = item.querySelector('p, .description, [class*="desc"]');
          const timeEl = item.querySelector('time, .date, .time, [class*="date"]');

          if (titleEl) {
            articles.push({
              title: titleEl.textContent.trim(),
              url: linkEl ? linkEl.href : '',
              description: descEl ? descEl.textContent.trim().substring(0, 200) : '',
              time: timeEl ? timeEl.textContent.trim() : ''
            });
          }
        });

        return JSON.stringify({ articles, total: items.length });
      })()
    `.replace(/\s+/g, ' ');
  }

  private static getCompetitorExtractionScript(competitors: any[]): string {
    // 为每个竞品网站提取特定数据
    return `
      (function() {
        const url = window.location.href;
        const result = {
          url: url,
          title: document.title,
          description: document.querySelector('meta[name="description"]')?.content || '',
          h1: document.querySelector('h1')?.textContent?.trim() || '',
          prices: Array.from(document.querySelectorAll('[class*="price"]')).map(el => el.textContent.trim()),
          timestamp: new Date().toISOString()
        };
        return JSON.stringify(result);
      })()
    `.replace(/\s+/g, ' ');
  }

  private static getImageExtractionScript(): string {
    return `
      (function() {
        const images = [];
        const imgElements = document.querySelectorAll('img');

        imgElements.forEach(img => {
          if (img.naturalWidth > 200 && img.naturalHeight > 200) {
            images.push({
              src: img.src,
              alt: img.alt || '',
              width: img.naturalWidth,
              height: img.naturalHeight
            });
          }
        });

        return JSON.stringify({
          images: images,
          total: images.length,
          pageUrl: window.location.href
        });
      })()
    `.replace(/\s+/g, ' ');
  }
}

// 导出便捷函数
export const DataCollector = {
  // 批量采集
  batch: (urls: string[], opts?: any) =>
    DataCollectionTemplates.batchCollection(urls, opts),

  // 价格监控
  prices: (urls: string[]) =>
    DataCollectionTemplates.priceMonitor(urls),

  // 新闻采集
  news: (sources: string[], limit?: number) =>
    DataCollectionTemplates.newsCollection(sources, limit),

  // 竞品监控
  competitors: (items: any[]) =>
    DataCollectionTemplates.competitorMonitor(items),

  // 文章采集
  articles: (urls: string[]) =>
    DataCollectionTemplates.articleCollection(urls),

  // RSS 采集
  rss: (urls: string[]) =>
    DataCollectionTemplates.rssCollection(urls),

  // 图片采集
  images: (urls: string[]) =>
    DataCollectionTemplates.imageCollection(urls),

  // 搜索采集
  searches: (queries: string[], engine?: 'google' | 'bing' | 'baidu') =>
    DataCollectionTemplates.searchCollection(queries, engine)
};
