/**
 * Logger - 结构化日志系统
 *
 * 功能：
 * 1. 多级别日志（debug, info, warn, error）
 * 2. 控制台和文件输出
 * 3. 日志轮转
 * 4. 结构化 JSON 格式
 * 5. 性能指标记录
 */

import * as fs from 'fs';
import * as path from 'path';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: string;
  metadata?: Record<string, any>;
  duration?: number;
}

export interface LoggerOptions {
  level: LogLevel;
  toConsole: boolean;
  toFile: boolean;
  filePath?: string;
  maxFileSize?: number; // bytes
  maxFiles?: number;
  format: 'text' | 'json';
}

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3
};

export class Logger {
  private options: LoggerOptions;
  private currentFileSize: number = 0;
  private writeStream: fs.WriteStream | null = null;

  constructor(options: Partial<LoggerOptions> = {}) {
    this.options = {
      level: 'info',
      toConsole: true,
      toFile: false,
      filePath: `${process.env.HOME}/.claude/skills/unified-web-navigator/logs/app.log`,
      maxFileSize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5,
      format: 'text',
      ...options
    };

    if (this.options.toFile) {
      this.initFileStream();
    }
  }

  /**
   * 初始化文件流
   */
  private initFileStream(): void {
    if (!this.options.filePath) return;

    // 确保目录存在
    const dir = path.dirname(this.options.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // 检查当前文件大小
    if (fs.existsSync(this.options.filePath)) {
      const stats = fs.statSync(this.options.filePath);
      this.currentFileSize = stats.size;
    }

    // 创建写入流
    this.writeStream = fs.createWriteStream(this.options.filePath, { flags: 'a' });
  }

  /**
   * 检查是否应该记录该级别
   */
  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVELS[level] >= LOG_LEVELS[this.options.level];
  }

  /**
   * 记录日志
   */
  log(
    level: LogLevel,
    message: string,
    context?: string,
    metadata?: Record<string, any>,
    duration?: number
  ): void {
    if (!this.shouldLog(level)) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context,
      metadata,
      duration
    };

    // 控制台输出
    if (this.options.toConsole) {
      this.writeToConsole(entry);
    }

    // 文件输出
    if (this.options.toFile && this.writeStream) {
      this.writeToFile(entry);
    }
  }

  /**
   * 写入控制台
   */
  private writeToConsole(entry: LogEntry): void {
    const colors: Record<LogLevel, string> = {
      debug: '\x1b[36m', // 青色
      info: '\x1b[32m',  // 绿色
      warn: '\x1b[33m',  // 黄色
      error: '\x1b[31m'  // 红色
    };

    const reset = '\x1b[0m';
    const color = colors[entry.level];

    let output = `${color}[${entry.level.toUpperCase()}]${reset} ${entry.message}`;

    if (entry.context) {
      output += ` [${entry.context}]`;
    }

    if (entry.duration) {
      output += ` (${entry.duration}ms)`;
    }

    if (entry.metadata && Object.keys(entry.metadata).length > 0) {
      output += ` ${JSON.stringify(entry.metadata)}`;
    }

    console.log(output);
  }

  /**
   * 写入文件
   */
  private writeToFile(entry: LogEntry): void {
    if (!this.writeStream) return;

    const line = this.options.format === 'json'
      ? JSON.stringify(entry) + '\n'
      : this.formatText(entry) + '\n';

    // 检查是否需要轮转
    if (this.currentFileSize + line.length > (this.options.maxFileSize || 0)) {
      this.rotateLog();
    }

    this.writeStream.write(line);
    this.currentFileSize += line.length;
  }

  /**
   * 格式化为文本
   */
  private formatText(entry: LogEntry): string {
    let text = `[${entry.timestamp}] [${entry.level.toUpperCase()}] ${entry.message}`;

    if (entry.context) {
      text += ` [${entry.context}]`;
    }

    if (entry.duration) {
      text += ` (${entry.duration}ms)`;
    }

    if (entry.metadata && Object.keys(entry.metadata).length > 0) {
      text += ` ${JSON.stringify(entry.metadata)}`;
    }

    return text;
  }

  /**
   * 日志轮转
   */
  private rotateLog(): void {
    if (!this.options.filePath) return;

    // 关闭当前流
    this.writeStream?.end();

    // 重命名旧文件
    const basePath = this.options.filePath;
    const maxFiles = this.options.maxFiles || 5;

    for (let i = maxFiles - 1; i > 0; i--) {
      const oldPath = i === 1 ? basePath : `${basePath}.${i - 1}`;
      const newPath = `${basePath}.${i}`;

      if (fs.existsSync(oldPath)) {
        if (fs.existsSync(newPath)) {
          fs.unlinkSync(newPath);
        }
        fs.renameSync(oldPath, newPath);
      }
    }

    // 重置并重新初始化
    this.currentFileSize = 0;
    this.initFileStream();
  }

  /**
   * 便捷方法
   */
  debug(message: string, context?: string, metadata?: Record<string, any>): void {
    this.log('debug', message, context, metadata);
  }

  info(message: string, context?: string, metadata?: Record<string, any>): void {
    this.log('info', message, context, metadata);
  }

  warn(message: string, context?: string, metadata?: Record<string, any>): void {
    this.log('warn', message, context, metadata);
  }

  error(message: string, context?: string, metadata?: Record<string, any>): void {
    this.log('error', message, context, metadata);
  }

  /**
   * 记录操作计时
   */
  time(label: string, context?: string): () => void {
    const start = Date.now();

    return () => {
      const duration = Date.now() - start;
      this.log('info', `${label} 完成`, context, { label, duration }, duration);
    };
  }

  /**
   * 更新配置
   */
  setOptions(options: Partial<LoggerOptions>): void {
    this.options = { ...this.options, ...options };

    // 重新初始化文件流
    if (this.options.toFile) {
      this.writeStream?.end();
      this.initFileStream();
    }
  }

  /**
   * 获取统计信息
   */
  getStats(): object {
    return {
      level: this.options.level,
      toConsole: this.options.toConsole,
      toFile: this.options.toFile,
      filePath: this.options.filePath,
      currentFileSize: this.currentFileSize,
      format: this.options.format
    };
  }

  /**
   * 关闭日志
   */
  close(): void {
    this.writeStream?.end();
  }
}

// ============ 专用日志记录器 ============

/**
 * 请求日志记录器
 */
export class RequestLogger {
  constructor(private logger: Logger) {}

  logRequest(request: { intent: string; target: string }): void {
    this.logger.info('请求开始', 'Request', {
      intent: request.intent,
      target: request.target
    });
  }

  logResponse(response: { success: boolean; duration: number }): void {
    this.logger.info('请求完成', 'Request', {
      success: response.success,
      duration: response.duration
    });
  }

  logError(error: Error, context?: string): void {
    this.logger.error(error.message, context || 'Request', {
      stack: error.stack
    });
  }
}

/**
 * 性能日志记录器
 */
export class PerformanceLogger {
  private metrics: Map<string, number[]> = new Map();

  constructor(private logger: Logger) {}

  record(name: string, duration: number): void {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }

    this.metrics.get(name)!.push(duration);

    this.logger.debug(`性能指标: ${name}`, 'Performance', {
      name,
      duration,
      count: this.metrics.get(name)!.length
    });
  }

  getStats(name: string): { avg: number; min: number; max: number; count: number } | null {
    const values = this.metrics.get(name);
    if (!values || values.length === 0) return null;

    return {
      avg: values.reduce((a, b) => a + b, 0) / values.length,
      min: Math.min(...values),
      max: Math.max(...values),
      count: values.length
    };
  }

  getAllStats(): Record<string, { avg: number; min: number; max: number; count: number }> {
    const stats: Record<string, any> = {};

    for (const [name, values] of this.metrics.entries()) {
      if (values.length > 0) {
        stats[name] = this.getStats(name);
      }
    }

    return stats;
  }
}

// 导出单例（使用默认配置）
export const logger = new Logger();
export const requestLogger = new RequestLogger(logger);
export const performanceLogger = new PerformanceLogger(logger);
