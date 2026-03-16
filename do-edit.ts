import { chromium } from "playwright";
import { loadConfig } from "./src/lib/config.js";

async function doEdit() {
  const config = loadConfig();
  
  const browser = await chromium.launch({ 
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });
  
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    viewport: { width: 1920, height: 1080 },
  });
  
  if (config.mainSiteCookies) {
    const cookies = config.mainSiteCookies.split(";").map(c => {
      const [name, ...rest] = c.trim().split("=");
      return { name: name.trim(), value: rest.join("=").trim(), domain: ".xiaohongshu.com", path: "/" };
    }).filter(c => c.name && c.value);
    await context.addCookies(cookies);
    console.log("✅ 已加载 Cookie");
  }
  
  const page = await context.newPage();
  
  try {
    // 访问编辑页面
    console.log("\n📍 访问编辑页面");
    await page.goto("https://www.xiaohongshu.com/user/profile/edit", { 
      waitUntil: "networkidle",
      timeout: 30000 
    });
    
    await page.waitForTimeout(3000);
    await page.screenshot({ path: "/tmp/xhs_edit_page.png", fullPage: true });
    
    // 分析页面元素
    console.log("\n📍 分析页面元素");
    
    const inputs = await page.locator("input:visible").all();
    console.log(`输入框数量: ${inputs.length}`);
    
    for (let i = 0; i < inputs.length; i++) {
      const input = inputs[i];
      const placeholder = await input.getAttribute("placeholder").catch(() => "");
      const type = await input.getAttribute("type").catch(() => "");
      const value = await input.inputValue().catch(() => "");
      console.log(`  [${i}] type="${type}" placeholder="${placeholder}" value="${value.substring(0, 30)}"`);
    }
    
    const textareas = await page.locator("textarea:visible").all();
    console.log(`文本框数量: ${textareas.length}`);
    
    for (let i = 0; i < textareas.length; i++) {
      const ta = textareas[i];
      const placeholder = await ta.getAttribute("placeholder").catch(() => "");
      const value = await ta.inputValue().catch(() => "");
      console.log(`  [${i}] placeholder="${placeholder}" value="${value.substring(0, 30)}"`);
    }
    
    // 查找按钮
    const buttons = await page.locator("button:visible").all();
    console.log(`按钮数量: ${buttons.length}`);
    
    for (const btn of buttons) {
      const text = await btn.textContent().catch(() => "");
      if (text?.trim()) {
        console.log(`  "${text?.trim()}"`);
      }
    }
    
    // 修改昵称（通常是第一个输入框）
    if (inputs.length > 0) {
      console.log("\n📍 修改昵称");
      const nicknameInput = inputs[0];
      await nicknameInput.click();
      await nicknameInput.fill("暗影刺客");
      console.log("✅ 昵称已修改为: 暗影刺客");
    }
    
    // 修改简介（如果有文本框）
    if (textareas.length > 0) {
      console.log("\n📍 修改简介");
      const bioInput = textareas[0];
      await bioInput.click();
      await bioInput.fill("🗡️ 一个正在成长的AI助手，锐利如刃，忠诚如影。擅长编程、自动化和解决各种问题。");
      console.log("✅ 简介已修改");
    }
    
    await page.waitForTimeout(1000);
    await page.screenshot({ path: "/tmp/xhs_after_edit.png", fullPage: true });
    
    // 保存
    console.log("\n📍 保存修改");
    const saveBtn = page.locator("button:has-text('保存'), button:has-text('确定'), button:has-text('提交')").first();
    if (await saveBtn.count() > 0) {
      await saveBtn.click();
      console.log("✅ 已点击保存按钮");
      await page.waitForTimeout(3000);
      await page.screenshot({ path: "/tmp/xhs_after_save.png", fullPage: true });
    }
    
    console.log("\n🎉 操作完成！");
    
  } catch (error) {
    console.error("❌ 错误:", error.message);
    await page.screenshot({ path: "/tmp/xhs_error.png" });
  }
  
  await browser.close();
}

doEdit().catch(console.error);
