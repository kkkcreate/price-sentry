# 价哨后端

独立的 NestJS + TypeScript 项目，拥有自己的依赖、锁文件、运行命令及构建目录。前端源码位于同级 `frontend`，后端不导入前端文件，也不承担前端静态页面构建。

## 运行

需要 Node.js 22.12 或更高版本。

```powershell
cd D:\code\price-sentry\backend
npm ci
npm run dev
```

依赖尚未生成锁文件时首次使用 `npm install`。依赖已安装时直接运行 `npm run dev`。开发模式监听源文件变化，重新编译并重启服务。

默认监听 `127.0.0.1:3000`。可复制 `.env.example` 为 `.env` 配置 `HOST`、`PORT`，密钥不得提交到源码中。

```powershell
npm run build
npm start
npm test
```

生产启动前需要先构建。按 Ctrl+C 停止服务。

## 已提供的接口

| 方法与路径 | 用途 |
| --- | --- |
| GET /api/health | 检查后端HTTP进程是否可用，不代表电商和微信业务已接通 |
| GET /api/capabilities | 返回解析能力与接口配置状态，不暴露密钥 |
| POST /api/product-resolutions | 解析分享链接或已配置的淘宝口令，读取可用商品信息 |

前端开发服务器已预留 `/api` 代理到本后端，正式部署时由反向代理分流。页面获取商品信息已调用后端；商品清单、规则和历史仍由浏览器本地存储。

## 后续开发边界

商品解析位于 `src/products`，拆分输入校验、链接识别、受限HTTPS请求、公开元数据解析及大淘客适配器。大淘客配置为 `DATAOKE_APP_KEY`、`DATAOKE_APP_SECRET` 和可选 `DATAOKE_PID`，详见[数据接口接入](../docs/数据接口接入.md)。尚无真实接口凭据验收；官方直连与京东纯口令未实现。

`npm test` 包含19项接口和解析行为测试，外部响应在自动测试中使用虚构数据，不消耗接口额度。后续仍需用户、监控、规则、通知模块、数据库及任务队列。

每次修改遵循总目录 `AGENTS.md`，同步更新 `docs/项目进度.md` 和 `docs/变更记录.md`。接口有变更时还需要更新 `docs/接口说明.md`。
