/**
 * Configuration Manager - 配置管理系统
 *
 * 功能：
 * 1. 默认配置管理
 * 2. 配置文件加载
 * 3. 环境变量覆盖
 * 4. 运行时配置修改
 */

import * as fs from 'fs';
import * as path from 'path';

export interface NavigatorConfig {
  // 网络请求配置
  network: {
    timeout: number;
    retries: number;
    retryDelay: number;
    maxRedirects: number;
    userAgent: string;
  };

  // 缓存配置
  cache: {
    enabled: boolean;
    ttl: number; // 毫秒
    maxSize: number; // 最大缓存条目数
    persistToDisk: boolean;
    diskPath: string;
  };

  // 浏览器配置
  browser: {
    headless: boolean;
    loadTimeout: number;
    viewport: {
      width: number;
      height: number;
    };
    profilePath: string;
    chromePath: string | null;
  };

  // 批量处理配置
  batch: {
    concurrency: number;
    delay: number;
    retryFailed: boolean;
  };

  // 导出配置
  export: {
    defaultFormat: 'json' | 'csv' | 'markdown';
    outputDirectory: string;
    includeTimestamp: boolean;
    prettyPrint: boolean;
  };

  // 日志配置
  logging: {
    level: 'debug' | 'info' | 'warn' | 'error';
    toFile: boolean;
    logPath: string;
  };

  // 社交媒体配置
  social: {
    rateLimit: number; // 每分钟最大请求数
    scrollDelay: number;
    screenshotOnError: boolean;
  };
}

// 默认配置
const DEFAULT_CONFIG: NavigatorConfig = {
  network: {
    timeout: 30000,
    retries: 3,
    retryDelay: 1000,
    maxRedirects: 5,
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
  },

  cache: {
    enabled: true,
    ttl: 5 * 60 * 1000, // 5分钟
    maxSize: 1000,
    persistToDisk: false,
    diskPath: `${process.env.HOME}/.claude/skills/unified-web-navigator/cache`
  },

  browser: {
    headless: true,
    loadTimeout: 30000,
    viewport: {
      width: 1920,
      height: 1080
    },
    profilePath: `${process.env.HOME}/.claude/skills/unified-web-navigator/profiles/default`,
    chromePath: null
  },

  batch: {
    concurrency: 3,
    delay: 1000,
    retryFailed: true
  },

  export: {
    defaultFormat: 'json',
    outputDirectory: `${process.env.HOME}/Documents/AI-Outputs`,
    includeTimestamp: true,
    prettyPrint: true
  },

  logging: {
    level: 'info',
    toFile: false,
    logPath: `${process.env.HOME}/.claude/skills/unified-web-navigator/logs`
  },

  social: {
    rateLimit: 10,
    scrollDelay: 2000,
    screenshotOnError: true
  }
};

export class ConfigManager {
  private config: NavigatorConfig;
  private configPath: string;

  constructor() {
    this.configPath = `${process.env.HOME}/.claude/skills/unified-web-navigator/config.json`;
    this.config = this.loadConfig();
  }

  /**
   * 加载配置
   */
  private loadConfig(): NavigatorConfig {
    let config = { ...DEFAULT_CONFIG };

    // 1. 从文件加载
    if (fs.existsSync(this.configPath)) {
      try {
        const fileConfig = JSON.parse(fs.readFileSync(this.configPath, 'utf8'));
        config = this.mergeConfig(config, fileConfig);
      } catch (error) {
        console.warn('[ConfigManager] 配置文件加载失败，使用默认配置');
      }
    }

    // 2. 从环境变量加载
    config = this.loadFromEnv(config);

    return config;
  }

  /**
   * 从环境变量加载
   */
  private loadFromEnv(config: NavigatorConfig): NavigatorConfig {
    const newConfig = { ...config };

    // 网络配置
    if (process.env.NAVIGATOR_TIMEOUT) {
      newConfig.network.timeout = parseInt(process.env.NAVIGATOR_TIMEOUT);
    }
    if (process.env.NAVIGATOR_RETRIES) {
      newConfig.network.retries = parseInt(process.env.NAVIGATOR_RETRIES);
    }

    // 浏览器配置
    if (process.env.NAVIGATOR_HEADLESS) {
      newConfig.browser.headless = process.env.NAVIGATOR_HEADLESS === 'true';
    }
    if (process.env.NAVIGATOR_CHROME_PATH) {
      newConfig.browser.chromePath = process.env.NAVIGATOR_CHROME_PATH;
    }

    // 日志配置
    if (process.env.NAVIGATOR_LOG_LEVEL) {
      newConfig.logging.level = process.env.NAVIGATOR_LOG_LEVEL as any;
    }

    return newConfig;
  }

  /**
   * 合并配置
   */
  private mergeConfig(base: NavigatorConfig, override: Partial<NavigatorConfig>): NavigatorConfig {
    return {
      network: { ...base.network, ...override.network },
      cache: { ...base.cache, ...override.cache },
      browser: { ...base.browser, ...override.browser },
      batch: { ...base.batch, ...override.batch },
      export: { ...base.export, ...override.export },
      logging: { ...base.logging, ...override.logging },
      social: { ...base.social, ...override.social }
    };
  }

  /**
   * 获取配置
   */
  get(): NavigatorConfig {
    return { ...this.config };
  }

  /**
   * 获取特定配置项
   */
  getPath<T>(path: string): T | undefined {
    const parts = path.split('.');
    let current: any = this.config;

    for (const part of parts) {
      if (current == null) return undefined;
      current = current[part];
    }

    return current;
  }

  /**
   * 更新配置
   */
  update(updates: Partial<NavigatorConfig>): void {
    this.config = this.mergeConfig(this.config, updates);
  }

  /**
   * 保存配置到文件
   */
  save(): void {
    const dir = path.dirname(this.configPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(
      this.configPath,
      JSON.stringify(this.config, null, 2),
      'utf8'
    );
  }

  /**
   * 重置为默认配置
   */
  reset(): void {
    this.config = { ...DEFAULT_CONFIG };
    this.save();
  }

  /**
   * 获取配置摘要
   */
  getSummary(): object {
    return {
      '网络超时': `${this.config.network.timeout}ms`,
      '重试次数': this.config.network.retries,
      '缓存启用': this.config.cache.enabled,
      '缓存TTL': `${this.config.cache.ttl / 1000}s`,
      '浏览器模式': this.config.browser.headless ? '无头' : '可视化',
      '批处理并发': this.config.batch.concurrency,
      '默认导出格式': this.config.export.defaultFormat,
      '日志级别': this.config.logging.level
    };
  }
}

// 导出单例
export const configManager = new ConfigManager();
export const config = configManager.get();

// 便捷访问函数
export const getConfig = () => configManager.get();
export const updateConfig = (updates: Partial<NavigatorConfig>) => configManager.update(updates);
export const saveConfig = () => configManager.save();
export const resetConfig = () => configManager.reset();
export const getConfigSummary = () => configManager.getSummary();
