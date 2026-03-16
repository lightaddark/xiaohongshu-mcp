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
    await page.goto("https://www.xiaohongshu.com/", { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(2000);
    
    // 关闭可能的弹窗
    console.log("\n📍 关闭弹窗");
    const closeBtns = ["我知道了", "关闭", "×", "[class*='close']"];
    for (const sel of closeBtns) {
      const btn = page.locator(`text=${sel}, ${sel}`).first();
      if (await btn.count() > 0) {
        await btn.click();
        console.log(`  点击了: ${sel}`);
        await page.waitForTimeout(500);
      }
    }
    
    // 点击"我"
    console.log("\n📍 点击'我'进入个人主页");
    await page.locator("text=我").first().click();
    await page.waitForTimeout(3000);
    
    // 再次关闭弹窗
    for (const sel of ["我知道了", "关闭", "×"]) {
      const btn = page.locator(`text=${sel}`).first();
      if (await btn.count() > 0) {
        await btn.click();
        await page.waitForTimeout(500);
      }
    }
    
    await page.screenshot({ path: "/tmp/xhs_profile2.png" });
    
    // 尝试点击昵称或头像区域进入编辑
    console.log("\n📍 尝试进入编辑模式");
    
    // 方法1: 点击昵称区域
    const nicknameArea = page.locator("text=简单的故事").first();
    if (await nicknameArea.count() > 0) {
      await nicknameArea.click();
      console.log("  点击了昵称区域");
      await page.waitForTimeout(1000);
    }
    
    // 方法2: 查找设置图标
    const settingsIcon = page.locator("[class*='setting'], [class*='gear'], svg").first();
    if (await settingsIcon.count() > 0) {
      await settingsIcon.click();
      console.log("  点击了设置图标");
      await page.waitForTimeout(1000);
    }
    
    await page.screenshot({ path: "/tmp/xhs_after_click.png" });
    
    // 获取当前页面内容
    const pageText = await page.evaluate(() => document.body.innerText);
    console.log("\n当前页面内容:");
    console.log(pageText.substring(0, 500));
    
    // 检查是否进入编辑模式
    const hasNicknameInput = await page.locator("input[placeholder*='昵称']").count() > 0;
    const hasBioTextarea = await page.locator("textarea").count() > 0;
    
    console.log(`\n编辑元素: 昵称输入=${hasNicknameInput}, 简介输入=${hasBioTextarea}`);
    
    if (hasNicknameInput || hasBioTextarea) {
      // 修改昵称
      const nicknameInput = page.locator("input[placeholder*='昵']").first();
      if (await nicknameInput.count() > 0) {
        await nicknameInput.fill("暗影刺客");
        console.log("✅ 昵称已修改");
      }
      
      // 修改简介
      const bioInput = page.locator("textarea").first();
      if (await bioInput.count() > 0) {
        await bioInput.fill("🗡️ 一个正在成长的AI助手，锐利如刃，忠诚如影。擅长编程、自动化和解决各种问题。");
        console.log("✅ 简介已修改");
      }
      
      // 保存
      const saveBtn = page.locator("button:has-text('保存'), button:has-text('确定')").first();
      if (await saveBtn.count() > 0) {
        await saveBtn.click();
        console.log("✅ 已保存");
      }
    } else {
      // 尝试找到页面上的所有可点击元素
      console.log("\n页面上可能的编辑入口:");
      const clickables = await page.locator("a, button, [class*='edit'], [class*='setting']").all();
      for (const el of clickables.slice(0, 15)) {
        const text = await el.textContent().catch(() => "");
        const cls = await el.getAttribute("class").catch(() => "");
        if (text?.trim() || cls) {
          console.log(`  "${text?.trim().substring(0, 20)}" class="${cls?.substring(0, 30)}"`);
        }
      }
    }
    
  } catch (error) {
    console.error("❌ 错误:", error.message);
  }
  
  await browser.close();
}

updateProfile().catch(console.error);
