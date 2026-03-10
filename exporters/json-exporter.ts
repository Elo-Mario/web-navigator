/**
 * JSON Exporter - JSON 数据导出器
 *
 * 职责：
 * 1. 将数据导出为 JSON 格式
 * 2. 支持格式化输出
 * 3. 支持 JSON Lines 格式（用于大数据）
 */

import * as fs from 'fs';
import * as path from 'path';

export interface JSONExportOptions {
  /** 数据 */
  data: any;
  /** 输出路径 */
  outputPath: string;
  /** 是否格式化 */
  pretty?: boolean;
  /** 使用 JSON Lines 格式 */
  jsonl?: boolean;
  /** 编码 */
  encoding?: BufferEncoding;
  /** 追加模式 */
  append?: boolean;
}

export class JSONExporter {
  /**
   * 导出数据到 JSON
   */
  async export(options: JSONExportOptions): Promise<string> {
    const {
      data,
      outputPath,
      pretty = true,
      jsonl = false,
      encoding = 'utf8',
      append = false
    } = options;

    // 确保目录存在
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    let content: string;

    if (jsonl) {
      // JSON Lines 格式：每行一个 JSON 对象
      const lines = Array.isArray(data)
        ? data.map(item => JSON.stringify(item))
        : [JSON.stringify(data)];
      content = lines.join('\n') + '\n';
    } else {
      // 标准 JSON 格式
      content = pretty
        ? JSON.stringify(data, null, 2)
        : JSON.stringify(data);
    }

    // 写入文件
    const flag = append ? 'a' : 'w';
    fs.writeFileSync(outputPath, content, { flag, encoding });

    return outputPath;
  }

  /**
   * 从 WebResponse 导出
   */
  async exportFromResponse(
    response: any,
    outputPath: string,
    options: Omit<JSONExportOptions, 'data' | 'outputPath'> = {}
  ): Promise<string> {
    const data = {
      metadata: response.metadata,
      content: response.content,
      logs: response.logs,
      exportedAt: new Date().toISOString()
    };

    return this.export({
      data,
      outputPath,
      ...options
    });
  }

  /**
   * 批量导出多个响应
   */
  async exportBatch(
    responses: any[],
    outputPath: string,
    options: Omit<JSONExportOptions, 'data' | 'outputPath'> = {}
  ): Promise<string> {
    const data = responses.map(r => ({
      metadata: r.metadata,
      content: r.content,
      success: r.success,
      error: r.error
    }));

    return this.export({
      data,
      outputPath,
      ...options
    });
  }

  /**
   * 读取 JSON 文件
   */
  async read(filePath: string): Promise<any> {
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
  }

  /**
   * 读取 JSON Lines 文件
   */
  async readJsonl(filePath: string): Promise<any[]> {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n').filter(line => line.trim());
    return lines.map(line => JSON.parse(line));
  }
}

// 单例导出
export const jsonExporter = new JSONExporter();
