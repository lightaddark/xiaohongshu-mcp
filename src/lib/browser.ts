/**
 * Playwright 浏览器封装
 * 提供复用浏览器实例的能力
 */

import { chromium, Browser, Page, BrowserContext } from "playwright";
import { getConfig } from "./config.js";

let browser: Browser | null = null;

/**
 * 解析 Cookie 字符串为 Playwright 格式
 */
function parseCookies(cookieString: string): Array<{
  name: string;
  value: string;
  domain: string;
  path: string;
}> {
  const cookies: Array<{name: string; value: string; domain: string; path: string}> = [];
  
  cookieString.split(";").forEach(cookie => {
    const trimmed = cookie.trim();
    if (!trimmed) return;
    
    const equalIndex = trimmed.indexOf("=");
    if (equalIndex === -1) return;
    
    const name = trimmed.substring(0, equalIndex).trim();
    const value = trimmed.substring(equalIndex + 1).trim();
    
    if (name && value) {
      cookies.push({
        name,
        value,
        domain: ".xiaohongshu.com",
        path: "/"
      });
    }
  });
  
  return cookies;
}

/**
 * 获取或创建浏览器实例
 */
export async function getBrowser(): Promise<Browser> {
  if (!browser) {
    const config = getConfig();
    
    const launchOptions: Parameters<typeof chromium.launch>[0] = {
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-blink-features=AutomationControlled",
      ],
    };
    
    // 配置代理
    if (config.proxy) {
      launchOptions.proxy = { server: config.proxy };
    }
    
    browser = await chromium.launch(launchOptions);
  }
  return browser;
}

/**
 * Cookie 类型
 */
export type CookieType = 'creator' | 'mainSite';

/**
 * 创建新页面（支持 Cookie）
 * @param cookieType Cookie 类型：'creator' 创作者中心，'mainSite' 主站
 */
export async function newPage(cookieType: CookieType = 'creator'): Promise<Page> {
  const b = await getBrowser();
  const config = getConfig();
  
  const contextOptions: Parameters<typeof b.newContext>[0] = {
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    viewport: { width: 1920, height: 1080 },
    // 添加更多浏览器指纹伪装
    locale: "zh-CN",
    timezoneId: "Asia/Shanghai",
  };
  
  const context = await b.newContext(contextOptions);
  
  // 根据 Cookie 类型选择对应的 Cookie
  let cookieString = "";
  if (cookieType === 'creator') {
    cookieString = config.creatorCookies || config.cookies || "";
  } else {
    cookieString = config.mainSiteCookies || "";
  }
  
  // 添加 Cookie
  if (cookieString) {
    const cookies = parseCookies(cookieString);
    if (cookies.length > 0) {
      await context.addCookies(cookies);
      console.error(`已加载 ${cookies.length} 个 Cookie (${cookieType})`);
    }
  }
  
  // 设置额外的请求头
  await context.setExtraHTTPHeaders({
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    "sec-ch-ua": '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"Windows"',
  });
  
  return context.newPage();
}

/**
 * 关闭浏览器
 */
export async function closeBrowser(): Promise<void> {
  if (browser) {
    await browser.close();
    browser = null;
  }
}

/**
 * 小红书 URL 工具函数
 */
export const XHS_URLS = {
  search: (keyword: string) =>
    `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(keyword)}`,
  note: (noteId: string) => `https://www.xiaohongshu.com/explore/${noteId}`,
  user: (userId: string) => `https://www.xiaohongshu.com/user/profile/${userId}`,
  hot: "https://www.xiaohongshu.com/explore",
};

/**
 * 随机延迟，防止风控
 */
export async function randomDelay(minMs = 1000, maxMs = 3000): Promise<void> {
  const delay = Math.random() * (maxMs - minMs) + minMs;
  await new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * 从 URL 提取笔记 ID
 */
export function extractNoteId(urlOrId: string): string {
  // 如果是完整 URL，提取 ID
  const match = urlOrId.match(/explore\/([a-zA-Z0-9]+)/);
  if (match) return match[1];
  // 否则直接返回
  return urlOrId;
}

/**
 * 从 URL 提取用户 ID
 */
export function extractUserId(urlOrId: string): string {
  const match = urlOrId.match(/profile\/([a-zA-Z0-9]+)/);
  if (match) return match[1];
  return urlOrId;
}