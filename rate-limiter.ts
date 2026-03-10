/**
 * Rate Limiter - 限流和并发控制系统
 *
 * 功能：
 * 1. 令牌桶限流
 * 2. 滑动窗口限流
 * 3. 并发控制（信号量）
 * 4. 域名级限流
 * 5. 自适应限流
 */

export interface RateLimiterConfig {
  // 每秒最大请求数
  requestsPerSecond: number;
  // 突发容量
  burstCapacity: number;
  // 每分钟最大请求数
  requestsPerMinute: number;
  // 并发限制
  maxConcurrency: number;
  // 冷却时间（毫秒）
  cooldownMs: number;
}

export interface DomainConfig {
  domain: string;
  requestsPerSecond: number;
  requestsPerMinute: number;
  maxConcurrency: number;
}

/**
 * 令牌桶限流器
 */
export class TokenBucket {
  private tokens: number;
  private lastRefill: number;
  private readonly capacity: number;
  private readonly refillRate: number; // tokens per ms

  constructor(capacity: number, refillRate: number) {
    this.capacity = capacity;
    this.tokens = capacity;
    this.refillRate = refillRate / 1000; // convert to per ms
    this.lastRefill = Date.now();
  }

  /**
   * 尝试获取令牌
   */
  tryAcquire(tokens: number = 1): boolean {
    this.refill();

    if (this.tokens >= tokens) {
      this.tokens -= tokens;
      return true;
    }

    return false;
  }

  /**
   * 获取令牌（阻塞）
   */
  async acquire(tokens: number = 1): Promise<void> {
    while (!this.tryAcquire(tokens)) {
      const waitTime = Math.ceil((tokens - this.tokens) / this.refillRate);
      await new Promise(resolve => setTimeout(resolve, Math.min(waitTime, 100)));
    }
  }

  /**
   * 补充令牌
   */
  private refill(): void {
    const now = Date.now();
    const elapsed = now - this.lastRefill;
    const newTokens = elapsed * this.refillRate;

    this.tokens = Math.min(this.capacity, this.tokens + newTokens);
    this.lastRefill = now;
  }

  /**
   * 获取当前令牌数
   */
  getTokens(): number {
    this.refill();
    return this.tokens;
  }
}

/**
 * 滑动窗口限流器
 */
export class SlidingWindow {
  private requests: number[] = [];
  private readonly windowSize: number;
  private readonly maxRequests: number;

  constructor(windowSizeMs: number, maxRequests: number) {
    this.windowSize = windowSizeMs;
    this.maxRequests = maxRequests;
  }

  /**
   * 尝试请求
   */
  tryAcquire(): boolean {
    const now = Date.now();

    // 清理过期请求
    this.requests = this.requests.filter(time => now - time < this.windowSize);

    if (this.requests.length < this.maxRequests) {
      this.requests.push(now);
      return true;
    }

    return false;
  }

  /**
   * 获取当前窗口请求数
   */
  getCurrentCount(): number {
    const now = Date.now();
    this.requests = this.requests.filter(time => now - time < this.windowSize);
    return this.requests.length;
  }

  /**
   * 获取下次可用时间
   */
  getNextAvailableTime(): number {
    if (this.requests.length < this.maxRequests) return 0;

    const oldestRequest = this.requests[0];
    return oldestRequest + this.windowSize - Date.now();
  }
}

/**
 * 并发控制器（信号量）
 */
export class Semaphore {
  private permits: number;
  private readonly waitQueue: Array<() => void> = [];

  constructor(permits: number) {
    this.permits = permits;
  }

  /**
   * 获取许可
   */
  async acquire(): Promise<void> {
    if (this.permits > 0) {
      this.permits--;
      return;
    }

    return new Promise(resolve => {
      this.waitQueue.push(resolve);
    });
  }

  /**
   * 释放许可
   */
  release(): void {
    if (this.waitQueue.length > 0) {
      const next = this.waitQueue.shift()!;
      next();
    } else {
      this.permits++;
    }
  }

  /**
   * 获取当前可用许可数
   */
  availablePermits(): number {
    return this.permits;
  }

  /**
   * 获取等待队列长度
   */
  getQueueLength(): number {
    return this.waitQueue.length;
  }
}

/**
 * 域名限流器
 */
export class DomainRateLimiter {
  private buckets = new Map<string, TokenBucket>();
  private windows = new Map<string, SlidingWindow>();
  private semaphores = new Map<string, Semaphore>();
  private configs = new Map<string, DomainConfig>();

  /**
   * 配置域名限流
   */
  configureDomain(config: DomainConfig): void {
    this.configs.set(config.domain, config);
    this.buckets.set(
      config.domain,
      new TokenBucket(config.requestsPerSecond, config.requestsPerSecond)
    );
    this.windows.set(
      config.domain,
      new SlidingWindow(60000, config.requestsPerMinute)
    );
    this.semaphores.set(
      config.domain,
      new Semaphore(config.maxConcurrency)
    );
  }

  /**
   * 获取域名
   */
  private getDomain(url: string): string {
    try {
      const hostname = new URL(url).hostname;
      return hostname.replace(/^www\./, '');
    } catch {
      return 'unknown';
    }
  }

  /**
   * 尝试请求
   */
  async tryRequest(url: string): Promise<boolean> {
    const domain = this.getDomain(url);
    const config = this.configs.get(domain);

    if (!config) {
      // 使用默认配置
      return true;
    }

    const bucket = this.buckets.get(domain)!;
    const window = this.windows.get(domain)!;

    // 检查令牌桶和滑动窗口
    return bucket.tryAcquire() && window.tryAcquire();
  }

  /**
   * 等待请求许可
   */
  async acquire(url: string): Promise<() => void> {
    const domain = this.getDomain(url);
    const config = this.configs.get(domain);

    if (!config) {
      return () => {}; // 无资源需要释放
    }

    const bucket = this.buckets.get(domain)!;
    const window = this.windows.get(domain)!;
    const semaphore = this.semaphores.get(domain)!;

    // 等待并发许可
    await semaphore.acquire();

    // 等待限流许可
    while (!bucket.tryAcquire() || !window.tryAcquire()) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    // 返回释放函数
    return () => {
      semaphore.release();
    };
  }

  /**
   * 获取域名统计
   */
  getStats(url: string): {
    domain: string;
    tokens: number;
    windowCount: number;
    concurrency: number;
  } | null {
    const domain = this.getDomain(url);
    const config = this.configs.get(domain);

    if (!config) return null;

    return {
      domain,
      tokens: this.buckets.get(domain)?.getTokens() || 0,
      windowCount: this.windows.get(domain)?.getCurrentCount() || 0,
      concurrency: this.semaphores.get(domain)?.availablePermits() || 0
    };
  }
}

/**
 * 自适应限流器
 */
export class AdaptiveRateLimiter {
  private currentRate: number;
  private readonly minRate: number;
  private readonly maxRate: number;
  private readonly adjustmentFactor: number = 0.1;

  private successCount: number = 0;
  private failureCount: number = 0;
  private lastAdjustment: number = Date.now();

  constructor(initialRate: number, minRate: number, maxRate: number) {
    this.currentRate = initialRate;
    this.minRate = minRate;
    this.maxRate = maxRate;
  }

  /**
   * 记录成功
   */
  recordSuccess(): void {
    this.successCount++;
    this.adjustRate();
  }

  /**
   * 记录失败
   */
  recordFailure(): void {
    this.failureCount++;
    this.adjustRate();
  }

  /**
   * 调整速率
   */
  private adjustRate(): void {
    const now = Date.now();
    const total = this.successCount + this.failureCount;

    // 每 10 个请求调整一次
    if (total < 10 || now - this.lastAdjustment < 5000) {
      return;
    }

    const successRate = this.successCount / total;

    if (successRate > 0.95 && this.currentRate < this.maxRate) {
      // 成功率高，增加速率
      this.currentRate = Math.min(
        this.maxRate,
        this.currentRate * (1 + this.adjustmentFactor)
      );
    } else if (successRate < 0.8 && this.currentRate > this.minRate) {
      // 成功率低，降低速率
      this.currentRate = Math.max(
        this.minRate,
        this.currentRate * (1 - this.adjustmentFactor)
      );
    }

    // 重置计数器
    this.successCount = 0;
    this.failureCount = 0;
    this.lastAdjustment = now;
  }

  /**
   * 获取当前速率
   */
  getCurrentRate(): number {
    return Math.round(this.currentRate);
  }

  /**
   * 计算等待时间
   */
  getWaitTime(): number {
    return Math.ceil(1000 / this.currentRate);
  }
}

/**
 * 全局限流管理器
 */
export class RateLimiterManager {
  private globalBucket: TokenBucket;
  private globalWindow: SlidingWindow;
  private globalSemaphore: Semaphore;
  private domainLimiter: DomainRateLimiter;
  private adaptiveLimiter: AdaptiveRateLimiter;

  constructor(config: RateLimiterConfig) {
    this.globalBucket = new TokenBucket(
      config.burstCapacity,
      config.requestsPerSecond
    );
    this.globalWindow = new SlidingWindow(60000, config.requestsPerMinute);
    this.globalSemaphore = new Semaphore(config.maxConcurrency);
    this.domainLimiter = new DomainRateLimiter();
    this.adaptiveLimiter = new AdaptiveRateLimiter(
      config.requestsPerSecond,
      1,
      config.requestsPerSecond * 2
    );
  }

  /**
   * 执行限流控制
   */
  async execute<T>(url: string, task: () => Promise<T>): Promise<T> {
    // 获取全局并发许可
    await this.globalSemaphore.acquire();

    // 等待全局限流
    await this.globalBucket.acquire();

    // 等待滑动窗口
    while (!this.globalWindow.tryAcquire()) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    // 等待自适应限流
    await new Promise(resolve =>
      setTimeout(resolve, this.adaptiveLimiter.getWaitTime())
    );

    // 等待域名限流
    const releaseDomain = await this.domainLimiter.acquire(url);

    try {
      const result = await task();
      this.adaptiveLimiter.recordSuccess();
      return result;
    } catch (error) {
      this.adaptiveLimiter.recordFailure();
      throw error;
    } finally {
      this.globalSemaphore.release();
      releaseDomain();
    }
  }

  /**
   * 配置域名限流
   */
  configureDomain(config: DomainConfig): void {
    this.domainLimiter.configureDomain(config);
  }

  /**
   * 获取统计信息
   */
  getStats(): object {
    return {
      global: {
        tokens: this.globalBucket.getTokens(),
        windowCount: this.globalWindow.getCurrentCount(),
        concurrency: this.globalSemaphore.availablePermits()
      },
      adaptive: {
        currentRate: this.adaptiveLimiter.getCurrentRate()
      }
    };
  }
}

// 导出默认配置
export const DEFAULT_RATE_LIMIT_CONFIG: RateLimiterConfig = {
  requestsPerSecond: 5,
  burstCapacity: 10,
  requestsPerMinute: 100,
  maxConcurrency: 3,
  cooldownMs: 1000
};

// 导出单例
export const rateLimiterManager = new RateLimiterManager(DEFAULT_RATE_LIMIT_CONFIG);
