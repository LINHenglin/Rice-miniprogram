# RiceWeb 微信小程序版（基础迁移）

该目录为从 Web 端迁移出的微信小程序基础版本，使用原生小程序语法。

## 已迁移页面

- `pages/login` 登录
- `pages/diagnosis` 诊断（图片上传 + 诊断请求）
- `pages/chat` AI 对话（非流式）
- `pages/profile` 个人信息
- `pages/admin` 管理端基础能力（统计 + 用户列表 + 用户启停）

## 使用方式

1. 使用微信开发者工具打开 `miniprogram` 目录
2. 在开发者工具中将 `utils/config.js` 的 `BASE_URL` 改为你的后端地址
3. 先登录再进入其他页面

## 注意事项

- 小程序不支持浏览器 `fetch + ReadableStream` 的流式解析逻辑，本版 `chat` 暂走非流式接口 `/user/ai/chat`
- 若需小程序流式输出，建议后端改为 WebSocket 或小程序可兼容的分片轮询协议
