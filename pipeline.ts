/**
 * Data Pipeline - 数据验证和清洗管道
 *
 * 功能：
 * 1. 数据验证（类型、格式、范围）
 * 2. 数据清洗（去重、格式化、标准化）
 * 3. 数据转换（映射、提取、聚合）
 * 4. 数据质量评分
 * 5. 管道组合
 */

// ============ 验证器 ============

export type Validator<T> = (value: T) => ValidationResult;

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  normalized?: any;
}

export class Validators {
  /**
   * URL 验证
   */
  static url(allowRelative: boolean = false): Validator<string> {
    return (value: string): ValidationResult => {
      const errors: string[] = [];

      if (!value) {
        errors.push('URL 不能为空');
        return { valid: false, errors, warnings: [] };
      }

      try {
        const url = new URL(value);

        if (!['http:', 'https:'].includes(url.protocol) && !allowRelative) {
          errors.push(`不支持的协议: ${url.protocol}`);
        }

        return {
          valid: errors.length === 0,
          errors,
          warnings: [],
          normalized: url.toString().replace(/\/$/, '') // 移除尾部斜杠
        };
      } catch {
        if (allowRelative && value.startsWith('/')) {
          return { valid: true, errors: [], warnings: [], normalized: value };
        }
        return { valid: false, errors: ['无效的 URL'], warnings: [] };
      }
    };
  }

  /**
   * 邮箱验证
   */
  static email(): Validator<string> {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    return (value: string): ValidationResult => {
      if (!value) {
        return { valid: false, errors: ['邮箱不能为空'], warnings: [] };
      }

      const valid = regex.test(value);
      return {
        valid,
        errors: valid ? [] : ['无效的邮箱格式'],
        warnings: [],
        normalized: value.toLowerCase().trim()
      };
    };
  }

  /**
   * 必填验证
   */
  static required(message?: string): Validator<any> {
    return (value: any): ValidationResult => {
      const valid = value !== null && value !== undefined && value !== '';
      return {
        valid,
        errors: valid ? [] : [message || '该字段为必填项'],
        warnings: []
      };
    };
  }

  /**
   * 长度验证
   */
  static length(min?: number, max?: number): Validator<string> {
    return (value: string): ValidationResult => {
      const len = value?.length || 0;
      const errors: string[] = [];
      const warnings: string[] = [];

      if (min !== undefined && len < min) {
        errors.push(`长度不能小于 ${min}`);
      }

      if (max !== undefined && len > max) {
        errors.push(`长度不能大于 ${max}`);
      }

      if (max && len > max * 0.9) {
        warnings.push('长度接近上限');
      }

      return { valid: errors.length === 0, errors, warnings };
    };
  }

  /**
   * 范围验证
   */
  static range(min?: number, max?: number): Validator<number> {
    return (value: number): ValidationResult => {
      const errors: string[] = [];

      if (typeof value !== 'number') {
        errors.push('必须为数字');
        return { valid: false, errors, warnings: [] };
      }

      if (min !== undefined && value < min) {
        errors.push(`不能小于 ${min}`);
      }

      if (max !== undefined && value > max) {
        errors.push(`不能大于 ${max}`);
      }

      return { valid: errors.length === 0, errors, warnings: [] };
    };
  }

  /**
   * 正则验证
   */
  static pattern(regex: RegExp, message: string): Validator<string> {
    return (value: string): ValidationResult => {
      const valid = regex.test(value);
      return {
        valid,
        errors: valid ? [] : [message],
        warnings: []
      };
    };
    }

  /**
   * 组合验证
   */
  static compose<T>(...validators: Validator<T>[]): Validator<T> {
    return (value: T): ValidationResult => {
      const allErrors: string[] = [];
      const allWarnings: string[] = [];
      let normalized = value;

      for (const validator of validators) {
        const result = validator(value);
        allErrors.push(...result.errors);
        allWarnings.push(...result.warnings);

        if (result.normalized !== undefined) {
          normalized = result.normalized;
        }

        if (!result.valid) break;
      }

      return {
        valid: allErrors.length === 0,
        errors: allErrors,
        warnings: allWarnings,
        normalized
      };
    };
  }
}

// ============ 数据清洗器 ============

export class Cleaners {
  /**
   * 去除空白
   */
  static trim(value: string): string {
    return value?.trim() || '';
  }

  /**
   * 压缩空白
   */
  static collapseWhitespace(value: string): string {
    return value?.replace(/\s+/g, ' ').trim() || '';
  }

  /**
   * 移除 HTML 标签
   */
  static stripHtml(value: string): string {
    return value?.replace(/<[^>]+>/g, '') || '';
  }

  /**
   * 移除特殊字符
   */
  static stripSpecialChars(value: string, keep: string = ''): string {
    const pattern = new RegExp(`[^a-zA-Z0-9\\s${keep}]`, 'g');
    return value?.replace(pattern, '') || '';
  }

  /**
   * 标准化换行
   */
  static normalizeNewlines(value: string): string {
    return value?.replace(/\r\n/g, '\n').replace(/\r/g, '\n') || '';
  }

  /**
   * 截断
   */
  static truncate(value: string, maxLength: number, suffix: string = '...'): string {
    if (!value || value.length <= maxLength) return value || '';
    return value.substring(0, maxLength - suffix.length) + suffix;
  }

  /**
   * 移除空值
   */
  static removeEmpty<T extends Record<string, any>>(obj: T): Partial<T> {
    const result: Partial<T> = {};

    for (const [key, value] of Object.entries(obj)) {
      if (value !== null && value !== undefined && value !== '') {
        result[key as keyof T] = value;
      }
    }

    return result;
  }

  /**
   * 深度清洗对象
   */
  static deepClean(obj: any): any {
    if (obj === null || obj === undefined) return undefined;

    if (typeof obj === 'string') {
      return this.collapseWhitespace(obj);
    }

    if (Array.isArray(obj)) {
      return obj
        .map(item => this.deepClean(item))
        .filter(item => item !== undefined);
    }

    if (typeof obj === 'object') {
      const cleaned = this.removeEmpty(obj);
      for (const key of Object.keys(cleaned)) {
        const value = cleaned[key as keyof typeof cleaned];
        if (typeof value === 'object' || Array.isArray(value)) {
          (cleaned as any)[key] = this.deepClean(value);
        }
      }
      return cleaned;
    }

    return obj;
  }
}

// ============ 去重器 ============

export class Deduplicators {
  /**
   * 基于字段去重
   */
  static byField<T extends Record<string, any>>(
    items: T[],
    field: keyof T
  ): T[] {
    const seen = new Set<string>();

    return items.filter(item => {
      const value = String(item[field]);
      if (seen.has(value)) return false;
      seen.add(value);
      return true;
    });
  }

  /**
   * 基于多个字段去重
   */
  static byFields<T extends Record<string, any>>(
    items: T[],
    fields: (keyof T)[]
  ): T[] {
    const seen = new Set<string>();

    return items.filter(item => {
      const key = fields.map(f => String(item[f])).join('|');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  /**
   * 模糊去重（相似度）
   */
  static fuzzy<T extends Record<string, any>>(
    items: T[],
    field: keyof T,
    threshold: number = 0.9
  ): T[] {
    const result: T[] = [];

    for (const item of items) {
      const value = String(item[field]);
      let isDuplicate = false;

      for (const existing of result) {
        const existingValue = String(existing[field]);
        const similarity = this.calculateSimilarity(value, existingValue);

        if (similarity >= threshold) {
          isDuplicate = true;
          break;
        }
      }

      if (!isDuplicate) {
        result.push(item);
      }
    }

    return result;
  }

  /**
   * 计算字符串相似度（简单实现）
   */
  private static calculateSimilarity(a: string, b: string): number {
    const longer = a.length > b.length ? a : b;
    const shorter = a.length > b.length ? b : a;

    if (longer.length === 0) return 1.0;

    const distance = this.levenshteinDistance(longer, shorter);
    return (longer.length - distance) / longer.length;
  }

  /**
   * Levenshtein 距离
   */
  private static levenshteinDistance(a: string, b: string): number {
    const matrix: number[][] = [];

    for (let i = 0; i <= b.length; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= a.length; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= b.length; i++) {
      for (let j = 1; j <= a.length; j++) {
        if (b.charAt(i - 1) === a.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }

    return matrix[b.length][a.length];
  }
}

// ============ 数据管道 ============

export type PipelineStage<T, R> = (input: T) => R;

export class Pipeline<T> {
  private stages: PipelineStage<any, any>[] = [];

  /**
   * 添加阶段
   */
  pipe<R>(stage: PipelineStage<T, R>): Pipeline<R> {
    this.stages.push(stage);
    return this as Pipeline<R>;
  }

  /**
   * 执行管道
   */
  execute(input: T): any {
    return this.stages.reduce((acc, stage) => stage(acc), input);
  }

  /**
   * 异步执行
   */
  async executeAsync(input: T): Promise<any> {
    let result = input;
    for (const stage of this.stages) {
      result = await stage(result);
    }
    return result;
  }
}

// ============ 数据质量评分 ============

export interface QualityScore {
  score: number; // 0-100
  completeness: number;
  accuracy: number;
  consistency: number;
  issues: string[];
}

export class QualityScorer {
  /**
   * 计算数据质量分数
   */
  static score<T extends Record<string, any>>(
    item: T,
    requiredFields: (keyof T)[],
    validators?: Record<keyof T, Validator<any>>
  ): QualityScore {
    const issues: string[] = [];

    // 完整性评分
    let completenessScore = 0;
    for (const field of requiredFields) {
      if (item[field] !== null && item[field] !== undefined && item[field] !== '') {
        completenessScore++;
      } else {
        issues.push(`缺少必填字段: ${String(field)}`);
      }
    }
    const completeness = (completenessScore / requiredFields.length) * 100;

    // 准确性评分
    let accuracyScore = 0;
    let validationCount = 0;

    if (validators) {
      for (const [field, validator] of Object.entries(validators)) {
        const result = validator(item[field as keyof T]);
        validationCount++;
        if (result.valid) {
          accuracyScore++;
        } else {
          issues.push(...result.errors.map(e => `${field}: ${e}`));
        }
      }
    }
    const accuracy = validationCount > 0 ? (accuracyScore / validationCount) * 100 : 100;

    // 一致性评分（简化版：检查类型一致性）
    const consistency = 100; // 可扩展

    // 总分
    const score = Math.round((completeness * 0.4 + accuracy * 0.4 + consistency * 0.2));

    return {
      score,
      completeness: Math.round(completeness),
      accuracy: Math.round(accuracy),
      consistency: Math.round(consistency),
      issues
    };
  }

  /**
   * 批量评分
   */
  static scoreBatch<T extends Record<string, any>>(
    items: T[],
    requiredFields: (keyof T)[],
    validators?: Record<keyof T, Validator<any>>
  ): { items: Array<T & { _quality: QualityScore }>; summary: { avgScore: number; minScore: number; maxScore: number } } {
    const scored = items.map(item => ({
      ...item,
      _quality: this.score(item, requiredFields, validators)
    }));

    const scores = scored.map(i => i._quality.score);

    return {
      items: scored,
      summary: {
        avgScore: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
        minScore: Math.min(...scores),
        maxScore: Math.max(...scores)
      }
    };
  }
}

// ============ 预设管道 ============

export const Pipelines = {
  /**
   * URL 清洗管道
   */
  urlCleaning: () => new Pipeline<string>()
    .pipe(Cleaners.trim)
    .pipe(Cleaners.collapseWhitespace)
    .pipe(url => url.replace(/\/$/, '')),

  /**
   * 文本清洗管道
   */
  textCleaning: () => new Pipeline<string>()
    .pipe(Cleaners.stripHtml)
    .pipe(Cleaners.normalizeNewlines)
    .pipe(Cleaners.collapseWhitespace),

  /**
   * 对象清洗管道
   */
  objectCleaning: <T extends Record<string, any>>() => new Pipeline<T>()
    .pipe(Cleaners.deepClean)
    .pipe(Cleaners.removeEmpty),

  /**
   * 搜索验证管道
   */
  searchValidation: () => new Pipeline<string>()
    .pipe(query => Validators.compose(
      Validators.required('搜索词不能为空'),
      Validators.length(1, 1000)
    )(query))
};

// 导出便捷函数
export const validate = <T>(value: T, ...validators: Validator<T>[]): ValidationResult => {
  return Validators.compose(...validators)(value);
};

export const clean = <T>(value: T, pipeline: Pipeline<T>): any => {
  return pipeline.execute(value);
};
