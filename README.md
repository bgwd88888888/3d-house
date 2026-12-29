This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## 游戏部署

本项目的游戏和大厅默认发布到 Cloudflare Pages 的 [Carry 游戏厅](https://carry-games.pages.dev/)。新游戏加入大厅并分配独立路径，更新已有游戏时保留原路径。只分享赛车时用 [弧光飞驰独立站](https://qqcar.pages.dev/)，该入口不带返回大厅按钮。

1. 按[游戏厅维护说明](docs/arcade.md#替换或增加游戏)更新目标游戏的发布文件，并保留其他游戏的输入文件。
2. 新电脑或授权失效时运行 `npm run arcade:login`。日常发布只需运行 `npm run arcade:deploy`。
3. 命令自动测试、生成完整大厅和赛车独立站，通过 Wrangler 增量发布并校验两站。**无论本地 Git 分支是什么，都会发布到两个项目的生产分支 `main`。** 仅本地预览、全量校验和备用 ZIP 见[维护说明](docs/arcade.md#更新站点)。
