/**
 * 小红书笔记详情工具
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { newPage, XHS_URLS, randomDelay, extractNoteId } from "../lib/browser.js";

export function registerNoteDetailTool(server: McpServer) {
  server.registerTool(
    "xhs_note_detail",
    {
      description: "获取小红书笔记详情，包括标题、内容、作者、互动数据等",
      inputSchema: {
        note_id: z.string().describe("笔记ID或笔记链接"),
      },
    },
    async ({ note_id }) => {
      try {
        const noteId = extractNoteId(note_id);
        const page = await newPage();
        const url = XHS_URLS.note(noteId);

        console.error(`正在获取笔记详情: ${noteId}`);
        await page.goto(url, { waitUntil: "networkidle" });

        // 等待内容加载
        await page.waitForSelector(".note-container, .note-content", {
          timeout: 10000,
        });
        await randomDelay(1000, 2000);

        // 提取笔记详情
        const detail = await page.evaluate(() => {
          // 标题
          const titleEl = document.querySelector(
            ".title, #detail-title, .note-title"
          );
          const title = titleEl?.textContent?.trim() || "无标题";

          // 内容
          const contentEl = document.querySelector(
            ".note-text, #detail-desc, .content"
          );
          const content = contentEl?.textContent?.trim() || "";

          // 作者
          const authorEl = document.querySelector(
            ".author-name, .user-name, .nickname"
          );
          const author = authorEl?.textContent?.trim() || "未知作者";

          // 作者ID
          const authorLinkEl = document.querySelector(
            'a[href*="/user/profile/"]'
          );
          const authorLink = authorLinkEl?.getAttribute("href") || "";
          const authorIdMatch = authorLink.match(/profile\/([a-zA-Z0-9]+)/);
          const authorId = authorIdMatch?.[1] || "";

          // 互动数据
          const likesEl = document.querySelector(
            '.like-count, [data-v-note-like], .engagement-item:first-child .count'
          );
          const collectsEl = document.querySelector(
            '.collect-count, [data-v-note-collect], .engagement-item:nth-child(2) .count'
          );
          const commentsEl = document.querySelector(
            '.comment-count, [data-v-note-comment], .engagement-item:nth-child(3) .count'
          );

          // 解析数字
          const parseNum = (text: string = "0"): number => {
            const match = text.match(/[\d.]+/);
            if (!match) return 0;
            const num = parseFloat(match[0]);
            if (text.includes("万")) return Math.round(num * 10000);
            if (text.includes("w")) return Math.round(num * 10000);
            return Math.round(num);
          };

          // 标签
          const tagEls = document.querySelectorAll(".tag, .hashtag, a[href*='/search_result/']");
          const tags: string[] = [];
          tagEls.forEach((el) => {
            const tag = el.textContent?.trim().replace(/^#/, "");
            if (tag && tag.length > 0 && tag.length < 30) {
              tags.push(tag);
            }
          });

          // 图片
          const imgEls = document.querySelectorAll(
            '.note-image img, .swiper-slide img, .carousel img'
          );
          const images: string[] = [];
          imgEls.forEach((el) => {
            const src = el.getAttribute("src");
            if (src && !src.includes("avatar")) {
              images.push(src);
            }
          });

          // 发布时间
          const timeEl = document.querySelector(
            '.date, .publish-time, time'
          );
          const publishTime = timeEl?.textContent?.trim() || "";

          return {
            title,
            content,
            author,
            authorId,
            likes: parseNum(likesEl?.textContent || "0"),
            collects: parseNum(collectsEl?.textContent || "0"),
            comments: parseNum(commentsEl?.textContent || "0"),
            tags: [...new Set(tags)].slice(0, 10),
            images: images.slice(0, 9),
            publishTime,
          };
        });

        await page.close();

        const resultText = `**${detail.title}**

作者: ${detail.author}${detail.authorId ? ` (ID: ${detail.authorId})` : ""}
${detail.publishTime ? `发布时间: ${detail.publishTime}` : ""}

${detail.content}

📊 数据:
- 点赞: ${detail.likes}
- 收藏: ${detail.collects}
- 评论: ${detail.comments}

${detail.tags.length > 0 ? `🏷️ 标签: ${detail.tags.map(t => `#${t}`).join(" ")}` : ""}

🔗 链接: ${url}`;

        return {
          content: [{ type: "text", text: resultText }],
        };
      } catch (error) {
        const errorMsg =
          error instanceof Error ? error.message : String(error);
        console.error("获取详情失败:", errorMsg);
        return {
          content: [
            {
              type: "text",
              text: `获取笔记详情失败: ${errorMsg}`,
            },
          ],
        };
      }
    }
  );
}