import { chromium } from "playwright";
import { loadConfig } from "./src/lib/config.js";

async function simpleUpdate() {
  const config = loadConfig();
  
  const browser = await chromium.launch({ 
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });
  
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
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
    // 直接访问个人主页
    console.log("\n📍 访问个人主页");
    await page.goto("https://www.xiaohongshu.com/user/profile/63cb6b8900000000260101bc", { 
      waitUntil: "load",
      timeout: 30000 
    });
    
    await page.waitForTimeout(5000);  // 等待页面完全加载
    
    await page.screenshot({ path: "/tmp/xhs_page1.png", fullPage: true });
    console.log("截图: /tmp/xhs_page1.png");
    
    // 获取页面 HTML 分析结构
    const html = await page.content();
    console.log("\n页面标题:", await page.title());
    console.log("页面 URL:", page.url());
    
    // 使用 JavaScript 查找编辑入口
    const editInfo = await page.evaluate(() => {
      // 查找所有可能的编辑按钮
      const buttons = document.querySelectorAll('button, a, [class*="edit"], [class*="modify"]');
      const results = [];
      
      buttons.forEach(btn => {
        const text = btn.textContent?.trim();
        const cls = btn.className;
        if (text && (text.includes('编辑') || text.includes('修改') || text.includes('资料'))) {
          results.push({ text: text.substring(0, 50), cls: cls?.substring(0, 50) });
        }
      });
      
      return results;
    });
    
    console.log("\n找到的编辑相关元素:", editInfo);
    
    // 尝试点击用户信息区域
    console.log("\n📍 点击用户信息区域");
    
    // 使用坐标点击用户名/头像区域
    // 从截图看，用户信息大概在页面上方中间位置
    await page.mouse.click(960, 200);  // 点击头像/昵称区域
    await page.waitForTimeout(2000);
    
    await page.screenshot({ path: "/tmp/xhs_page2.png" });
    console.log("点击后截图: /tmp/xhs_page2.png");
    
    // 检查是否弹出编辑框
    const hasModal = await page.locator("[class*='modal'], [class*='dialog'], [class*='popup']").count() > 0;
    console.log("是否有弹窗:", hasModal);
    
    // 尝试使用键盘快捷键
    await page.keyboard.press("Escape");  // 先关闭可能的弹窗
    await page.waitForTimeout(500);
    
    // 双击昵称区域
    await page.mouse.dblclick(960, 280);
    await page.waitForTimeout(2000);
    
    await page.screenshot({ path: "/tmp/xhs_page3.png" });
    console.log("双击后截图: /tmp/xhs_page3.png");
    
    // 检查是否有输入框出现
    const inputs = await page.locator("input:visible").all();
    const textareas = await page.locator("textarea:visible").all();
    console.log(`\n输入框数量: ${inputs.length}, 文本框数量: ${textareas.length}`);
    
  } catch (error) {
    console.error("❌ 错误:", error.message);
    await page.screenshot({ path: "/tmp/xhs_error.png" });
  }
  
  await browser.close();
}

simpleUpdate().catch(console.error);
