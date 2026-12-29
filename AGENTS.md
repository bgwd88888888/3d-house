# 游戏发布约定

用户要求部署游戏或游戏大厅时，除非另有指定，统一更新 Cloudflare Pages 现有项目 [`carry-games`](https://carry-games.pages.dev/)。新游戏加入大厅，已有游戏保留原路径。

先更新目标游戏的发布文件，再按 [README 的部署流程](README.md#游戏部署) 运行 `npm run arcade:deploy`。用 Wrangler 从完整站点目录增量发布，禁止只发布单款游戏目录或单款 ZIP。确认生产部署和线上校验结果，提供大厅和游戏直达链接。仅在需要备份或手动部署时生成整站 ZIP。
