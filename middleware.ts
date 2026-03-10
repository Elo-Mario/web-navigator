/**
 * Middleware System - 中间件系统
 *
 * 功能：
 * 1. 请求前置处理（限流、验证、修改）
 * 2. 响应后置处理（格式化、缓存、导出）
 * 3. 错误处理中间件
 * 4. 中间件链执行
 */

import { WebRequest, WebResponse } from './types';

export type MiddlewareFunction = (
  request: WebRequest,
  response: WebResponse | null,
  next: () => Promise<void>
) => Promise<void>;

export interface MiddlewareContext {
  request: WebRequest;
  response: WebResponse | null;
  metadata: Record<string, any>;
  startTime: number;
}

export class MiddlewareChain {
  private preMiddlewares: MiddlewareFunction[] = [];
  private postMiddlewares: MiddlewareFunction[] = [];
  private errorHandlers: Array<(error: Error, context: MiddlewareContext) => Promise<void>> = [];

  /**
   * 添加前置中间件
   */
  usePre(middleware: MiddlewareFunction): void {
    this.preMiddlewares.push(middleware);
  }

  /**
   * 添加后置中间件
   */
  usePost(middleware: MiddlewareFunction): void {
    this.postMiddlewares.push(middleware);
  }

  /**
   * 添加错误处理器
   */
  useError(handler: (error: Error, context: MiddlewareContext) => Promise<void>): void {
    this.errorHandlers.push(handler);
  }

  /**
   * 执行中间件链
   */
  async execute(
    request: WebRequest,
    executor: (req: WebRequest) => Promise<WebResponse>
  ): Promise<WebResponse> {
    const context: MiddlewareContext = {
      request,
      response: null,
      metadata: {},
      startTime: Date.now()
    };

    try {
      // 执行前置中间件
      await this.runPreMiddlewares(context);

      // 执行实际请求
      context.response = await executor(context.request);

      // 执行后置中间件
      await this.runPostMiddlewares(context);

      return context.response;

    } catch (error) {
      // 执行错误处理器
      await this.runErrorHandlers(error as Error, context);
      throw error;
    }
  }

  /**
   * 运行前置中间件
   */
  private async runPreMiddlewares(context: MiddlewareContext): Promise<void> {
    for (const middleware of this.preMiddlewares) {
      let shouldContinue = true;

      await middleware(context.request, null, async () => {
        shouldContinue = true;
      });

      if (!shouldContinue) {
        break;
      }
    }
  }

  /**
   * 运行后置中间件
   */
  private async runPostMiddlewares(context: MiddlewareContext): Promise<void> {
    for (const middleware of this.postMiddlewares) {
      await middleware(context.request, context.response, async () => {});
    }
  }

  /**
   * 运行错误处理器
   */
  private async runErrorHandlers(error: Error, context: MiddlewareContext): Promise<void> {
    for (const handler of this.errorHandlers) {
      await handler(error, context);
    }
  }
}

// ============ 内置中间件 ============

/**
 * 限流中间件
 */
export function rateLimitMiddleware(
  maxRequests: number,
  windowMs: number
): MiddlewareFunction {
  const requests: number[] = [];

  return async (request, response, next) => {
    const now = Date.now();

    // 清理过期请求记录
    while (requests.length > 0 && requests[0] < now - windowMs) {
      requests.shift();
    }

    // 检查是否超过限制
    if (requests.length >= maxRequests) {
      const oldestRequest = requests[0];
      const waitTime = oldestRequest + windowMs - now;

      if (waitTime > 0) {
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }

    requests.push(now);
    await next();
  };
}

/**
 * 重试中间件
 */
export function retryMiddleware(
  maxRetries: number,
  delayMs: number = 1000
): MiddlewareFunction {
  return async (request, response, next) => {
    let lastError: Error | null = null;

    for (let i = 0; i <= maxRetries; i++) {
      try {
        await next();
        return;
      } catch (error) {
        lastError = error as Error;

        if (i < maxRetries) {
          await new Promise(resolve =>
            setTimeout(resolve, delayMs * Math.pow(2, i))
          );
        }
      }
    }

    throw lastError;
  };
}

/**
 * 验证中间件
 */
export function validateMiddleware(
  validator: (request: WebRequest) => { valid: boolean; error?: string }
): MiddlewareFunction {
  return async (request, response, next) => {
    const result = validator(request);

    if (!result.valid) {
      throw new Error(`验证失败: ${result.error || '未知错误'}`);
    }

    await next();
  };
}

/**
 * 缓存中间件
 */
export function cacheMiddleware(
  cache: Map<string, any>,
  ttlMs: number = 5 * 60 * 1000
): MiddlewareFunction {
  return async (request, response, next) => {
    const cacheKey = `${request.intent}:${request.target}`;
    const cached = cache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < ttlMs) {
      // 使用缓存响应
      response = cached.data;
      return;
    }

    await next();

    // 缓存新响应
    if (response && response.success) {
      cache.set(cacheKey, {
        data: response,
        timestamp: Date.now()
      });
    }
  };
}

/**
 * 日志中间件
 */
export function loggingMiddleware(
  logger: (message: string, level: string, meta?: any) => void
): MiddlewareFunction {
  return async (request, response, next) => {
    const startTime = Date.now();

    logger(`开始 ${request.intent}: ${request.target}`, 'info', {
      intent: request.intent,
      target: request.target
    });

    try {
      await next();

      const duration = Date.now() - startTime;
      logger(`完成 ${request.intent}`, 'info', {
        intent: request.intent,
        duration,
        success: response?.success
      });
    } catch (error) {
      const duration = Date.now() - startTime;
      logger(`${request.intent} 失败`, 'error', {
        intent: request.intent,
        duration,
        error: (error as Error).message
      });

      throw error;
    }
  };
}

/**
 * 请求修改中间件
 */
export function modifyRequestMiddleware(
  modifier: (request: WebRequest) => WebRequest
): MiddlewareFunction {
  return async (request, response, next) => {
    Object.assign(request, modifier(request));
    await next();
  };
}

/**
 * 响应修改中间件
 */
export function modifyResponseMiddleware(
  modifier: (response: WebResponse) => WebResponse
): MiddlewareFunction {
  return async (request, response, next) => {
    await next();

    if (response) {
      Object.assign(response, modifier(response));
    }
  };
}

// 导出单例
export const middlewareChain = new MiddlewareChain();
