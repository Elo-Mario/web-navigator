/**
 * Unified Web Navigator - Type Definitions
 */

// ============ 基础类型 ============

export interface WebRequest {
  /** 任务意图 */
  intent: 'search' | 'fetch' | 'interact' | 'monitor' | 'batch';
  /** 目标（URL、搜索词等） */
  target: string;
  /** 额外参数 */
  params: RequestParams;
}

export interface RequestParams {
  /** 搜索选项 */
  searchOptions?: SearchOptions;
  /** 抓取选项 */
  fetchOptions?: FetchOptions;
  /** 浏览器选项 */
  browserOptions?: BrowserOptions;
  /** 深度级别 */
  depth?: 'quick' | 'normal' | 'deep';
  /** 输出格式 */
  format?: 'text' | 'json' | 'markdown' | 'csv';
  /** 是否需要登录 */
  auth?: boolean;
  /** 自定义动作序列 */
  actions?: BrowserAction[];
  /** 定时配置 */
  schedule?: ScheduleConfig;
}

export interface WebResponse {
  /** 是否成功 */
  success: boolean;
  /** 内容 */
  content: ContentData;
  /** 元数据 */
  metadata: ResponseMetadata;
  /** 执行日志 */
  logs: ActionLog[];
  /** 错误信息 */
  error?: string;
}

export interface ContentData {
  /** 文本内容 */
  text: string;
  /** HTML 内容 */
  html?: string;
  /** Markdown 内容 */
  markdown?: string;
  /** 图片列表 */
  images?: string[];
  /** 链接列表 */
  links?: string[];
  /** 结构化数据 */
  structured?: any;
}

export interface ResponseMetadata {
  /** 原始 URL */
  url?: string;
  /** 页面标题 */
  title?: string;
  /** 作者 */
  author?: string;
  /** 发布时间 */
  publishedAt?: string;
  /** 获取时间 */
  fetchedAt: string;
  /** 使用的工具链 */
  tools: string[];
}

// ============ 搜索类型 ============

export interface SearchOptions {
  /** 结果数量 */
  limit?: number;
  /** 时间范围 */
  timeRange?: 'day' | 'week' | 'month' | 'year' | 'all';
  /** 搜索区域 */
  region?: string;
  /** 安全搜索 */
  safeSearch?: boolean;
}

export interface SearchResult {
  /** 标题 */
  title: string;
  /** URL */
  url: string;
  /** 摘要 */
  snippet: string;
  /** 来源 */
  source: string;
  /** 时间戳 */
  timestamp?: string;
}

// ============ 抓取类型 ============

export interface FetchOptions {
  /** 请求头 */
  headers?: Record<string, string>;
  /** 超时时间 */
  timeout?: number;
  /** 重试次数 */
  retries?: number;
  /** 是否解析图片 */
  parseImages?: boolean;
  /** 是否解析链接 */
  parseLinks?: boolean;
}

export interface FetchResult {
  /** 是否成功 */
  success: boolean;
  /** URL */
  url: string;
  /** 内容 */
  content: WebContent | null;
  /** 元数据 */
  metadata: any;
  /** 错误信息 */
  error?: string;
}

export interface WebContent {
  /** 文本 */
  text: string;
  /** HTML */
  html: string | null;
  /** Markdown */
  markdown: string | null;
}

// ============ 浏览器类型 ============

export interface BrowserOptions {
  /** 是否无头模式 */
  headless?: boolean;
  /** 是否等待页面加载 */
  waitForLoad?: boolean;
  /** 加载超时 */
  loadTimeout?: number;
  /** 窗口宽度 */
  viewportWidth?: number;
  /** 窗口高度 */
  viewportHeight?: number;
  /** 用户代理 */
  userAgent?: string;
}

export interface BrowserAction {
  /** 动作类型 */
  type: 'click' | 'fill' | 'scroll' | 'wait' | 'screenshot' | 'eval';
  /** 目标元素 */
  target?: string;
  /** 值（如填写内容） */
  value?: string;
  /** 额外参数 */
  params?: Record<string, any>;
}

export interface BrowserResult {
  /** 是否成功 */
  success: boolean;
  /** URL */
  url: string;
  /** 页面内容 */
  content?: string;
  /** 执行的动作 */
  actions: BrowserAction[];
  /** 错误信息 */
  error?: string;
}

// ============ 定时任务类型 ============

export interface ScheduledTask {
  /** 任务 ID */
  id: string;
  /** 任务名称 */
  name: string;
  /** Cron 表达式 */
  cron: string;
  /** 时区 */
  timezone?: string;
  /** 任务类型 */
  type: 'monitor' | 'scrape' | 'search';
  /** 目标 */
  target: string;
  /** 参数 */
  params?: Record<string, any>;
  /** 最大执行次数 */
  maxRuns?: number;
  /** 变化检测配置 */
  changeDetection?: {
    enabled: boolean;
    field?: string;
    onChange: 'notify' | 'save' | 'callback';
    callbackUrl?: string;
  };
  /** 导出配置 */
  export?: {
    enabled: boolean;
    format: 'csv' | 'json' | 'markdown';
    outputPath: string;
    fields?: string[];
  };
}

export interface ScheduleConfig {
  /** Cron 表达式 */
  cron: string;
  /** 时区 */
  timezone?: string;
  /** 最大执行次数 */
  maxRuns?: number;
  /** 变化检测 */
  detectChange?: boolean;
  /** 变化时回调 */
  onChange?: 'notify' | 'save' | 'callback';
  /** 回调地址 */
  callbackUrl?: string;
}

// ============ 导出类型 ============

export interface ExportConfig {
  /** 格式 */
  format: 'csv' | 'json' | 'markdown' | 'xlsx';
  /** 字段 */
  fields: string[];
  /** 输出路径 */
  destination: string;
  /** 是否追加 */
  append?: boolean;
}

// ============ 日志类型 ============

export interface ActionLog {
  /** 时间戳 */
  timestamp: string;
  /** 工具 */
  tool: string;
  /** 动作 */
  action: string;
  /** 状态 */
  status: 'success' | 'error' | 'retry';
  /** 详情 */
  details?: any;
}

// ============ 批量任务类型 ============

export interface BatchTask {
  /** 任务 ID */
  id: string;
  /** 请求 */
  request: WebRequest;
  /** 优先级 */
  priority?: number;
}

export interface BatchResult {
  /** 任务 ID */
  id: string;
  /** 结果 */
  result: WebResponse;
  /** 耗时 */
  duration: number;
}
