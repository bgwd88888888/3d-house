# Carry 游戏厅

[正式大厅](https://carry-games.pages.dev/) · [赛车独立站](https://qqcar.pages.dev/) · [首个发布版本](https://0753c641.carry-games.pages.dev/)

只分享赛车时使用 `https://qqcar.pages.dev/`。它直接进入车库，不包含游戏目录、返回大厅按钮或其他游戏。[大厅内的赛车](https://carry-games.pages.dev/kart/) 仍可返回大厅。两个域名各自保存车辆、宠物和比赛记录，原大厅依然公开。

游戏封面直接进入游戏，名称可查看操作说明、复制独立链接。电脑可用 `/` 聚焦搜索框。手机可以左右滑动切换推荐。游戏画面左边缘的箭头返回大厅，锁定鼠标或全屏时先按 Esc 退出。刚好十秒使用原有「返回首页」。

收藏、最近玩过和游戏存档都保存在当前浏览器的站点存储中。访问不同域名、换设备或清除网站数据都会影响可见记录。删除最近记录会保留各游戏存档。卡丁车、烽火防线、裂锋、零点暴走、王牌轰炸机、刚好十秒有本机成绩时会在详情显示。

## 更新站点

### 日常发布

在项目根目录使用 Node.js 22.19 及以上版本、npm、sharp、unzip 和 curl。独立大厅源码包可先运行 `npm install --no-save sharp@0.34.5`。仓库已有 sharp 时可直接使用。

先按[游戏输入清单](#替换或增加游戏)更新目标游戏的成品。脚本读取已有成品，不会重新编译各款游戏源码。新电脑或授权失效时运行 `npm run arcade:login`，在 Cloudflare 授权页确认账号。Wrangler 使用本机独立配置 `carry-games`，请求账号读取、Pages 写入和后台续期权限。凭据由 Wrangler 保管，不放进仓库或发布包。

```sh
npm run arcade:deploy
```

**这条命令直接更新两个正式站。** 脚本使用同一个 Wrangler 配置，依次发布到 Pages 项目 `carry-games` 和 `qqcar` 的生产分支 `main`，无需切换本地分支或提交代码。

1. 运行测试，从同一份 `out/qqcar-online.zip` 生成独立站 `out/qqcar/` 和大厅内的 `/kart/`。只有大厅版改写资源路径并注入返回按钮。修改赛车源码后先运行 `node scripts/pack-kart.mjs --online` 更新输入包。
2. Wrangler 将完整的 `out/carry-games/` 发布到 `carry-games`，将 `out/qqcar/` 发布到 `qqcar`。两站都增量上传，跳过备份 ZIP。不要把单款目录上传到大厅项目。
3. 自动比对两个赛车入口及其全部 JS 和 CSS，检查大厅游戏入口，并确认独立站访问大厅目录或各游戏子路径返回 404。可分别用 `node scripts/arcade/verify.mjs --quick` 和 `node scripts/arcade/verify.mjs --quick --qqcar` 复查。两次发布独立生效，如中途失败，修复后重新运行发布命令即可。

### 只在本地预览

```sh
node --test tests/arcade/*.test.mjs
node scripts/pack-arcade.mjs --no-zip
python3 -m http.server 41632 --bind 127.0.0.1 --directory out/carry-games
```

在浏览器打开 [本地大厅](http://127.0.0.1:41632/)。静态文件根目录为 `out/carry-games/`，入口为 `index.html`。请使用 HTTP 服务访问，直接双击 HTML 会受浏览器模块加载限制。

### 备用 ZIP 和全量校验

需要备份时，运行 `node scripts/pack-arcade.mjs`，使用系统的 zip 和 unzip 生成并验证 `out/carry-games.zip`。手动发布时在 Cloudflare 后台打开 **Workers 和 Pages → carry-games → 创建部署**，选择生产环境，上传刚生成的整站 ZIP。按 [Pages 直接上传限制](https://developers.cloudflare.com/pages/get-started/direct-upload/)，网页拖放上限为 1,000 个文件，免费版 Wrangler 上限为 20,000 个文件，单个文件最大 25 MiB。

需要逐字节检查全部公开资源时运行以下命令。校验会下载约一份完整站点的数据，排除托管配置 `_headers`。

```sh
node scripts/arcade/verify.mjs https://carry-games.pages.dev/
node scripts/arcade/verify.mjs --qqcar
```

## 替换或增加游戏

| 游戏 | 路径 | 打包输入 |
| --- | --- | --- |
| 烽火防线 | [/trench/](https://carry-games.pages.dev/trench/) | `out/trench.zip` |
| 零点暴走 | [/zero-rush/](https://carry-games.pages.dev/zero-rush/) | `out/zero-rush.zip` |
| 弧光飞驰 | [/kart/](https://carry-games.pages.dev/kart/) | `out/qqcar-online.zip` |
| 刃境 | [/duel/](https://carry-games.pages.dev/duel/) | `out/bladebound.html` |
| 裂锋 | [/riftline/](https://carry-games.pages.dev/riftline/) | `out/riftline.zip` |
| 王牌轰炸机 | [/ace/](https://carry-games.pages.dev/ace/) | `html/ace-bomber.html` |
| 刚好十秒 | [/ten/](https://carry-games.pages.dev/ten/) | `public/games/ten-second-challenge/` |
| 动物认知卡 | [/animals/](https://carry-games.pages.dev/animals/) | `out/animals.zip` |

1. 更新已有游戏时，替换表中的输入，保留同一条路径。ZIP 和文件夹需在最外层包含 `index.html`。使用相对路径，并为离线缓存使用游戏独有的名称与作用域。
2. 加入新游戏时，在 `arcade/catalog.mjs` 增加一条游戏信息，在 `scripts/arcade/stage.mjs` 的 `packages` 表登记对应本地文件，使用相同的英文小写短名。分类选项会根据目录自动生成。
3. 放入 `public/games/arcade/短名.webp` 横版封面。若需使用包内已有图片，修改 `scripts/arcade/assets.mjs` 的 `images` 映射。推荐位在 `arcade/catalog.mjs` 的 `featured` 中设置，长标题和新主图需要检查手机排版。
4. 若游戏有可读取的本机纪录，在 `arcade/records.mjs` 补充读取方式及测试。打包并逐个检查开局、返回、刷新、触屏布局。
5. `out/carry-games/` 每次构建都会替换。改动请写在源文件里，更新对应的打包输入后按[日常发布](#日常发布)操作。

## 运行边界和素材

- 弧光飞驰提供单机比赛。联机房间需要单独的 WebSocket 服务，原仓库里的 `docs/kart-online.md` 有开房步骤。裂锋支持人机对战和好友房间，好友连接取决于 PeerJS 和双方网络的 WebRTC 可达性。
- 大厅只使用静态文件，游戏资源按需加载。零点暴走首次进入可能在后台预缓存本游戏的资源。
- 大厅使用 Tomorrow 800 Italic 拉丁字体，许可随 `public/games/arcade/OFL.txt` 分发。新赛车主图和四张封面由内置 imagegen 生成，原始提示词在 `out/arcade-hero-prompt.txt` 和 `out/arcade-covers-prompt.txt`。其余封面来自项目已有的游戏素材。
- 独立源码包包含大厅源码、打包脚本、测试及重建所需的各游戏发布文件。完整游戏开发工程保留在原仓库。

