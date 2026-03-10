/**
 * Social Media Templates - 社交媒体专用模板
 *
 * 职责：
 * 1. 小红书采集流程
 * 2. 微博采集流程
 * 3. Twitter/X 采集流程
 * 4. 通用社交媒体操作流程
 */

import { WebRequest, WebResponse, BrowserAction } from '../types';

export interface SocialMediaProfile {
  platform: string;
  username: string;
  displayName?: string;
  bio?: string;
  followers?: number;
  following?: number;
  posts?: number;
  avatar?: string;
}

export interface SocialMediaPost {
  id: string;
  platform: string;
  author: string;
  content: string;
  images: string[];
  videos: string[];
  likes: number;
  comments: number;
  shares: number;
  timestamp: string;
  url: string;
  tags?: string[];
}

export class SocialMediaTemplates {
  /**
   * 小红书用户笔记采集
   * @param username 用户名或用户主页 URL
   * @param limit 采集数量限制
   * @returns 采集请求配置
   */
  static xiaohongshuUserNotes(
    username: string,
    limit: number = 10
  ): WebRequest {
    // 提取用户名
    const userId = username.includes('xiaohongshu.com')
      ? this.extractXHSUserId(username)
      : username;

    const url = `https://www.xiaohongshu.com/user/profile/${userId}`;

    return {
      intent: 'interact',
      target: url,
      params: {
        browserOptions: {
          headless: false, // 小红书需要可视化
          waitForLoad: true,
          loadTimeout: 5000
        },
        actions: [
          // 等待页面加载
          { type: 'wait', params: { ms: 3000 } },
          // 滚动加载更多
          { type: 'scroll', params: { direction: 'down', distance: 3000 } },
          { type: 'wait', params: { ms: 2000 } },
          // 提取数据
          {
            type: 'eval',
            value: this.getXHSScrapeScript(limit)
          }
        ]
      }
    };
  }

  /**
   * 小红书笔记详情采集
   * @param noteUrl 笔记 URL
   * @returns 采集请求配置
   */
  static xiaohongshuNoteDetail(noteUrl: string): WebRequest {
    return {
      intent: 'interact',
      target: noteUrl,
      params: {
        browserOptions: {
          headless: false,
          waitForLoad: true,
          loadTimeout: 5000
        },
        actions: [
          { type: 'wait', params: { ms: 3000 } },
          {
            type: 'eval',
            value: this.getXHSNoteDetailScript()
          }
        ]
      }
    };
  }

  /**
   * 微博用户微博采集
   * @param username 用户名或 UID
   * @param limit 采集数量
   * @returns 采集请求配置
   */
  static weiboUserPosts(
    username: string,
    limit: number = 10
  ): WebRequest {
    // 如果是 UID，直接构造 URL
    const url = username.match(/^\d+$/)
      ? `https://weibo.com/u/${username}`
      : `https://weibo.com/${username}`;

    return {
      intent: 'interact',
      target: url,
      params: {
        browserOptions: {
          headless: false,
          waitForLoad: true,
          loadTimeout: 5000
        },
        actions: [
          { type: 'wait', params: { ms: 5000 } }, // 微博加载较慢
          // 滚动加载
          { type: 'scroll', params: { direction: 'down', distance: 2000 } },
          { type: 'wait', params: { ms: 2000 } },
          { type: 'scroll', params: { direction: 'down', distance: 2000 } },
          {
            type: 'eval',
            value: this.getWeiboScrapeScript(limit)
          }
        ]
      }
    };
  }

  /**
   * Twitter/X 用户推文采集
   * @param username Twitter 用户名
   * @param limit 采集数量
   * @returns 采集请求配置
   */
  static twitterUserTweets(
    username: string,
    limit: number = 20
  ): WebRequest {
    const cleanUsername = username.replace('@', '');
    const url = `https://x.com/${cleanUsername}`;

    return {
      intent: 'interact',
      target: url,
      params: {
        browserOptions: {
          headless: false,
          waitForLoad: true,
          loadTimeout: 5000
        },
        actions: [
          { type: 'wait', params: { ms: 5000 } }, // Twitter 需要更多时间
          // 多次滚动
          { type: 'scroll', params: { direction: 'down', distance: 3000 } },
          { type: 'wait', params: { ms: 2000 } },
          { type: 'scroll', params: { direction: 'down', distance: 3000 } },
          { type: 'wait', params: { ms: 2000 } },
          { type: 'scroll', params: { direction: 'down', distance: 3000 } },
          {
            type: 'eval',
            value: this.getTwitterScrapeScript(limit)
          }
        ]
      }
    };
  }

  /**
   * 通用社交媒体搜索
   * @param platform 平台名称
   * @param keyword 搜索关键词
   * @returns 采集请求配置
   */
  static socialSearch(
    platform: 'xiaohongshu' | 'weibo' | 'twitter',
    keyword: string
  ): WebRequest {
    const searchUrls: Record<string, string> = {
      xiaohongshu: `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(keyword)}`,
      weibo: `https://s.weibo.com/weibo?q=${encodeURIComponent(keyword)}`,
      twitter: `https://x.com/search?q=${encodeURIComponent(keyword)}`
    };

    return {
      intent: 'interact',
      target: searchUrls[platform],
      params: {
        browserOptions: {
          headless: false,
          waitForLoad: true,
          loadTimeout: 5000
        },
        actions: [
          { type: 'wait', params: { ms: 5000 } },
          { type: 'scroll', params: { direction: 'down', distance: 3000 } },
          { type: 'wait', params: { ms: 2000 } },
          {
            type: 'eval',
            value: this.getGenericScrapeScript(platform)
          }
        ]
      }
    };
  }

  // ============ 小红书专用脚本 ============

  private static getXHSScrapeScript(limit: number): string {
    return `
      (function() {
        const notes = [];
        const items = document.querySelectorAll('.note-item');

        items.forEach((item, index) => {
          if (index >= ${limit}) return;

          const titleEl = item.querySelector('.title');
          const imgEl = item.querySelector('img');
          const likeEl = item.querySelector('.like-count');
          const linkEl = item.querySelector('a');

          notes.push({
            id: linkEl ? linkEl.href.match(/\\/note\\/([\\w-]+)/)?.[1] : null,
            title: titleEl ? titleEl.textContent.trim() : '',
            coverImage: imgEl ? imgEl.src : null,
            likes: likeEl ? parseInt(likeEl.textContent.replace(/[^\\d]/g, '')) || 0 : 0,
            url: linkEl ? linkEl.href : ''
          });
        });

        return JSON.stringify({
          userInfo: {
            name: document.querySelector('.user-name')?.textContent?.trim() || '',
            avatar: document.querySelector('.avatar img')?.src || ''
          },
          notes: notes
        });
      })()
    `.replace(/\s+/g, ' ');
  }

  private static getXHSNoteDetailScript(): string {
    return `
      (function() {
        const title = document.querySelector('.title')?.textContent?.trim() || '';
        const content = document.querySelector('.content')?.textContent?.trim() || '';
        const images = Array.from(document.querySelectorAll('.note-content img'))
          .map(img => img.src)
          .filter(src => src && !src.includes('avatar'));

        return JSON.stringify({
          title,
          content,
          images,
          likes: document.querySelector('.like-count')?.textContent?.trim() || '0',
          collects: document.querySelector('.collect-count')?.textContent?.trim() || '0',
          comments: document.querySelector('.comment-count')?.textContent?.trim() || '0',
          author: document.querySelector('.author-name')?.textContent?.trim() || ''
        });
      })()
    `.replace(/\s+/g, ' ');
  }

  private static extractXHSUserId(url: string): string {
    const match = url.match(/\/user\/profile\/([\w-]+)/);
    return match ? match[1] : url;
  }

  // ============ 微博专用脚本 ============

  private static getWeiboScrapeScript(limit: number): string {
    return `
      (function() {
        const posts = [];
        const items = document.querySelectorAll('[action-type="feed_list_item"]');

        items.forEach((item, index) => {
          if (index >= ${limit}) return;

          const contentEl = item.querySelector('.WB_text');
          const timeEl = item.querySelector('.WB_from');
          const imgEls = item.querySelectorAll('.media_box img');

          posts.push({
            id: item.getAttribute('mid'),
            content: contentEl ? contentEl.textContent.trim() : '',
            time: timeEl ? timeEl.textContent.trim() : '',
            images: Array.from(imgEls).map(img => img.src),
            likes: item.querySelector('[action-type="feed_list_like"]')?.textContent?.trim() || '0'
          });
        });

        return JSON.stringify({ posts });
      })()
    `.replace(/\s+/g, ' ');
  }

  // ============ Twitter 专用脚本 ============

  private static getTwitterScrapeScript(limit: number): string {
    return `
      (function() {
        const tweets = [];
        const articles = document.querySelectorAll('article');

        articles.forEach((article, index) => {
          if (index >= ${limit}) return;

          const textEl = article.querySelector('[data-testid="tweetText"]');
          const timeEl = article.querySelector('time');
          const likeEl = article.querySelector('[data-testid="like"]');
          const imgEls = article.querySelectorAll('img');

          tweets.push({
            id: article.getAttribute('data-tweet-id'),
            content: textEl ? textEl.textContent.trim() : '',
            timestamp: timeEl ? timeEl.getAttribute('datetime') : '',
            likes: likeEl ? likeEl.textContent : '0',
            images: Array.from(imgEls)
              .map(img => img.src)
              .filter(src => !src.includes('profile') && !src.includes('emoji'))
          });
        });

        return JSON.stringify({ tweets });
      })()
    `.replace(/\s+/g, ' ');
  }

  // ============ 通用脚本 ============

  private static getGenericScrapeScript(platform: string): string {
    const scripts: Record<string, string> = {
      xiaohongshu: this.getXHSScrapeScript(10),
      weibo: this.getWeiboScrapeScript(10),
      twitter: this.getTwitterScrapeScript(10)
    };

    return scripts[platform];
  }
}

// 导出便捷函数
export const SocialMedia = {
  xiaohongshu: {
    user: (username: string, limit?: number) =>
      SocialMediaTemplates.xiaohongshuUserNotes(username, limit),
    note: (url: string) =>
      SocialMediaTemplates.xiaohongshuNoteDetail(url),
    search: (keyword: string) =>
      SocialMediaTemplates.socialSearch('xiaohongshu', keyword)
  },
  weibo: {
    user: (username: string, limit?: number) =>
      SocialMediaTemplates.weiboUserPosts(username, limit),
    search: (keyword: string) =>
      SocialMediaTemplates.socialSearch('weibo', keyword)
  },
  twitter: {
    user: (username: string, limit?: number) =>
      SocialMediaTemplates.twitterUserTweets(username, limit),
    search: (keyword: string) =>
      SocialMediaTemplates.socialSearch('twitter', keyword)
  }
};
