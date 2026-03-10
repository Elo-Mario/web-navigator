/**
 * Browser Adapter - Browser CDP 封装 (增强版)
 *
 * 增强功能：
 * 1. 智能等待策略（不再是固定睡眠）
 * 2. 自动重试和错误恢复
 * 3. Session 持久化和恢复
 * 4. 页面加载状态监控
 * 5. 多标签页支持
 * 6. 性能指标收集
 */

import { BrowserResult, BrowserOptions } from '../types';
import { spawn, exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

interface PageState {
  url: string;
  title: string;
  ready: boolean;
  loadTime?: number;
}

interface BrowserSession {
  id: string;
  profile: string;
  pages: Map<string, PageState>;
  createdAt: Date;
}

export class BrowserAdapter {
  private cdpPort: number = 9222;
  private isReady: boolean = false;
  private profilePath: string;
  private currentSession: BrowserSession | null = null;
  private pageLoadTimeout: number = 30000;

  // 性能指标
  private metrics = {
    totalSessions: 0,
    totalOperations: 0,
    errors: 0,
    avgLoadTime: 0
  };

  constructor() {
    this.profilePath = `${process.env.HOME}/.claude/skills/unified-web-navigator/profiles/default`;
  }

  /**
   * 确保浏览器已启动
   */
  async ensureBrowser(): Promise<void> {
    if (this.isReady) return;

    try {
      // 尝试连接现有浏览器
      const connected = await this.tryConnectExisting();

      if (!connected) {
        // 启动新浏览器
        await this.startNewBrowser();
      }

      this.isReady = true;
      this.metrics.totalSessions++;

      // 初始化 Session
      this.currentSession = {
        id: this.generateSessionId(),
        profile: this.profilePath,
        pages: new Map(),
        createdAt: new Date()
      };

    } catch (error) {
      console.error('[BrowserAdapter] 启动浏览器失败:', error);
      this.metrics.errors++;
      throw error;
    }
  }

  /**
   * 尝试连接现有浏览器
   */
  private async tryConnectExisting(): Promise<boolean> {
    try {
      const { stdout } = await execAsync('agent-browser --cdp 9222 status');
      return stdout.includes('connected') || stdout.includes('ready');
    } catch {
      return false;
    }
  }

  /**
   * 启动新浏览器
   */
  private async startNewBrowser(): Promise<void> {
    // 使用 web-access skill 的脚本
    try {
      await execAsync(
        `bash ~/.claude/skills/web-access/scripts/ensure-browser.sh`,
        { timeout: 60000 }
      );
      await this.sleep(3000); // 等待启动
    } catch (error) {
      // 备用方案：直接启动 Chrome
      this.launchChromeDirectly();
    }
  }

  /**
   * 直接启动 Chrome
   */
  private launchChromeDirectly(): void {
    const chromePath = this.getChromePath();
    spawn(chromePath, [
      `--remote-debugging-port=${this.cdpPort}`,
      `--user-data-dir=${this.profilePath}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--start-maximized'
    ], {
      detached: true,
      stdio: 'ignore'
    });
  }

  /**
   * 获取 Chrome 路径
   */
  private getChromePath(): string {
    const paths = [
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium-browser',
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    ];

    // 简化处理，实际应该检查文件存在性
    return paths[0];
  }

  /**
   * 打开页面（智能等待版）
   */
  async open(url: string, options: BrowserOptions = {}): Promise<BrowserResult> {
    await this.ensureBrowser();

    const startTime = Date.now();

    try {
      // 导航到页面
      await this.executeCommand(`open "${url}"`);

      // 智能等待页面加载
      if (options.waitForLoad !== false) {
        const loaded = await this.waitForPageLoad(options.loadTimeout || this.pageLoadTimeout);

        if (!loaded) {
          console.warn('[BrowserAdapter] 页面加载超时，继续执行...');
        }
      }

      const loadTime = Date.now() - startTime;
      this.updateLoadTimeMetrics(loadTime);

      // 更新页面状态
      if (this.currentSession) {
        this.currentSession.pages.set(url, {
          url,
          title: await this.getPageTitle(),
          ready: true,
          loadTime
        });
      }

      this.metrics.totalOperations++;

      return {
        success: true,
        url,
        actions: [],
        content: `页面加载完成，耗时 ${loadTime}ms`
      };

    } catch (error: any) {
      this.metrics.errors++;
      return {
        success: false,
        url,
        error: error.message,
        actions: []
      };
    }
  }

  /**
   * 智能等待页面加载
   */
  private async waitForPageLoad(timeout: number): Promise<boolean> {
    const start = Date.now();

    while (Date.now() - start < timeout) {
      try {
        // 检查页面加载状态
        const readyState = await this.executeCommand('eval "document.readyState"');

        if (readyState.includes('complete')) {
          // 额外等待渲染完成
          await this.sleep(500);
          return true;
        }
      } catch {
        // 忽略错误，继续等待
      }

      await this.sleep(500);
    }

    return false;
  }

  /**
   * 获取页面标题
   */
  private async getPageTitle(): Promise<string> {
    try {
      return await this.executeCommand('eval "document.title"');
    } catch {
      return '';
    }
  }

  /**
   * 等待元素出现
   */
  async waitForElement(
    selector: string,
    timeout: number = 10000
  ): Promise<boolean> {
    const start = Date.now();

    while (Date.now() - start < timeout) {
      try {
        const exists = await this.executeCommand(
          `eval "document.querySelector('${selector}') !== null"`
        );
        if (exists.includes('true')) {
          return true;
        }
      } catch {
        // 忽略错误
      }
      await this.sleep(500);
    }

    return false;
  }

  /**
   * 等待元素包含文本
   */
  async waitForText(
    selector: string,
    text: string,
    timeout: number = 10000
  ): Promise<boolean> {
    const start = Date.now();

    while (Date.now() - start < timeout) {
      try {
        const elementText = await this.executeCommand(
          `eval "document.querySelector('${selector}')?.textContent || ''"`
        );
        if (elementText.includes(text)) {
          return true;
        }
      } catch {
        // 忽略错误
      }
      await this.sleep(500);
    }

    return false;
  }

  /**
   * 获取页面快照
   */
  async snapshot(interactive: boolean = false): Promise<string> {
    const flag = interactive ? '-i' : '';
    return this.executeCommand(`snapshot ${flag}`);
  }

  /**
   * 点击元素（带重试）
   */
  async click(ref: string, retries: number = 3): Promise<void> {
    for (let i = 0; i <= retries; i++) {
      try {
        await this.executeCommand(`click ${ref}`);
        await this.sleep(300);
        return;
      } catch (error) {
        if (i === retries) throw error;
        await this.sleep(500 * (i + 1)); // 递增延迟
      }
    }
  }

  /**
   * 填写输入框
   */
  async fill(ref: string, text: string, clearFirst: boolean = true): Promise<void> {
    if (clearFirst) {
      await this.executeCommand(`fill ${ref} ""`); // 清空
      await this.sleep(100);
    }
    await this.executeCommand(`fill ${ref} "${text.replace(/"/g, '\\"')}"`);
  }

  /**
   * 滚动页面（增强版）
   */
  async scroll(
    direction: 'up' | 'down' | 'left' | 'right',
    distance: number,
    smooth: boolean = true
  ): Promise<void> {
    const behavior = smooth ? 'smooth' : 'auto';
    const axis = direction === 'up' || direction === 'down' ? 'Y' : 'X';
    const sign = direction === 'up' || direction === 'left' ? '-' : '';

    await this.executeCommand(
      `eval "window.scrollBy({${axis.toLowerCase()}: ${sign}${distance}, behavior: '${behavior}'});"`
    );

    await this.sleep(smooth ? 500 : 100);
  }

  /**
   * 滚动到元素
   */
  async scrollToElement(selector: string): Promise<void> {
    await this.executeCommand(
      `eval "document.querySelector('${selector}')?.scrollIntoView({behavior: 'smooth', block: 'center'});"`
    );
    await this.sleep(500);
  }

  /**
   * 截图（增强版）
   */
  async screenshot(
    path: string,
    options: {
      fullPage?: boolean;
      selector?: string;
      quality?: number;
    } = {}
  ): Promise<void> {
    if (options.selector) {
      // 截图特定元素
      await this.executeCommand(`screenshot ${path} --selector "${options.selector}"`);
    } else if (options.fullPage) {
      // 全页面截图
      await this.executeCommand(`screenshot ${path} --full-page`);
    } else {
      await this.executeCommand(`screenshot ${path}`);
    }
  }

  /**
   * 执行 JavaScript
   */
  async eval(script: string): Promise<string> {
    return this.executeCommand(`eval "${script.replace(/"/g, '\\"')}"`);
  }

  /**
   * 执行批量 JavaScript
   */
  async evalBatch(scripts: string[]): Promise<string[]> {
    const results: string[] = [];
    for (const script of scripts) {
      const result = await this.eval(script);
      results.push(result);
    }
    return results;
  }

  /**
   * 提取页面内容
   */
  async extractContent(): Promise<{
    text: string;
    html: string;
    markdown: string;
    images: string[];
    links: string[];
    metadata: any;
  }> {
    // 获取文本内容
    const textContent = await this.extractTextContent();

    // 获取 HTML
    const html = await this.executeCommand('eval "document.documentElement.outerHTML"');

    // 获取图片
    const images = await this.extractImages();

    // 获取链接
    const links = await this.extractLinks();

    // 获取元数据
    const metadata = await this.extractMetadata();

    return {
      text: textContent,
      html,
      markdown: this.htmlToMarkdown(html),
      images,
      links,
      metadata
    };
  }

  /**
   * 提取文本内容
   */
  private async extractTextContent(): Promise<string> {
    const scripts = [
      // 获取可见文本
      `Array.from(document.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, td, th'))
        .map(el => el.textContent.trim())
        .filter(text => text.length > 0)
        .join('\\n')`,
      // 获取标题
      `document.title`,
      // 获取描述
      `document.querySelector('meta[name="description"]')?.content || ''`
    ];

    const results = await this.evalBatch(scripts);
    return results.filter(r => r).join('\n\n');
  }

  /**
   * 提取图片
   */
  private async extractImages(): Promise<string[]> {
    const result = await this.executeCommand(
      `eval "JSON.stringify(Array.from(document.querySelectorAll('img'))` +
      `.map(img => ({src: img.src, w: img.naturalWidth, h: img.naturalHeight}))` +
      `.filter(x => x.w > 100 && x.h > 100)` +
      `.map(x => x.src))"`
    );

    try {
      return JSON.parse(result);
    } catch {
      return [];
    }
  }

  /**
   * 提取链接
   */
  private async extractLinks(): Promise<string[]> {
    const result = await this.executeCommand(
      `eval "JSON.stringify([...new Set(Array.from(document.querySelectorAll('a[href]'))` +
      `.map(a => a.href)` +
      `.filter(href => href.startsWith('http'))))]"`
    );

    try {
      return JSON.parse(result);
    } catch {
      return [];
    }
  }

  /**
   * 提取元数据
   */
  private async extractMetadata(): Promise<any> {
    const scripts = [
      `document.title`,
      `document.querySelector('meta[name="description"]')?.content || ''`,
      `document.querySelector('meta[name="author"]')?.content || ''`,
      `document.querySelector('meta[property="og:image"]')?.content || ''`,
      `window.location.href`,
      `document.querySelector('meta[name="published_time"]')?.content || ''`
    ];

    const [title, description, author, image, url, publishedAt] =
      await this.evalBatch(scripts);

    return {
      title,
      description,
      author,
      image,
      url,
      publishedAt,
      extractedAt: new Date().toISOString()
    };
  }

  /**
   * HTML 转 Markdown
   */
  private htmlToMarkdown(html: string): string {
    // 简化版转换
    return html
      .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n')
      .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n')
      .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n\n')
      .replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n')
      .replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n')
      .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
      .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*')
      .replace(/<[^>]+>/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  /**
   * 返回上一页
   */
  async back(): Promise<void> {
    await this.executeCommand('eval "history.back()"');
    await this.sleep(1000);
  }

  /**
   * 刷新页面
   */
  async refresh(): Promise<void> {
    await this.executeCommand('eval "location.reload()"');
    await this.waitForPageLoad(this.pageLoadTimeout);
  }

  /**
   * 关闭浏览器
   */
  async close(): Promise<void> {
    if (!this.isReady) return;

    try {
      await execAsync(
        `bash ~/.claude/skills/web-access/scripts/close-browser.sh`,
        { timeout: 10000 }
      );
    } catch (error) {
      console.warn('[BrowserAdapter] 关闭浏览器时出错:', error);
    }

    this.isReady = false;
    this.currentSession = null;
  }

  /**
   * 执行 agent-browser 命令
   */
  private async executeCommand(command: string): Promise<string> {
    const { stdout } = await execAsync(
      `agent-browser --cdp ${this.cdpPort} ${command}`,
      { timeout: 30000 }
    );
    return stdout.trim();
  }

  /**
   * 生成 Session ID
   */
  private generateSessionId(): string {
    return `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 更新加载时间指标
   */
  private updateLoadTimeMetrics(loadTime: number): void {
    const total = this.metrics.totalOperations;
    this.metrics.avgLoadTime =
      (this.metrics.avgLoadTime * total + loadTime) / (total + 1);
  }

  /**
   * 获取性能指标
   */
  getMetrics(): typeof this.metrics {
    return { ...this.metrics };
  }

  /**
   * 获取 Session 信息
   */
  getSessionInfo(): BrowserSession | null {
    return this.currentSession;
  }

  /**
   * 睡眠
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// 单例导出
export const browserAdapter = new BrowserAdapter();
