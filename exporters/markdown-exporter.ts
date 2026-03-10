/**
 * Markdown Exporter - Markdown 数据导出器
 *
 * 职责：
 * 1. 将数据导出为 Markdown 文档
 * 2. 生成美观的报告格式
 * 3. 支持多种内容类型（搜索、文章、数据）
 */

import * as fs from 'fs';
import * as path from 'path';

export interface MarkdownExportOptions {
  /** 标题 */
  title: string;
  /** 内容 */
  content: MarkdownContent;
  /** 输出路径 */
  outputPath: string;
  /** 元数据 */
  metadata?: Record<string, string>;
  /** 模板类型 */
  template?: 'article' | 'search' | 'report' | 'list';
  /** 是否包含目录 */
  toc?: boolean;
}

export interface MarkdownContent {
  /** 正文内容 */
  body: string;
  /** 附加数据 */
  data?: any[];
  /** 图片列表 */
  images?: string[];
  /** 链接列表 */
  links?: string[];
}

export class MarkdownExporter {
  /**
   * 导出为 Markdown
   */
  async export(options: MarkdownExportOptions): Promise<string> {
    const {
      title,
      content,
      outputPath,
      metadata = {},
      template = 'article',
      toc = false
    } = options;

    // 确保目录存在
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // 生成 Markdown 内容
    let markdown = '';

    // Frontmatter
    markdown += this.generateFrontmatter(title, metadata);

    // 标题
    markdown += `# ${title}\n\n`;

    // 目录
    if (toc) {
      markdown += this.generateTOC(content);
    }

    // 根据模板生成内容
    switch (template) {
      case 'search':
        markdown += this.generateSearchTemplate(content);
        break;
      case 'report':
        markdown += this.generateReportTemplate(content);
        break;
      case 'list':
        markdown += this.generateListTemplate(content);
        break;
      case 'article':
      default:
        markdown += this.generateArticleTemplate(content);
    }

    // 写入文件
    fs.writeFileSync(outputPath, markdown, 'utf8');

    return outputPath;
  }

  /**
   * 从 WebResponse 导出
   */
  async exportFromResponse(
    response: any,
    title: string,
    outputPath: string,
    options: Partial<Omit<MarkdownExportOptions, 'content' | 'title' | 'outputPath'>> = {}
  ): Promise<string> {
    const content: MarkdownContent = {
      body: response.content?.text || '',
      images: response.content?.images || [],
      links: response.content?.links || [],
      data: response.content?.structured
    };

    const metadata = {
      url: response.metadata?.url || '',
      title: response.metadata?.title || title,
      fetchedAt: response.metadata?.fetchedAt || new Date().toISOString(),
      tools: (response.metadata?.tools || []).join(', '),
      ...options.metadata
    };

    return this.export({
      title,
      content,
      outputPath,
      metadata,
      template: options.template || 'article',
      toc: options.toc
    });
  }

  /**
   * 批量导出
   */
  async exportBatch(
    responses: any[],
    title: string,
    outputPath: string
  ): Promise<string> {
    const sections = responses.map((r, i) => {
      return `## 内容 ${i + 1}\n\n` +
        `- **URL**: ${r.metadata?.url || 'N/A'}\n` +
        `- **获取时间**: ${r.metadata?.fetchedAt || 'N/A'}\n` +
        `- **状态**: ${r.success ? '成功' : '失败'}\n\n` +
        `${r.content?.text || r.error || '无内容'}\n\n` +
        `---\n\n`;
    });

    const content: MarkdownContent = {
      body: sections.join('')
    };

    return this.export({
      title,
      content,
      outputPath,
      template: 'report'
    });
  }

  /**
   * 生成 Frontmatter
   */
  private generateFrontmatter(title: string, metadata: Record<string, string>): string {
    const frontmatter = {
      title,
      createdAt: new Date().toISOString(),
      ...metadata
    };

    return `---\n${Object.entries(frontmatter)
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n')}\n---\n\n`;
  }

  /**
   * 生成目录
   */
  private generateTOC(content: MarkdownContent): string {
    // 从内容中提取标题
    const headers = content.body.match(/^#{1,3}\s+.+$/gm) || [];
    if (headers.length === 0) return '';

    let toc = '## 目录\n\n';
    headers.forEach(header => {
      const level = header.match(/^#+/)?.[0].length || 1;
      const text = header.replace(/^#+\s+/, '');
      const anchor = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
      const indent = '  '.repeat(level - 1);
      toc += `${indent}- [${text}](#${anchor})\n`;
    });

    return toc + '\n';
  }

  /**
   * 文章模板
   */
  private generateArticleTemplate(content: MarkdownContent): string {
    let markdown = '';

    // 正文
    markdown += content.body + '\n\n';

    // 图片
    if (content.images && content.images.length > 0) {
      markdown += '## 图片\n\n';
      content.images.forEach((img, i) => {
        markdown += `![图片 ${i + 1}](${img})\n\n`;
      });
    }

    // 链接
    if (content.links && content.links.length > 0) {
      markdown += '## 相关链接\n\n';
      content.links.forEach(link => {
        markdown += `- [${link}](${link})\n`;
      });
    }

    return markdown;
  }

  /**
   * 搜索模板
   */
  private generateSearchTemplate(content: MarkdownContent): string {
    let markdown = '';

    // 如果有结构化数据
    if (content.data && Array.isArray(content.data)) {
      markdown += '## 搜索结果\n\n';
      content.data.forEach((item: any, i: number) => {
        markdown += `### ${i + 1}. ${item.title || '无标题'}\n\n`;
        markdown += `- **链接**: [${item.url}](${item.url})\n`;
        markdown += `- **来源**: ${item.source || '未知'}\n`;
        if (item.timestamp) {
          markdown += `- **时间**: ${item.timestamp}\n`;
        }
        markdown += `\n${item.snippet || ''}\n\n`;
      });
    } else {
      markdown += content.body;
    }

    return markdown;
  }

  /**
   * 报告模板
   */
  private generateReportTemplate(content: MarkdownContent): string {
    let markdown = '';

    markdown += '## 摘要\n\n';
    markdown += content.body.substring(0, 500) + '...\n\n';

    markdown += '## 详细内容\n\n';
    markdown += content.body + '\n\n';

    if (content.data && Array.isArray(content.data)) {
      markdown += `## 数据统计\n\n`;
      markdown += `- 总条目数: ${content.data.length}\n`;
      markdown += `- 图片数: ${content.images?.length || 0}\n`;
      markdown += `- 链接数: ${content.links?.length || 0}\n\n`;
    }

    return markdown;
  }

  /**
   * 列表模板
   */
  private generateListTemplate(content: MarkdownContent): string {
    if (!content.data || !Array.isArray(content.data)) {
      return content.body;
    }

    return content.data.map((item: any, i: number) => {
      return `${i + 1}. **${item.title || item.name || '无标题'}**\n` +
        `   - ${item.description || item.snippet || item.text || ''}\n`;
    }).join('\n') + '\n';
  }
}

// 单例导出
export const markdownExporter = new MarkdownExporter();
