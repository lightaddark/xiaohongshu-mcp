/**
 * 小红书热门话题工具
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { newPage, XHS_URLS, randomDelay } from "../lib/browser.js";

export function registerHotTopicsTool(server: McpServer) {
  server.registerTool(
    "xhs_hot_topics",
    {
      description: "获取小红书热门话题/趋势榜",
      inputSchema: {
        limit: z
          .number()
          .optional()
          .default(10)
          .describe("返回数量，默认10，最大30"),
      },
    },
    async ({ limit = 10 }) => {
      try {
        const page = await newPage();
        const url = XHS_URLS.hot;

        console.error("正在获取热门话题");
        await page.goto(url, { waitUntil: "networkidle" });

        // 等待页面加载
        await page.waitForSelector(".feeds-page, .note-item", {
          timeout: 10000,
        });
        await randomDelay(1000, 2000);

        // 提取热门数据
        const topics = await page.evaluate((maxItems) => {
          // 小红书推荐页主要是笔记，我们提取热门笔记作为"热点"
          const items = document.querySelectorAll(".note-item, .feeds-col a");
          const results: Array<{
            title: string;
            author: string;
            likes: string;
            link: string;
          }> = [];

          items.forEach((item) => {
            if (results.length >= maxItems) return;

            try {
              const linkEl =
                item.querySelector('a[href*="/explore/"]') || item;
              const titleEl = item.querySelector(".title, .note-title");
              const authorEl = item.querySelector(
                ".author-name, .nickname, .name"
              );
              const likesEl = item.querySelector(".like-count, .count");

              const href = linkEl?.getAttribute("href") || "";
              const noteId = href.match(/explore\/([a-zA-Z0-9]+)/)?.[1] || "";

              if (!noteId) return;

              results.push({
                title: titleEl?.textContent?.trim() || "无标题",
                author: authorEl?.textContent?.trim() || "未知作者",
                likes: likesEl?.textContent?.trim() || "0",
                link: `https://www.xiaohongshu.com/explore/${noteId}`,
              });
            } catch (e) {
              // 跳过解析失败的项目
            }
          });

          return results;
        }, Math.min(limit, 30));

        await page.close();

        const resultText =
          topics.length > 0
            ? `🔥 小红书热门推荐 (共 ${topics.length} 条):\n\n${topics
                .map(
                  (t, i) =>
                    `${i + 1}. **${t.title}**\n   作者: ${t.author} | 点赞: ${t.likes}\n   链接: ${t.link}`
                )
                .join("\n\n")}`
            : "获取热门内容失败，请稍后重试";

        return {
          content: [{ type: "text", text: resultText }],
        };
      } catch (error) {
        const errorMsg =
          error instanceof Error ? error.message : String(error);
        console.error("获取热门失败:", errorMsg);
        return {
          content: [
            {
              type: "text",
              text: `获取热门话题失败: ${errorMsg}`,
            },
          ],
        };
      }
    }
  );
}