/**
 * CSV Exporter - CSV 数据导出器
 *
 * 职责：
 * 1. 将数据导出为 CSV 格式
 * 2. 处理字段映射和格式化
 * 3. 支持追加模式
 */

import * as fs from 'fs';
import * as path from 'path';

export interface CSVExportOptions {
  /** 字段定义 */
  fields: CSVField[];
  /** 数据 */
  data: any[];
  /** 输出路径 */
  outputPath: string;
  /** 是否追加 */
  append?: boolean;
  /** 编码 */
  encoding?: BufferEncoding;
  /** BOM (用于 Excel 中文显示) */
  withBOM?: boolean;
}

export interface CSVField {
  /** 字段键 */
  key: string;
  /** 字段标题 */
  title: string;
  /** 转换函数 */
  transform?: (value: any, row: any) => string;
  /** 默认值 */
  defaultValue?: string;
}

export class CSVExporter {
  /**
   * 导出数据到 CSV
   */
  async export(options: CSVExportOptions): Promise<string> {
    const {
      fields,
      data,
      outputPath,
      append = false,
      encoding = 'utf8',
      withBOM = true
    } = options;

    // 确保目录存在
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // 构建 CSV 内容
    let csvContent = '';

    // 如果不是追加模式，添加表头
    if (!append || !fs.existsSync(outputPath)) {
      const headers = fields.map(f => this.escapeCSV(f.title)).join(',');
      csvContent += headers + '\n';
    }

    // 添加数据行
    for (const row of data) {
      const values = fields.map(field => {
        const value = row[field.key];
        const processed = field.transform
          ? field.transform(value, row)
          : (value ?? field.defaultValue ?? '');
        return this.escapeCSV(String(processed));
      });
      csvContent += values.join(',') + '\n';
    }

    // 写入文件
    const flag = append ? 'a' : 'w';
    if (withBOM && !append) {
      // 添加 UTF-8 BOM
      const bom = Buffer.from([0xEF, 0xBB, 0xBF]);
      fs.writeFileSync(outputPath, bom);
      fs.writeFileSync(outputPath, csvContent, { flag: 'a', encoding });
    } else {
      fs.writeFileSync(outputPath, csvContent, { flag, encoding });
    }

    return outputPath;
  }

  /**
   * 从 WebResponse 导出
   */
  async exportFromResponse(
    response: any,
    fields: string[],
    outputPath: string
  ): Promise<string> {
    const csvFields: CSVField[] = fields.map(field => ({
      key: field,
      title: field.charAt(0).toUpperCase() + field.slice(1)
    }));

    // 提取数据
    const data = this.extractDataFromResponse(response);

    return this.export({
      fields: csvFields,
      data,
      outputPath
    });
  }

  /**
   * 转义 CSV 字段
   */
  private escapeCSV(value: string): string {
    // 如果包含逗号、引号或换行，需要包裹在引号中
    if (/[",\n\r]/.test(value)) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }

  /**
   * 从响应中提取数据
   */
  private extractDataFromResponse(response: any): any[] {
    // 如果 content.structured 是数组
    if (response.content?.structured && Array.isArray(response.content.structured)) {
      return response.content.structured;
    }

    // 如果是搜索结果的数组
    if (response.content?.data && Array.isArray(response.content.data)) {
      return response.content.data;
    }

    // 单条数据
    return [{
      text: response.content?.text,
      url: response.metadata?.url,
      title: response.metadata?.title,
      fetchedAt: response.metadata?.fetchedAt
    }];
  }
}

// 单例导出
export const csvExporter = new CSVExporter();
