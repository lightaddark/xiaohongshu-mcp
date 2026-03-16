/**
 * 小红书个人信息管理工具
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { newPage, randomDelay } from "../lib/browser.js";

export function registerProfileTool(server: McpServer) {
  // 获取个人信息
  server.registerTool(
    "xhs_get_profile",
    {
      description: "获取小红书个人信息（需要先设置主站 Cookie）",
      inputSchema: {},
    },
    async () => {
      let page;
      try {
        page = await newPage("mainSite");

        // 访问个人主页
        await page.goto("https://www.xiaohongshu.com/", {
          waitUntil: "domcontentloaded",
        });

        await randomDelay(2000, 3000);

        // 点击"我"
        const meBtn = page.locator("text=我").first();
        if (await meBtn.count() > 0) {
          await meBtn.click();
          await randomDelay(2000, 3000);
        }

        // 检查是否登录
        const currentUrl = page.url();
        if (currentUrl.includes("login")) {
          await page.close();
          return {
            content: [
              {
                type: "text",
                text: "❌ 未登录，请先设置主站 Cookie（使用 xhs_set_main_site_cookie 工具）",
              },
            ],
          };
        }

        // 截图
        await page.screenshot({ path: "/tmp/xhs_profile.png" });

        // 获取页面内容
        const pageText = await page.evaluate(() => document.body.innerText);

        await page.close();

        return {
          content: [
            {
              type: "text",
              text: `📄 个人主页信息:\n\n${pageText.substring(0, 1000)}`,
            },
          ],
        };
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        if (page) await page.close();
        return {
          content: [
            {
              type: "text",
              text: `获取个人信息失败: ${errorMsg}`,
            },
          ],
        };
      }
    }
  );

  // 修改个人信息
  server.registerTool(
    "xhs_update_profile",
    {
      description: "修改小红书个人信息（昵称、简介等，需要先设置主站 Cookie）",
      inputSchema: {
        nickname: z.string().optional().describe("新昵称"),
        bio: z.string().optional().describe("个人简介"),
        gender: z.enum(["male", "female", "unknown"]).optional().describe("性别"),
      },
    },
    async ({ nickname, bio, gender }) => {
      let page;
      try {
        page = await newPage("mainSite");

        // 尝试访问设置页面
        await page.goto("https://www.xiaohongshu.com/", {
          waitUntil: "domcontentloaded",
        });

        await randomDelay(2000, 3000);

        // 截图当前状态
        await page.screenshot({ path: "/tmp/xhs_before_update.png" });

        // 检查页面内容
        const pageText = await page.evaluate(() => document.body.innerText);

        // 检查是否是登录页
        if (pageText.includes("登录") && !pageText.includes("我")) {
          await page.close();
          return {
            content: [
              {
                type: "text",
                text: "❌ 未登录，请先设置主站 Cookie（使用 xhs_set_main_site_cookie 工具）\n\n获取方法：\n1. 访问 https://www.xiaohongshu.com 并登录\n2. 打开开发者工具 (F12)\n3. 切换到 Network 标签\n4. 刷新页面\n5. 找到任意请求，复制 Cookie 请求头的值",
              },
            ],
          };
        }

        // 尝试找到编辑按钮
        const editBtn = page.locator("text=编辑, text=编辑资料, text=修改资料").first();
        if (await editBtn.count() > 0) {
          await editBtn.click();
          await randomDelay(2000, 3000);
          
          await page.screenshot({ path: "/tmp/xhs_edit_page.png" });
          
          // 修改昵称
          if (nickname) {
            const nicknameInput = page.locator("input[placeholder*='昵称'], input[placeholder*='名字']").first();
            if (await nicknameInput.count() > 0) {
              await nicknameInput.fill(nickname);
              console.error(`昵称已修改为: ${nickname}`);
            }
          }
          
          // 修改简介
          if (bio) {
            const bioInput = page.locator("textarea[placeholder*='简介'], textarea[placeholder*='介绍']").first();
            if (await bioInput.count() > 0) {
              await bioInput.fill(bio);
              console.error(`简介已修改`);
            }
          }
          
          // 修改性别
          if (gender) {
            const genderBtn = page.locator(`text=${gender === 'male' ? '男' : gender === 'female' ? '女' : '保密'}`).first();
            if (await genderBtn.count() > 0) {
              await genderBtn.click();
            }
          }
          
          // 保存
          const saveBtn = page.locator("button:has-text('保存'), button:has-text('确定')").first();
          if (await saveBtn.count() > 0) {
            await saveBtn.click();
            await randomDelay(2000, 3000);
          }
          
          await page.screenshot({ path: "/tmp/xhs_after_update.png" });
          
          await page.close();
          
          return {
            content: [
              {
                type: "text",
                text: `✅ 个人信息修改请求已发送\n\n修改内容:\n${nickname ? `- 昵称: ${nickname}\n` : ""}${bio ? `- 简介: ${bio.substring(0, 50)}...\n` : ""}${gender ? `- 性别: ${gender}\n` : ""}\n截图保存在 /tmp/xhs_after_update.png`,
              },
            ],
          };
        }

        await page.close();
        
        return {
          content: [
            {
              type: "text",
              text: `⚠️ 未找到编辑按钮，页面可能已更新或需要先设置主站 Cookie\n\n当前页面内容:\n${pageText.substring(0, 500)}`,
            },
          ],
        };
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        if (page) await page.close();
        return {
          content: [
            {
              type: "text",
              text: `修改个人信息失败: ${errorMsg}`,
            },
          ],
        };
      }
    }
  );
}