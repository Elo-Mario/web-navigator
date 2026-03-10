/**
 * Unified Exporter - 统一导出器
 *
 * 职责：
 * 1. 统一入口处理所有导出需求
 * 2. 自动选择导出器
 * 3. 处理导出配置
 */

import { ExportConfig } from '../types';
import { csvExporter } from './csv-exporter';
import { jsonExporter } from './json-exporter';
import { markdownExporter } from './markdown-exporter';

export type ExportFormat = 'csv' | 'json' | 'markdown' | 'xlsx';

export interface UnifiedExportOptions {
  /** 数据 */
  data: any;
  /** 导出格式 */
  format: ExportFormat;
  /** 输出路径 */
  outputPath: string;
  /** 字段定义（CSV/Excel 用） */
  fields?: string[];
  /** 标题（Markdown 用） */
  title?: string;
  /** 额外选项 */
  options?: Record<string, any>;
}

export class UnifiedExporter {
  /**
   * 导出数据
   */
  async export(options: UnifiedExportOptions): Promise<string> {
    const { data, format, outputPath, fields, title, options: extraOptions } = options;

    switch (format) {
      case 'csv':
        return this.exportCSV(data, fields || [], outputPath, extraOptions);

      case 'json':
        return this.exportJSON(data, outputPath, extraOptions);

      case 'markdown':
        return this.exportMarkdown(data, title || '导出内容', outputPath, extraOptions);

      case 'xlsx':
        // Excel 导出需要额外依赖，这里使用 CSV 作为替代
        console.log('[UnifiedExporter] Excel 导出暂用 CSV 格式');
        return this.exportCSV(data, fields || [], outputPath.replace('.xlsx', '.csv'), extraOptions);

      default:
        throw new Error(`不支持的导出格式: ${format}`);
    }
  }

  /**
   * 从 WebResponse 导出
   */
  async exportFromResponse(
    response: any,
    config: ExportConfig
  ): Promise<string> {
    const { format, fields, destination } = config;

    switch (format) {
      case 'csv':
        return csvExporter.exportFromResponse(response, fields, destination);

      case 'json':
        return jsonExporter.exportFromResponse(response, destination);

      case 'markdown':
        return markdownExporter.exportFromResponse(
          response,
          response.metadata?.title || '导出内容',
          destination
        );

      default:
        throw new Error(`不支持的导出格式: ${format}`);
    }
  }

  /**
   * 批量导出
   */
  async exportBatch(
    responses: any[],
    config: ExportConfig
  ): Promise<string> {
    const { format, destination } = config;

    switch (format) {
      case 'csv':
        // CSV 批量导出：合并数据
        const allData = responses.flatMap(r =>
          r.content?.structured || r.content?.data || [{ text: r.content?.text }]
        );
        return csvExporter.export({
          fields: config.fields.map(f => ({ key: f, title: f })),
          data: allData,
          outputPath: destination
        });

      case 'json':
        return jsonExporter.exportBatch(responses, destination);

      case 'markdown':
        return markdownExporter.exportBatch(
          responses,
          '批量导出报告',
          destination
        );

      default:
        throw new Error(`不支持的批量导出格式: ${format}`);
    }
  }

  /**
   * 导出 CSV
   */
  private async exportCSV(
    data: any,
    fields: string[],
    outputPath: string,
    options?: Record<string, any>
  ): Promise<string> {
    const csvFields = fields.map(f => ({
      key: f,
      title: f.charAt(0).toUpperCase() + f.slice(1)
    }));

    const dataArray = Array.isArray(data) ? data : [data];

    return csvExporter.export({
      fields: csvFields,
      data: dataArray,
      outputPath,
      append: options?.append
    });
  }

  /**
   * 导出 JSON
   */
  private async exportJSON(
    data: any,
    outputPath: string,
    options?: Record<string, any>
  ): Promise<string> {
    return jsonExporter.export({
      data,
      outputPath,
      pretty: options?.pretty ?? true,
      jsonl: options?.jsonl,
      append: options?.append
    });
  }

  /**
   * 导出 Markdown
   */
  private async exportMarkdown(
    data: any,
    title: string,
    outputPath: string,
    options?: Record<string, any>
  ): Promise<string> {
    const content = {
      body: typeof data === 'string' ? data : JSON.stringify(data, null, 2),
      data: Array.isArray(data) ? data : undefined
    };

    return markdownExporter.export({
      title,
      content,
      outputPath,
      template: options?.template || 'article',
      toc: options?.toc
    });
  }
}

// 单例导出
export const unifiedExporter = new UnifiedExporter();
