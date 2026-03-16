/**
 * 配置管理
 */

import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";

interface Config {
  /** @deprecated 使用 creatorCookies 代替 */
  cookies?: string;
  /** 小红书创作者中心 Cookie */
  creatorCookies?: string;
  /** 小红书主站 Cookie */
  mainSiteCookies?: string;
  /** 代理服务器地址 */
  proxy?: string;
  /** 请求超时时间（毫秒） */
  timeout?: number;
}

const configPath = join(process.env.HOME || "/root", ".xhs-mcp-config.json");

let config: Config = {};

export function loadConfig(): Config {
  try {
    if (existsSync(configPath)) {
      const content = readFileSync(configPath, "utf-8");
      config = JSON.parse(content);
      
      // 向后兼容：旧的 cookies 字段自动迁移到 creatorCookies
      if (config.cookies && !config.creatorCookies) {
        config.creatorCookies = config.cookies;
      }
    }
  } catch (e) {
    console.error("加载配置失败:", e);
  }
  return config;
}

export function saveConfig(newConfig: Config): void {
  config = { ...config, ...newConfig };
  writeFileSync(configPath, JSON.stringify(config, null, 2));
}

export function getConfig(): Config {
  return config;
}

// 启动时加载配置
loadConfig();