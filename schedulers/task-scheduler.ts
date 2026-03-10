/**
 * Task Scheduler - 任务调度器
 *
 * 职责：
 * 1. 定时任务管理
 * 2. Cron 表达式解析
 * 3. 变化检测
 * 4. 任务状态持久化
 */

import * as fs from 'fs';
import * as path from 'path';
import { EventEmitter } from 'events';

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

export interface TaskExecution {
  /** 执行 ID */
  id: string;
  /** 任务 ID */
  taskId: string;
  /** 开始时间 */
  startTime: string;
  /** 结束时间 */
  endTime?: string;
  /** 状态 */
  status: 'running' | 'success' | 'error';
  /** 结果 */
  result?: any;
  /** 错误信息 */
  error?: string;
  /** 是否检测到变化 */
  changed?: boolean;
}

export class TaskScheduler extends EventEmitter {
  private tasks: Map<string, ScheduledTask> = new Map();
  private executions: Map<string, TaskExecution[]> = new Map();
  private timers: Map<string, NodeJS.Timeout> = new Map();
  private stateDir: string;

  constructor() {
    super();
    this.stateDir = `${process.env.HOME}/.claude/skills/unified-web-navigator/scheduler-state`;
    this.ensureStateDir();
    this.loadTasks();
  }

  /**
   * 确保状态目录存在
   */
  private ensureStateDir(): void {
    if (!fs.existsSync(this.stateDir)) {
      fs.mkdirSync(this.stateDir, { recursive: true });
    }
  }

  /**
   * 加载已保存的任务
   */
  private loadTasks(): void {
    const tasksFile = path.join(this.stateDir, 'tasks.json');
    if (fs.existsSync(tasksFile)) {
      try {
        const data = JSON.parse(fs.readFileSync(tasksFile, 'utf8'));
        for (const task of data) {
          this.tasks.set(task.id, task);
        }
        console.log(`[TaskScheduler] 已加载 ${this.tasks.size} 个任务`);
      } catch (error) {
        console.error('[TaskScheduler] 加载任务失败:', error);
      }
    }
  }

  /**
   * 保存任务到文件
   */
  private saveTasks(): void {
    const tasksFile = path.join(this.stateDir, 'tasks.json');
    const data = Array.from(this.tasks.values());
    fs.writeFileSync(tasksFile, JSON.stringify(data, null, 2));
  }

  /**
   * 添加定时任务
   */
  addTask(task: ScheduledTask): string {
    const id = task.id || this.generateId();
    task.id = id;

    this.tasks.set(id, task);
    this.saveTasks();

    // 启动定时器
    this.startTaskTimer(task);

    console.log(`[TaskScheduler] 添加任务: ${task.name} (${id})`);
    return id;
  }

  /**
   * 移除任务
   */
  removeTask(taskId: string): boolean {
    // 停止定时器
    const timer = this.timers.get(taskId);
    if (timer) {
      clearInterval(timer);
      this.timers.delete(taskId);
    }

    // 删除任务
    const removed = this.tasks.delete(taskId);
    this.saveTasks();

    console.log(`[TaskScheduler] 移除任务: ${taskId}`);
    return removed;
  }

  /**
   * 暂停任务
   */
  pauseTask(taskId: string): boolean {
    const timer = this.timers.get(taskId);
    if (timer) {
      clearInterval(timer);
      this.timers.delete(taskId);
      console.log(`[TaskScheduler] 暂停任务: ${taskId}`);
      return true;
    }
    return false;
  }

  /**
   * 恢复任务
   */
  resumeTask(taskId: string): boolean {
    const task = this.tasks.get(taskId);
    if (task) {
      this.startTaskTimer(task);
      console.log(`[TaskScheduler] 恢复任务: ${taskId}`);
      return true;
    }
    return false;
  }

  /**
   * 立即执行任务
   */
  async executeNow(taskId: string): Promise<TaskExecution> {
    const task = this.tasks.get(taskId);
    if (!task) {
      throw new Error(`任务不存在: ${taskId}`);
    }

    return this.executeTask(task);
  }

  /**
   * 获取所有任务
   */
  getAllTasks(): ScheduledTask[] {
    return Array.from(this.tasks.values());
  }

  /**
   * 获取任务执行历史
   */
  getExecutionHistory(taskId: string): TaskExecution[] {
    return this.executions.get(taskId) || [];
  }

  /**
   * 启动任务定时器
   */
  private startTaskTimer(task: ScheduledTask): void {
    const interval = this.parseCronInterval(task.cron);

    if (interval <= 0) {
      console.error(`[TaskScheduler] 无效的 cron 表达式: ${task.cron}`);
      return;
    }

    // 立即执行一次
    this.executeTask(task);

    // 设置定时器
    const timer = setInterval(() => {
      this.executeTask(task);
    }, interval);

    this.timers.set(task.id, timer);

    console.log(`[TaskScheduler] 任务 ${task.name} 已启动，执行间隔: ${interval}ms`);
  }

  /**
   * 执行具体任务
   */
  private async executeTask(task: ScheduledTask): Promise<TaskExecution> {
    const execution: TaskExecution = {
      id: this.generateId(),
      taskId: task.id,
      startTime: new Date().toISOString(),
      status: 'running'
    };

    // 保存执行记录
    const history = this.executions.get(task.id) || [];
    history.push(execution);
    this.executions.set(task.id, history);

    this.emit('taskStart', { task, execution });

    try {
      // 根据任务类型执行不同的操作
      const result = await this.runTaskAction(task);
      execution.result = result;
      execution.status = 'success';

      // 变化检测
      if (task.changeDetection?.enabled) {
        execution.changed = await this.detectChange(task, result);
      }

      // 导出数据
      if (task.export?.enabled && execution.status === 'success') {
        await this.exportResult(task, result);
      }

      this.emit('taskSuccess', { task, execution });
    } catch (error: any) {
      execution.error = error.message;
      execution.status = 'error';
      this.emit('taskError', { task, execution, error });
    } finally {
      execution.endTime = new Date().toISOString();
    }

    // 检查最大执行次数
    if (task.maxRuns && history.length >= task.maxRuns) {
      this.removeTask(task.id);
    }

    return execution;
  }

  /**
   * 执行具体任务动作
   */
  private async runTaskAction(task: ScheduledTask): Promise<any> {
    // 这里会调用 smart-router 执行任务
    // 由于不能循环导入，这里返回一个占位符
    // 实际实现时会通过事件或回调机制
    return {
      type: task.type,
      target: task.target,
      timestamp: new Date().toISOString(),
      data: null // 实际数据由 Router 填充
    };
  }

  /**
   * 检测内容变化
   */
  private async detectChange(task: ScheduledTask, result: any): Promise<boolean> {
    const stateFile = path.join(this.stateDir, `state-${task.id}.json`);

    // 提取当前状态
    const currentState = this.extractState(result, task.changeDetection?.field);

    // 读取上一次状态
    let previousState: any = null;
    if (fs.existsSync(stateFile)) {
      previousState = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    }

    // 保存当前状态
    fs.writeFileSync(stateFile, JSON.stringify(currentState, null, 2));

    // 检测变化
    const changed = JSON.stringify(previousState) !== JSON.stringify(currentState);

    if (changed) {
      this.emit('changeDetected', { task, previousState, currentState });
    }

    return changed;
  }

  /**
   * 提取状态
   */
  private extractState(result: any, field?: string): any {
    if (field && result.data) {
      return result.data[field];
    }
    return result.data || result;
  }

  /**
   * 导出结果
   */
  private async exportResult(task: ScheduledTask, result: any): Promise<void> {
    if (!task.export) return;

    const { format, outputPath, fields } = task.export;

    // 实际导出由统一导出器处理
    // 这里只是记录导出配置
    console.log(`[TaskScheduler] 导出任务结果: ${task.name} -> ${outputPath}`);
  }

  /**
   * 解析 Cron 表达式为毫秒间隔
   * 简化版：支持常见的几种格式
   */
  private parseCronInterval(cron: string): number {
    // 预设快捷方式
    const shortcuts: Record<string, number> = {
      '@hourly': 60 * 60 * 1000,
      '@daily': 24 * 60 * 60 * 1000,
      '@weekly': 7 * 24 * 60 * 60 * 1000,
      '@monthly': 30 * 24 * 60 * 60 * 1000
    };

    if (shortcuts[cron]) {
      return shortcuts[cron];
    }

    // 简单解析 */N 格式
    if (cron.startsWith('*/')) {
      const minutes = parseInt(cron.replace('*/', '').replace(' * * * *', ''));
      if (!isNaN(minutes)) {
        return minutes * 60 * 1000;
      }
    }

    // 默认每小时
    console.log(`[TaskScheduler] 无法解析 cron: ${cron}, 使用默认 1 小时间隔`);
    return 60 * 60 * 1000;
  }

  /**
   * 生成唯一 ID
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 清理所有任务
   */
  clearAll(): void {
    for (const [id, timer] of this.timers) {
      clearInterval(timer);
    }
    this.timers.clear();
    this.tasks.clear();
    this.executions.clear();
    this.saveTasks();
  }
}

// 单例导出
export const taskScheduler = new TaskScheduler();
