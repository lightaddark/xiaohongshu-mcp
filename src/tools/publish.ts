/**
 * 小红书发布笔记工具
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { newPage, randomDelay } from "../lib/browser.js";
import * as fs from "fs";
import * as path from "path";

export function registerPublishTool(server: McpServer) {
  server.registerTool(
    "xhs_publish_note",
    {
      description: "发布小红书笔记（需要先设置有效的登录 Cookie）",
      inputSchema: {
        title: z.string().describe("笔记标题（最多20字）"),
        content: z.string().describe("笔记正文内容"),
        images: z
          .array(z.string())
          .min(1)
          .max(9)
          .describe("图片路径数组（本地路径或URL，1-9张）"),
        topics: z
          .array(z.string())
          .optional()
          .describe("话题标签数组，如 ['美食', '探店']"),
        location: z.string().optional().describe("地理位置，如 '长沙市'"),
        is_private: z
          .boolean()
          .optional()
          .default(false)
          .describe("是否仅自己可见"),
      },
    },
    async ({ title, content, images, topics, location, is_private }) => {
      let page;
      try {
        page = await newPage();

        console.error("正在打开发布页面...");
        
        // 访问小红书创作者中心
        await page.goto("https://creator.xiaohongshu.com/publish/publish", {
          waitUntil: "domcontentloaded",
        });

        await randomDelay(2000, 3000);

        // 检查是否登录
        const currentUrl = page.url();
        if (currentUrl.includes("login")) {
          await page.close();
          return {
            content: [
              {
                type: "text",
                text: "❌ 未登录或 Cookie 已过期，请重新设置 Cookie",
              },
            ],
          };
        }

        // 等待发布页面加载
        await page.waitForSelector(".upload-input, input[type='file']", {
          timeout: 15000,
        });

        console.error("正在上传图片...");

        // 处理图片上传
        for (let i = 0; i < images.length; i++) {
          const imgPath = images[i];
          
          // 检查是本地文件还是URL
          if (imgPath.startsWith("http://") || imgPath.startsWith("https://")) {
            // URL 图片需要先下载
            console.error(`下载图片 ${i + 1}/${images.length}: ${imgPath}`);
            const response = await fetch(imgPath);
            const buffer = await response.arrayBuffer();
            const tempPath = `/tmp/xhs_img_${Date.now()}_${i}.jpg`;
            fs.writeFileSync(tempPath, Buffer.from(buffer));
            images[i] = tempPath;
          }

          // 验证文件存在
          if (!fs.existsSync(images[i])) {
            await page.close();
            return {
              content: [
                {
                  type: "text",
                  text: `❌ 图片文件不存在: ${images[i]}`,
                },
              ],
            };
          }
        }

        // 上传第一张图片（触发文件选择器）
        const fileInput = await page.locator("input[type='file']").first();
        await fileInput.setInputFiles(images);

        console.error("图片上传中，等待处理...");
        await randomDelay(3000, 5000);

        // 等待图片上传完成
        await page.waitForSelector(".c-image-uploader__item, .upload-item", {
          timeout: 60000,
        });
        console.error("图片上传完成");

        // 填写标题
        console.error("填写标题...");
        const titleInput = await page.locator(
          "input[placeholder*='标题'], input[placeholder*='填写标题']"
        ).first();
        await titleInput.click();
        await titleInput.fill(title.substring(0, 20));

        await randomDelay(500, 1000);

        // 填写正文
        console.error("填写正文...");
        const contentEditor = await page.locator(
          "div[contenteditable='true'], textarea[placeholder*='正文'], #post-textarea"
        ).first();
        await contentEditor.click();
        await contentEditor.fill(content);

        await randomDelay(500, 1000);

        // 添加话题
        if (topics && topics.length > 0) {
          console.error("添加话题...");
          for (const topic of topics) {
            try {
              // 输入 # 触发话题选择
              await contentEditor.press("#");
              await page.keyboard.type(topic);
              await randomDelay(500, 1000);

              // 等待话题建议出现并点击第一个
              const topicSuggestion = await page
                .locator(".topic-item, .hashtag-item")
                .first();
              if (await topicSuggestion.isVisible({ timeout: 2000 })) {
                await topicSuggestion.click();
              }
              await randomDelay(300, 500);
            } catch (e) {
              console.error(`话题 "${topic}" 添加失败，跳过`);
            }
          }
        }

        // 添加地理位置
        if (location) {
          console.error("添加位置...");
          try {
            const locationBtn = await page.locator(
              "button:has-text('添加地点'), .location-btn"
            ).first();
            if (await locationBtn.isVisible({ timeout: 2000 })) {
              await locationBtn.click();
              await randomDelay(500, 1000);

              const locationSearch = await page.locator(
                "input[placeholder*='搜索地点']"
              ).first();
              await locationSearch.fill(location);
              await randomDelay(1000, 2000);

              const locationItem = await page
                .locator(".location-item, .poi-item")
                .first();
              if (await locationItem.isVisible({ timeout: 2000 })) {
                await locationItem.click();
              }
            }
          } catch (e) {
            console.error("添加位置失败，跳过");
          }
        }

        // 设置可见性
        if (is_private) {
          console.error("设置为仅自己可见...");
          try {
            const visibilityBtn = await page.locator(
              "button:has-text('公开'), .visibility-selector"
            ).first();
            if (await visibilityBtn.isVisible({ timeout: 2000 })) {
              await visibilityBtn.click();
              await randomDelay(500, 1000);

              const privateOption = await page.locator(
                "text=仅自己可见, .option:has-text('仅自己可见')"
              ).first();
              if (await privateOption.isVisible({ timeout: 2000 })) {
                await privateOption.click();
              }
            }
          } catch (e) {
            console.error("设置可见性失败");
          }
        }

        await randomDelay(1000, 2000);

        // 点击发布按钮
        console.error("发布笔记...");
        const publishBtn = await page.locator(
          "button:has-text('发布'), .publish-btn, button[type='submit']"
        ).first();

        // 检查按钮是否可点击
        const isDisabled = await publishBtn.isDisabled();
        if (isDisabled) {
          await page.close();
          return {
            content: [
              {
                type: "text",
                text: "❌ 发布按钮不可用，请检查内容是否符合要求（可能缺少图片或内容太短）",
              },
            ],
          };
        }

        await publishBtn.click();

        // 等待发布完成
        console.error("等待发布完成...");
        await page.waitForURL("**/publish/success**", {
          timeout: 30000,
        }).catch(() => {
          // 可能跳转到其他成功页面
        });

        await randomDelay(2000, 3000);

        // 检查是否成功
        const finalUrl = page.url();
        const success = 
          finalUrl.includes("success") || 
          finalUrl.includes("note") ||
          !(await page.locator("text=发布失败").isVisible().catch(() => false));

        await page.close();

        // 清理临时图片文件
        for (const img of images) {
          if (img.startsWith("/tmp/")) {
            try {
              fs.unlinkSync(img);
            } catch (e) {}
          }
        }

        if (success) {
          return {
            content: [
              {
                type: "text",
                text: `✅ 笔记发布成功！\n\n📄 标题: ${title}\n📝 内容: ${content.substring(0, 100)}${content.length > 100 ? "..." : ""}\n🖼️ 图片: ${images.length} 张\n${topics ? `🏷️ 话题: ${topics.map(t => `#${t}`).join(" ")}` : ""}`,
              },
            ],
          };
        } else {
          return {
            content: [
              {
                type: "text",
                text: "❌ 发布失败，请检查网络或内容是否合规",
              },
            ],
          };
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        console.error("发布失败:", errorMsg);
        
        if (page) {
          await page.close();
        }
        
        return {
          content: [
            {
              type: "text",
              text: `发布失败: ${errorMsg}\n\n请确保：\n1. Cookie 有效且已登录\n2. 图片文件存在且格式正确\n3. 内容符合小红书规范`,
            },
          ],
        };
      }
    }
  );

  // 草稿保存功能
  server.registerTool(
    "xhs_save_draft",
    {
      description: "保存笔记到草稿箱（不发布）",
      inputSchema: {
        title: z.string().describe("笔记标题"),
        content: z.string().describe("笔记正文"),
        images: z.array(z.string()).describe("图片路径数组"),
      },
    },
    async ({ title, content, images }) => {
      // 类似发布流程，但点击保存草稿按钮
      // 简化实现...
      return {
        content: [
          {
            type: "text",
            text: "⚠️ 草稿保存功能开发中，请使用 xhs_publish_note 直接发布",
          },
        ],
      };
    }
  );
}