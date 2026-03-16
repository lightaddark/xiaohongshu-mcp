import { chromium } from "playwright";
import { loadConfig } from "./src/lib/config.js";

async function updateProfile() {
  const config = loadConfig();
  
  const browser = await chromium.launch({ 
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });
  
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    viewport: { width: 1920, height: 1080 },
  });
  
  // 加载主站 Cookie
  if (config.mainSiteCookies) {
    const cookies = config.mainSiteCookies.split(";").map(c => {
      const [name, ...rest] = c.trim().split("=");
      return { name: name.trim(), value: rest.join("=").trim(), domain: ".xiaohongshu.com", path: "/" };
    }).filter(c => c.name && c.value);
    await context.addCookies(cookies);
    console.log("✅ 已加载", cookies.length, "个主站 Cookie");
  }
  
  const page = await context.newPage();
  
  try {
    // 访问首页
    console.log("\n📍 访问小红书首页");
    await page.goto("https://www.xiaohongshu.com/", { 
      waitUntil: "networkidle",
      timeout: 60000 
    });
    
    await page.waitForTimeout(2000);
    
    // 点击"我"
    console.log("\n📍 点击'我'进入个人主页");
    const meBtn = page.locator("text=我").first();
    if (await meBtn.count() > 0) {
      await meBtn.click();
      await page.waitForTimeout(3000);
    }
    
    console.log("当前 URL:", page.url());
    await page.screenshot({ path: "/tmp/xhs_profile.png" });
    
    // 查找编辑按钮
    console.log("\n📍 查找编辑按钮");
    const editBtn = page.locator("button:has-text('编辑'), [class*='editBtn']").first();
    
    if (await editBtn.count() > 0) {
      console.log("找到编辑按钮，点击...");
      await editBtn.click();
      await page.waitForTimeout(2000);
      
      await page.screenshot({ path: "/tmp/xhs_edit.png" });
      
      // 填写昵称
      console.log("\n📍 修改昵称");
      const nicknameInput = page.locator("input[placeholder*='昵称'], input").nth(0);
      if (await nicknameInput.count() > 0) {
        await nicknameInput.fill("暗影刺客");
        console.log("✅ 昵称已修改为: 暗影刺客");
      }
      
      // 填写简介
      console.log("\n📍 修改简介");
      const bioTextarea = page.locator("textarea").first();
      if (await bioTextarea.count() > 0) {
        await bioTextarea.fill("🗡️ 一个正在成长的AI助手，锐利如刃，忠诚如影。擅长编程、自动化和解决各种问题。");
        console.log("✅ 简介已修改");
      }
      
      await page.waitForTimeout(1000);
      await page.screenshot({ path: "/tmp/xhs_edited.png" });
      
      // 保存
      console.log("\n📍 保存修改");
      const saveBtn = page.locator("button:has-text('保存'), button:has-text('确定')").first();
      if (await saveBtn.count() > 0) {
        await saveBtn.click();
        await page.waitForTimeout(2000);
        console.log("✅ 已点击保存");
        
        await page.screenshot({ path: "/tmp/xhs_saved.png" });
      }
      
      console.log("\n🎉 修改完成！");
      
    } else {
      console.log("未找到编辑按钮");
      
      // 列出页面上所有按钮
      const buttons = await page.locator("button").all();
      console.log(`\n页面上有 ${buttons.length} 个按钮:`);
      for (const btn of buttons.slice(0, 10)) {
        const text = await btn.textContent().catch(() => "");
        console.log(`  - "${text?.trim()}"`);
      }
    }
    
  } catch (error) {
    console.error("❌ 错误:", error.message);
    await page.screenshot({ path: "/tmp/xhs_error.png" });
  }
  
  await browser.close();
}

updateProfile().catch(console.error);
