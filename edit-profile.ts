import { chromium } from "playwright";
import { loadConfig, saveConfig } from "./src/lib/config.js";

async function editProfile() {
  const config = loadConfig();
  
  const browser = await chromium.launch({ 
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });
  
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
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
  
  // 访问个人主页
  console.log("\n📍 访问个人主页");
  await page.goto("https://www.xiaohongshu.com/user/profile/63cb6b8900000000260101bc", { 
    waitUntil: "domcontentloaded",
    timeout: 30000 
  });
  
  await page.waitForTimeout(3000);
  
  // 截图
  await page.screenshot({ path: "/tmp/xhs_profile_page.png" });
  console.log("截图: /tmp/xhs_profile_page.png");
  
  // 查找编辑按钮
  console.log("\n📍 查找编辑按钮");
  
  // 获取页面内容
  const pageContent = await page.content();
  console.log("页面 URL:", page.url());
  
  // 查找所有可能的编辑按钮
  const selectors = [
    "button:has-text('编辑')",
    "text=编辑资料",
    "text=编辑",
    "[class*='edit']",
    "[class*='modify']"
  ];
  
  for (const sel of selectors) {
    const count = await page.locator(sel).count();
    if (count > 0) {
      console.log(`找到 ${count} 个: ${sel}`);
    }
  }
  
  // 点击编辑按钮
  const editBtn = page.locator("button:has-text('编辑'), text=编辑资料").first();
  if (await editBtn.count() > 0) {
    console.log("点击编辑按钮...");
    await editBtn.click();
    await page.waitForTimeout(2000);
    
    await page.screenshot({ path: "/tmp/xhs_edit_page.png" });
    console.log("编辑页截图: /tmp/xhs_edit_page.png");
    
    // 尝试填写昵称
    const nicknameInput = page.locator("input").filter({ hasNotText: "" }).first();
    const allInputs = await page.locator("input:visible").all();
    console.log(`找到 ${allInputs.length} 个可见输入框`);
    
    for (let i = 0; i < allInputs.length; i++) {
      const input = allInputs[i];
      const placeholder = await input.getAttribute("placeholder").catch(() => "");
      const value = await input.inputValue().catch(() => "");
      console.log(`  [${i}] placeholder="${placeholder}" value="${value}"`);
    }
    
    // 尝试填写简介
    const textareas = await page.locator("textarea:visible").all();
    console.log(`找到 ${textareas.length} 个文本框`);
    
    for (let i = 0; i < textareas.length; i++) {
      const ta = textareas[i];
      const placeholder = await ta.getAttribute("placeholder").catch(() => "");
      console.log(`  [${i}] placeholder="${placeholder}"`);
    }
    
    // 保存按钮
    const saveBtn = page.locator("button:has-text('保存'), button:has-text('确定')").first();
    if (await saveBtn.count() > 0) {
      console.log("找到保存按钮");
    }
    
  } else {
    console.log("未找到编辑按钮");
    
    // 查看页面上的所有按钮
    const buttons = await page.locator("button").all();
    console.log(`页面上有 ${buttons.length} 个按钮`);
    
    for (const btn of buttons) {
      const text = await btn.textContent().catch(() => "");
      if (text?.trim()) {
        console.log(`  - "${text?.trim()}"`);
      }
    }
  }
  
  await browser.close();
}

editProfile().catch(console.error);
