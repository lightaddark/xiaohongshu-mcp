/**
 * 配置工具
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { saveConfig, getConfig } from "../lib/config.js";

export function registerConfigTool(server: McpServer) {
  // 设置创作者中心 Cookie
  server.registerTool(
    "xhs_set_creator_cookie",
    {
      description: "设置小红书创作者中心 Cookie（用于发布笔记、管理内容等）",
      inputSchema: {
        cookies: z.string().describe("创作者中心 Cookie 字符串，从 creator.xiaohongshu.com 获取"),
      },
    },
    async ({ cookies }) => {
      try {
        saveConfig({ creatorCookies: cookies });
        return {
          content: [
            {
              type: "text",
              text: "✅ 创作者中心 Cookie 已保存！\n\n获取方法：\n1. 访问 https://creator.xiaohongshu.com 并登录\n2. 打开开发者工具 (F12)\n3. 切换到 Network 标签\n4. 刷新页面\n5. 找到任意请求，复制 Cookie 请求头的值",
            },
          ],
        };
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        return {
          content: [{ type: "text", text: `设置 Cookie 失败: ${errorMsg}` }],
        };
      }
    }
  );

  // 设置主站 Cookie
  server.registerTool(
    "xhs_set_main_site_cookie",
    {
      description: "设置小红书主站 Cookie（用于查看个人主页、修改个人信息等）",
      inputSchema: {
        cookies: z.string().describe("主站 Cookie 字符串，从 www.xiaohongshu.com 获取"),
      },
    },
    async ({ cookies }) => {
      try {
        saveConfig({ mainSiteCookies: cookies });
        return {
          content: [
            {
              type: "text",
              text: "✅ 主站 Cookie 已保存！\n\n获取方法：\n1. 访问 https://www.xiaohongshu.com 并登录\n2. 打开开发者工具 (F12)\n3. 切换到 Network 标签\n4. 刷新页面\n5. 找到任意请求，复制 Cookie 请求头的值",
            },
          ],
        };
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        return {
          content: [{ type: "text", text: `设置 Cookie 失败: ${errorMsg}` }],
        };
      }
    }
  );

  // 设置 Cookie（向后兼容，自动设为创作者中心 Cookie）
  server.registerTool(
    "xhs_set_cookie",
    {
      description: "设置小红书登录 Cookie（从浏览器复制 Cookie 字符串）- 默认设为创作者中心 Cookie",
      inputSchema: {
        cookies: z.string().describe("Cookie 字符串，格式如: a=1; b=2; c=3"),
      },
    },
    async ({ cookies }) => {
      try {
        saveConfig({ creatorCookies: cookies });
        return {
          content: [
            {
              type: "text",
              text: "✅ Cookie 已保存（创作者中心）！配置文件位于 ~/.xhs-mcp-config.json\n\n获取 Cookie 方法：\n1. 在浏览器中登录小红书\n2. 打开开发者工具 (F12)\n3. 切换到 Network 标签\n4. 刷新页面\n5. 找到任意请求，复制 Cookie 请求头的值",
            },
          ],
        };
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        return {
          content: [{ type: "text", text: `设置 Cookie 失败: ${errorMsg}` }],
        };
      }
    }
  );

  // 设置代理
  server.registerTool(
    "xhs_set_proxy",
    {
      description: "设置代理服务器（解决 IP 风控问题）",
      inputSchema: {
        proxy: z.string().describe("代理地址，如: http://127.0.0.1:7890 或 socks5://127.0.0.1:1080"),
      },
    },
    async ({ proxy }) => {
      try {
        saveConfig({ proxy });
        return {
          content: [
            {
              type: "text",
              text: `✅ 代理已设置为: ${proxy}\n\n常见代理格式：\n- HTTP: http://127.0.0.1:7890\n- SOCKS5: socks5://127.0.0.1:1080\n- 带认证: http://user:pass@proxy.example.com:8080`,
            },
          ],
        };
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        return {
          content: [{ type: "text", text: `设置代理失败: ${errorMsg}` }],
        };
      }
    }
  );

  // 查看配置
  server.registerTool(
    "xhs_get_config",
    {
      description: "查看当前配置信息",
      inputSchema: {},
    },
    async () => {
      const config = getConfig();
      
      const creatorCookiesStatus = config.creatorCookies
        ? `已设置 (${config.creatorCookies.length} 字符)`
        : "未设置";
      
      const mainSiteCookiesStatus = config.mainSiteCookies
        ? `已设置 (${config.mainSiteCookies.length} 字符)`
        : "未设置";
      
      return {
        content: [
          {
            type: "text",
            text: `📋 当前配置:\n\n- 创作者中心 Cookie: ${creatorCookiesStatus}\n- 主站 Cookie: ${mainSiteCookiesStatus}\n- 代理: ${config.proxy || "未设置"}\n- 超时: ${config.timeout || 30000}ms`,
          },
        ],
      };
    }
  );
}