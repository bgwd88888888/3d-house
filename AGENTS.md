# 游戏发布约定

本项目的游戏或大厅改完并通过检查后，默认直接增量发布到 Cloudflare Pages 正式环境，无需用户另行要求或确认。用户指定仅本地、暂不发布或其他发布方式时，按其要求执行。

大厅使用现有项目 [`carry-games`](https://carry-games.pages.dev/)，赛车独立站使用 [`qqcar`](https://qqcar.pages.dev/)。新游戏加入大厅，已有游戏保留原路径。

先更新目标游戏的发布文件，再按 [README 的部署流程](README.md#游戏部署) 运行 `npm run arcade:deploy`。用 Wrangler 从完整站点目录增量发布，禁止只发布单款游戏目录或单款 ZIP。确认生产部署和线上校验结果，提供大厅和游戏直达链接。仅在需要备份或手动部署时生成整站 ZIP。
