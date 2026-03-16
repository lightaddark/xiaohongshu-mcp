/**
 * 小红书用户信息工具
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { newPage, XHS_URLS, randomDelay, extractUserId } from "../lib/browser.js";

export function registerUserInfoTool(server: McpServer) {
  server.registerTool(
    "xhs_user_info",
    {
      description: "获取小红书用户信息，包括粉丝数、笔记数等",
      inputSchema: {
        user_id: z.string().describe("用户ID或用户主页链接"),
      },
    },
    async ({ user_id }) => {
      try {
        const userId = extractUserId(user_id);
        const page = await newPage();
        const url = XHS_URLS.user(userId);

        console.error(`正在获取用户信息: ${userId}`);
        await page.goto(url, { waitUntil: "networkidle" });

        // 等待用户信息加载
        await page.waitForSelector(".user-info, .user-profile", {
          timeout: 10000,
        });
        await randomDelay(1000, 2000);

        // 提取用户信息
        const userInfo = await page.evaluate(() => {
          // 用户名
          const nameEl = document.querySelector(
            ".user-name, .nickname, .user-nickname"
          );
          const name = nameEl?.textContent?.trim() || "未知用户";

          // 头像
          const avatarEl = document.querySelector(
            ".avatar img, .user-avatar img"
          );
          const avatar = avatarEl?.getAttribute("src") || "";

          // 简介
          const descEl = document.querySelector(
            ".user-desc, .bio, .description"
          );
          const desc = descEl?.textContent?.trim() || "";

          // 统计数据
          const statsContainer = document.querySelector(
            ".user-stats, .stats-container, .data-info"
          );
          
          // 尝试从多个位置获取数据
          const statItems = statsContainer
            ? statsContainer.querySelectorAll(".stat-item, .count, .data-item")
            : document.querySelectorAll(".info-part");

          // 解析数字
          const parseNum = (text: string = "0"): number => {
            const match = text.match(/[\d.]+/);
            if (!match) return 0;
            const num = parseFloat(match[0]);
            if (text.includes("万") || text.includes("w"))
              return Math.round(num * 10000);
            return Math.round(num);
          };

          // 默认值
          let follows = 0;
          let fans = 0;
          let liked = 0;
          let notes = 0;

          // 尝试解析统计数据
          const labels = ["关注", "粉丝", "获赞", "笔记"];
          statItems.forEach((item, index) => {
            const text = item.textContent || "";
            const num = parseNum(text);
            
            // 根据文本内容判断类型
            if (text.includes("关注") || text.includes("following")) {
              follows = num;
            } else if (text.includes("粉丝") || text.includes("follower")) {
              fans = num;
            } else if (text.includes("获赞") || text.includes("liked")) {
              liked = num;
            } else if (text.includes("笔记") || text.includes("note")) {
              notes = num;
            } else if (index < 4) {
              // 按顺序猜测
              if (index === 0) follows = num;
              else if (index === 1) fans = num;
              else if (index === 2) liked = num;
              else if (index === 3) notes = num;
            }
          });

          return {
            name,
            avatar,
            desc,
            follows,
            fans,
            liked,
            notes,
          };
        });

        await page.close();

        const resultText = `**${userInfo.name}**

${userInfo.desc || "暂无简介"}

📊 账号数据:
- 关注: ${userInfo.follows}
- 粉丝: ${userInfo.fans}
- 获赞: ${userInfo.liked}
- 笔记: ${userInfo.notes}

🔗 主页: ${url}`;

        return {
          content: [{ type: "text", text: resultText }],
        };
      } catch (error) {
        const errorMsg =
          error instanceof Error ? error.message : String(error);
        console.error("获取用户信息失败:", errorMsg);
        return {
          content: [
            {
              type: "text",
              text: `获取用户信息失败: ${errorMsg}`,
            },
          ],
        };
      }
    }
  );
}