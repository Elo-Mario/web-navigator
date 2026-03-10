/**
 * Smart Router - 智能路由引擎
 *
 * 职责：
 * 1. 分析任务类型
 * 2. 选择最优工具链
 * 3. 执行降级策略
 * 4. 协调多工具协作
 */

import {
  WebRequest,
  WebResponse,
  RequestParams,
  SearchResult,
  ActionLog
} from '../types';
import { searchAdapter } from '../adapters/search-adapter';
import { fetchAdapter } from '../adapters/fetch-adapter';
import { browserAdapter } from '../adapters/browser-adapter';

export class SmartRouter {
  private logs: ActionLog[] = [];

  /**
   * 执行网络任务
   * 智能选择工具并执行
   */
  async execute(request: WebRequest): Promise<WebResponse> {
    this.logs = [];
    const startTime = Date.now();

    try {
      // Step 1: 分析任务类型
      const strategy = this.analyzeRequest(request);
      this.log('router', 'analyze', 'success', { strategy });

      // Step 2: 按策略执行
      const result = await this.executeWithStrategy(request, strategy);

      // Step 3: 格式化输出
      return this.formatResponse(result, request);
    } catch (error: any) {
      this.log('router', 'execute', 'error', { error: error.message });

      return {
        success: false,
        content: { text: '' },
        metadata: {
          fetchedAt: new Date().toISOString(),
          tools: this.getUsedTools()
        },
        logs: this.logs,
        error: error.message
      };
    }
  }

  /**
   * 分析请求，确定执行策略
   */
  private analyzeRequest(request: WebRequest): ExecutionStrategy {
    const { intent, target, params } = request;

    // 根据意图和特征选择策略
    switch (intent) {
      case 'search':
        return { primary: 'search', fallback: null, requiresBrowser: false };

      case 'fetch':
        // 判断是否可直接抓取
        if (this.isDirectFetchable(target, params)) {
          return { primary: 'fetch', fallback: 'browser', requiresBrowser: false };
        }
        return { primary: 'browser', fallback: null, requiresBrowser: true };

      case 'interact':
        return { primary: 'browser', fallback: null, requiresBrowser: true };

      case 'monitor':
        return { primary: 'browser', fallback: 'fetch', requiresBrowser: true };

      case 'batch':
        return { primary: 'parallel', fallback: 'sequential', requiresBrowser: false };

      default:
        // 智能识别
        return this.detectStrategy(target, params);
    }
  }

  /**
   * 智能检测策略
   */
  private detectStrategy(target: string, params: RequestParams): ExecutionStrategy {
    // 判断是否搜索关键词
    if (!target.includes('http') && !target.includes('www')) {
      return { primary: 'search', fallback: null, requiresBrowser: false };
    }

    // 判断是否为社交媒体
    if (this.isSocialMedia(target)) {
      return { primary: 'browser', fallback: null, requiresBrowser: true };
    }

    // 默认先尝试抓取
    return { primary: 'fetch', fallback: 'browser', requiresBrowser: false };
  }

  /**
   * 判断是否可直接抓取
   */
  private isDirectFetchable(target: string, params: RequestParams): boolean {
    // 社交媒体不直接抓取
    if (this.isSocialMedia(target)) return false;

    // 需要登录的不直接抓取
    if (params.auth) return false;

    // 有复杂交互的不直接抓取
    if (params.actions && params.actions.length > 0) return false;

    return true;
  }

  /**
   * 判断是否为社交媒体
   */
  private isSocialMedia(url: string): boolean {
    const socialDomains = [
      'xiaohongshu.com',
      'xhslink.com',
      'weibo.com',
      'weibo.cn',
      'twitter.com',
      'x.com',
      'instagram.com',
      'facebook.com',
      'tiktok.com',
      'douyin.com',
      'zhihu.com',
      'bilibili.com'
    ];

    const lowerUrl = url.toLowerCase();
    return socialDomains.some(domain => lowerUrl.includes(domain));
  }

  /**
   * 按策略执行
   */
  private async executeWithStrategy(
    request: WebRequest,
    strategy: ExecutionStrategy
  ): Promise<any> {
    const { primary, fallback } = strategy;

    // 尝试主工具
    try {
      const result = await this.executeTool(request, primary);
      if (result.success) {
        return result;
      }
    } catch (error: any) {
      this.log(primary, 'execute', 'error', { error: error.message });
    }

    // 降级到备用工具
    if (fallback) {
      this.log('router', 'fallback', 'retry', { from: primary, to: fallback });
      return await this.executeTool(request, fallback);
    }

    throw new Error(`主工具 ${primary} 执行失败，且无备用工具`);
  }

  /**
   * 执行具体工具
   */
  private async executeTool(request: WebRequest, tool: string): Promise<any> {
    const { intent, target, params } = request;

    switch (tool) {
      case 'search':
        this.log('search', 'start', 'success', { query: target });
        const searchResults = await searchAdapter.search(target, params.searchOptions);
        return { success: true, data: searchResults, tool: 'search' };

      case 'fetch':
        this.log('fetch', 'start', 'success', { url: target });
        const fetchResult = await fetchAdapter.fetch(target, params.fetchOptions);
        return { success: fetchResult.success, data: fetchResult, tool: 'fetch' };

      case 'browser':
        this.log('browser', 'start', 'success', { url: target });
        const browserResult = await this.executeBrowser(request);
        return { success: browserResult.success, data: browserResult, tool: 'browser' };

      case 'parallel':
        // 批量并行处理
        return await this.executeBatch(request, true);

      case 'sequential':
        // 批量串行处理
        return await this.executeBatch(request, false);

      default:
        throw new Error(`未知工具: ${tool}`);
    }
  }

  /**
   * 执行浏览器操作
   */
  private async executeBrowser(request: WebRequest): Promise<any> {
    const { target, params } = request;

    // 打开页面
    const openResult = await browserAdapter.open(target, {
      headless: params.browserOptions?.headless ?? true,
      waitForLoad: true
    });

    if (!openResult.success) {
      return openResult;
    }

    // 执行自定义动作
    if (params.actions) {
      for (const action of params.actions) {
        await this.executeBrowserAction(action);
      }
    }

    // 提取内容
    const content = await browserAdapter.extractContent();

    return {
      success: true,
      url: target,
      content,
      actions: params.actions || []
    };
  }

  /**
   * 执行浏览器动作
   */
  private async executeBrowserAction(action: any): Promise<void> {
    switch (action.type) {
      case 'click':
        await browserAdapter.click(action.target);
        break;
      case 'fill':
        await browserAdapter.fill(action.target, action.value);
        break;
      case 'scroll':
        await browserAdapter.scroll(
          action.params?.direction || 'down',
          action.params?.distance || 1000
        );
        break;
      case 'screenshot':
        await browserAdapter.screenshot(action.params?.path || '/tmp/screenshot.png');
        break;
      case 'eval':
        await browserAdapter.eval(action.value);
        break;
      case 'wait':
        await new Promise(r => setTimeout(r, action.params?.ms || 1000));
        break;
    }
  }

  /**
   * 批量执行
   */
  private async executeBatch(request: WebRequest, parallel: boolean): Promise<any> {
    // 批量任务处理逻辑
    // 从 params.targets 获取多个目标
    const targets = request.params.batchTargets || [request.target];

    if (parallel) {
      const results = await Promise.all(
        targets.map(t => this.execute({ ...request, target: t }))
      );
      return { success: true, data: results, tool: 'batch-parallel' };
    } else {
      const results = [];
      for (const t of targets) {
        results.push(await this.execute({ ...request, target: t }));
      }
      return { success: true, data: results, tool: 'batch-sequential' };
    }
  }

  /**
   * 格式化响应
   */
  private formatResponse(result: any, request: WebRequest): WebResponse {
    const { data, tool } = result;

    return {
      success: true,
      content: this.extractContent(data, tool),
      metadata: {
        url: request.target,
        fetchedAt: new Date().toISOString(),
        tools: this.getUsedTools()
      },
      logs: this.logs
    };
  }

  /**
   * 提取内容
   */
  private extractContent(data: any, tool: string): any {
    switch (tool) {
      case 'search':
        return { text: this.formatSearchResults(data), structured: data };
      case 'fetch':
        return {
          text: data.content?.text || '',
          markdown: data.content?.markdown,
          html: data.content?.html
        };
      case 'browser':
        return {
          text: data.content?.text || '',
          images: data.content?.images || [],
          links: data.content?.links || []
        };
      default:
        return { text: JSON.stringify(data) };
    }
  }

  /**
   * 格式化搜索结果
   */
  private formatSearchResults(results: SearchResult[]): string {
    return results
      .map((r, i) => `${i + 1}. ${r.title}\n   ${r.url}\n   ${r.snippet}`)
      .join('\n\n');
  }

  /**
   * 记录日志
   */
  private log(tool: string, action: string, status: 'success' | 'error' | 'retry', details?: any): void {
    this.logs.push({
      timestamp: new Date().toISOString(),
      tool,
      action,
      status,
      details
    });
  }

  /**
   * 获取使用的工具列表
   */
  private getUsedTools(): string[] {
    return [...new Set(this.logs.map(l => l.tool))];
  }
}

// 执行策略类型
interface ExecutionStrategy {
  primary: string;
  fallback: string | null;
  requiresBrowser: boolean;
}

// 单例导出
export const smartRouter = new SmartRouter();
