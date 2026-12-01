# 价哨 Price Sentry

商品价格、优惠活动及上下架状态监控项目。总目录为 `D:\code\price-sentry`，前后端是两个独立项目，方案、进度及变更记录集中保存在总目录的 `docs` 中。

GitHub仓库：[kkkcreate/price-sentry](https://github.com/kkkcreate/price-sentry)，可见性为公开，主分支为 `main`。前端、后端和文档由同一个总仓库管理。

## 项目目录

```text
price-sentry/
├─ frontend/                  Vue 3 + TypeScript 前端项目
│  ├─ src/                    页面、组件和本地业务逻辑
│  ├─ public/                 静态资源
│  ├─ scripts/                单文件导出脚本
│  ├─ package.json            前端依赖与命令
│  ├─ package-lock.json       前端依赖锁文件
│  └─ README.md               前端使用说明
├─ backend/                   NestJS + TypeScript 后端项目
│  ├─ src/                    服务入口、模块与接口
│  ├─ test/                   HTTP接口测试
│  ├─ package.json            后端依赖与命令
│  ├─ package-lock.json       后端依赖锁文件
│  └─ README.md               后端使用说明
├─ docs/
│  ├─ 项目方案.md             产品与技术方案
│  ├─ 项目进度.md             当前完成情况、限制和下一步
│  ├─ 变更记录.md             每次修改的追加记录
│  └─ 接口说明.md             当前已实现和待实现接口
├─ AGENTS.md                  项目协作与进度记录约定
├─ package.json               总目录便捷命令，无业务依赖
└─ README.md                  项目总入口
```

`frontend/node_modules`、`backend/node_modules`、各自的 `dist` 和根目录 `work` 属于依赖、构建或临时目录，不作为源码提交。两个项目独立安装、启动和构建，根目录不使用工作区依赖提升，也不需要安装公共业务依赖。

## 当前状态

- 前端已实现可交互初版：商品添加、筛选、规则编辑、价格曲线、模拟变化、站内通知和本机保存。
- 后端已提供分享链接解析、公开商品信息读取及可选的大淘客淘宝口令适配器；同时保留健康检查与能力状态接口。
- 商品业务仍使用浏览器本地数据，尚未改为后端持久化。
- 淘宝样本已实测还原商品身份，详情页登录验证导致价格、图片为空；京东分享解析仅通过模拟响应测试，纯口令未接入。
- 接口账号配置与权限实测、持续监控任务、微信发送、用户登录和数据库仍待完成。
- 添加弹窗支持获取信息后预览保存，真实商品详情支持手动重新获取；来源和缺失信息明确标注。

账号申请与配置见 [数据接口接入](docs/数据接口接入.md)。真实解析需要同时启动前后端；单文件离线版仅用于本机体验。

当前阶段以 [项目进度](docs/项目进度.md) 为准；每次修改记录在 [变更记录](docs/变更记录.md)。历史方案中的完整功能范围不代表均已实现。

## 开发启动

需要 Node.js 22.12 或更高版本。首次下载源码后，在两个子项目内分别运行 `npm ci`；当前本机依赖已安装。

终端一启动前端：

```powershell
cd D:\code\price-sentry\frontend
npm run dev
```

终端二启动后端：

```powershell
cd D:\code\price-sentry\backend
npm run dev
```

前端地址：`http://127.0.0.1:5178/`。后端健康检查：`http://127.0.0.1:3000/api/health`。各终端按 Ctrl+C 停止对应服务。

也可以在总目录分别运行 `npm run dev:frontend` 和 `npm run dev:backend`。根目录命令仅转发到对应子项目，前后端仍是独立进程。

## 构建与测试

```powershell
cd D:\code\price-sentry
npm run test:frontend
npm run build:frontend
npm run test:backend
npm run build:backend
```

前端执行 `npm run portable` 可生成 `frontend/dist/价哨初版.html`；普通前端构建会重新生成 `dist`，需要单文件时重新执行此命令。后端执行构建后可在 `backend` 中运行 `npm start`。

开发时 `/api` 由 Vite 代理到后端；生产环境需要单独配置反向代理。前端不直接导入后端源码，后端不依赖前端项目才能运行。

## 每次修改后的记录要求

1. 开始前阅读当前进度和最近变更。
2. 完成一批相关修改后，更新 `docs/项目进度.md`。
3. 在 `docs/变更记录.md` 顶部追加日期、完成内容、涉及文件、验证结果、限制及下一步。
4. 改变接口、架构或启动方式时，同步更新接口说明、项目方案及对应 README。

以上约定已写入 `AGENTS.md`，后续开发应持续遵循。代码注释统一使用简体中文。
