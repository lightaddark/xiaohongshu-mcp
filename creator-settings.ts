import { chromium } from "playwright";
import { loadConfig } from "./src/lib/config.js";

async function creatorSettings() {
  const config = loadConfig();
  
  const browser = await chromium.launch({ 
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });
  
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    viewport: { width: 1920, height: 1080 },
  });
  
  // 加载创作者中心 Cookie
  if (config.creatorCookies) {
    const cookies = config.creatorCookies.split(";").map(c => {
      const [name, ...rest] = c.trim().split("=");
      return { name: name.trim(), value: rest.join("=").trim(), domain: ".xiaohongshu.com", path: "/" };
    }).filter(c => c.name && c.value);
    await context.addCookies(cookies);
    console.log("✅ 已加载创作者中心 Cookie");
  }
  
  const page = await context.newPage();
  
  try {
    // 访问创作者中心
    console.log("\n📍 访问创作者中心");
    await page.goto("https://creator.xiaohongshu.com/", { 
      waitUntil: "networkidle",
      timeout: 30000 
    });
    
    await page.waitForTimeout(3000);
    await page.screenshot({ path: "/tmp/xhs_creator_home.png" });
    
    // 查找设置入口
    console.log("\n📍 查找设置入口");
    
    // 点击右上角用户头像
    await page.mouse.click(1850, 60);
    await page.waitForTimeout(2000);
    
    await page.screenshot({ path: "/tmp/xhs_creator_menu.png" });
    
    // 检查菜单内容
    const menuText = await page.evaluate(() => document.body.innerText);
    console.log("菜单内容:", menuText.substring(0, 500));
    
    // 尝试访问创作者中心的设置页面
    const settingUrls = [
      "https://creator.xiaohongshu.com/settings/account",
      "https://creator.xiaohongshu.com/settings",
      "https://creator.xiaohongshu.com/user/settings",
    ];
    
    for (const url of settingUrls) {
      console.log(`\n尝试: ${url}`);
      await page.goto(url, { waitUntil: "load", timeout: 15000 });
      await page.waitForTimeout(2000);
      
      const currentUrl = page.url();
      console.log(`  URL: ${currentUrl}`);
      
      const pageText = await page.evaluate(() => document.body.innerText);
      console.log(`  内容: ${pageText.substring(0, 200)}`);
      
      if (!pageText.includes("页面不见了") && !pageText.includes("404")) {
        await page.screenshot({ path: `/tmp/xhs_setting_${Date.now()}.png` });
        
        // 查找输入框
        const inputs = await page.locator("input:visible").all();
        const textareas = await page.locator("textarea:visible").all();
        console.log(`  输入框: ${inputs.length}, 文本框: ${textareas.length}`);
        
        if (inputs.length > 0 || textareas.length > 0) {
          console.log("\n✅ 找到可编辑页面！");
          
          // 列出输入框
          for (let i = 0; i < inputs.length; i++) {
            const placeholder = await inputs[i].getAttribute("placeholder").catch(() => "");
            const value = await inputs[i].inputValue().catch(() => "");
            console.log(`  input[${i}]: placeholder="${placeholder}" value="${value}"`);
          }
          
          for (let i = 0; i < textareas.length; i++) {
            const placeholder = await textareas[i].getAttribute("placeholder").catch((): string => "");
            const value = await textareas[i].inputValue().catch((): string => "");
            console.log(`  textarea[${i}]: placeholder="${placeholder}" value="${value?.substring(0, 30)}"`);
          }
        }
      }
    }
    
  } catch (error) {
    console.error("❌ 错误:", error.message);
  }
  
  await browser.close();
}

creatorSettings().catch(console.error);
