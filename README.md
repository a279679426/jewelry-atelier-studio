# 形意 Atelier · 珠宝设计工作台

**简体中文** · [English](README.en.md) · [项目详情](https://a279679426.github.io/jewelry-atelier-studio.html)

## 只有一句戒指需求，怎么整理成珠宝设计方案？

从一句珠宝需求出发，逐步选择材质、工艺和造型，在生成设计图前核对设计意图，最后按批次管理方案。

![填写首饰需求并核对设计摘要](docs/preview.png)

## 快速开始

使用 Node.js 22+。本地预览使用内置服务，填写设计需求时无需配置出图服务。

```sh
npm run dev
```

访问 http://localhost:4318，输入「适合每天佩戴的银质耳钉，避开尖角」，选择耳饰并查看右侧摘要是否同步更新。

## 使用说明

已打开工作台，10 项离线检查通过。未调用真实出图服务。

草稿和未完成任务保存在当前浏览器。出图需在服务端 `.env.local` 配置 `AGNES_API_KEY`，可能消耗额度。可先执行 `npm test` 跑离线检查。

## 相关文件

[worker/studio-client.js](worker/studio-client.js) · [scripts/server.mjs](scripts/server.mjs) · [scripts/test.mjs](scripts/test.mjs) · [DEPLOY.md](DEPLOY.md) · [详细使用说明](GUIDE.zh-CN.md)
