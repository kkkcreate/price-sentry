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
| GET /api/capabilities | 返回当前能力状态，尚未实现的业务均返回 false |

前端开发服务器已预留 `/api` 代理到本后端，正式部署时由反向代理分流。当前页面仍使用浏览器本地数据，业务数据尚未改为调用后端。

## 后续开发边界

后续在 `src/modules` 下按功能引入用户、商品、监控、规则、通知模块，再增加数据库、平台适配器及任务队列。当前没有这些模块的虚构实现。

每次修改遵循总目录 `AGENTS.md`，同步更新 `docs/项目进度.md` 和 `docs/变更记录.md`。接口有变更时还需要更新 `docs/接口说明.md`。
