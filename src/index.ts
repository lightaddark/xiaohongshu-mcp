/**
 * 小红书 MCP 服务器
 * 提供笔记搜索、详情获取、发布等功能
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerSearchTool } from "./tools/search.js";
import { registerNoteDetailTool } from "./tools/detail.js";
import { registerUserInfoTool } from "./tools/user.js";
import { registerHotTopicsTool } from "./tools/hot.js";
import { registerConfigTool } from "./tools/config.js";
import { registerPublishTool } from "./tools/publish.js";
import { registerProfileTool } from "./tools/profile.js";

// 创建 MCP 服务器实例
const server = new McpServer({
  name: "xiaohongshu",
  version: "1.0.0",
});

// 注册所有工具
registerSearchTool(server);
registerNoteDetailTool(server);
registerUserInfoTool(server);
registerHotTopicsTool(server);
registerConfigTool(server);
registerPublishTool(server);
registerProfileTool(server);

// 启动服务器
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // 注意：STDIO 模式下不能使用 console.log，会破坏 JSON-RPC
  console.error("小红书 MCP 服务器已启动");
}

main().catch((error) => {
  console.error("启动失败:", error);
  process.exit(1);
});