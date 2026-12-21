# 最后的护航 / LAST ESCORT

战区撤离中的渡鸦一号载着 47 名伤员。无线电里一直回答它的猎鹰，在最后一次交锋后突然安静下来。

## 播放

- [4K 成片](Last-Escort-4K.mp4) 为 3840 × 1608，约 2.39∶1，24 fps，时长 60 秒，共 1,440 帧。中文字幕已合成进画面。
- [轻量版](Last-Escort-1920.mp4) 为 1920 × 804，保留同一条英文立体声音轨。两版均为 H.264、BT.709 和 48 kHz AAC。
- [中英文对白稿](last-escort.srt) 可用于改剪，播放时无需重复加载。
- [封面](Last-Escort.jpg) 取自正片第 1,204 帧。

## 编辑

在 Blender 5.2.1 LTS 打开 [Last-Escort.blend](Last-Escort.blend)。让 4K MP4 与工程保持在同一目录。

**01 | Flight** 保留三维模型、座舱、河谷、编队、螺旋桨、襟副翼、弹射座椅和摄影机。选摄影机视图，从第 1 帧播放。时间线标记切换 29 台摄影机，每个镜头独立调度。根物体 Falcon 是护航机，Bandit 是追击机，Raven 是运输机。镜头间会切换位置和显隐。工程中打包了天空、岩石纹理和音频。

**02 | Picture lock** 供剪辑。切换到此场景后打开视频序列编辑器，第 1 通道将同目录的 4K 成片分成 29 段。第 2 通道为最终混音。单独调整声音时先静音第 2 通道，再启用第 3 至第 5 通道的对白、音效和音乐。替换画面后需更新对应片段。

飞机是参照双发战斗机和四发运输机外形设计的原创模型。飞行和交战是为镜头设计的动画。Blender 工程提供场景和动画，Cycles 用于初期试帧。成片以 Blender 导出的网格、摄影机和逐帧变换为基础，使用本机 Metal 完成主渲染与合成。机身编号、磨损、烟火、云层、曳光、运动模糊、最终色彩和字幕在这个阶段加入。直接用 Blender 渲染第一个场景会看到基础三维画面。

## 段落

| 时间 | 画面 |
| --- | --- |
| 00–06 秒 | 从燃烧的工业区升起，运输机掠过河面 |
| 06–13 秒 | 蓝灰战机接近，曳光弹击中运输机左翼 |
| 13–20 秒 | 猎鹰横切进画面，转入追逐 |
| 20–32 秒 | 沿河谷追逐，贴翼跟拍，短促交火 |
| 32–41 秒 | 爬升入云，迎面交错，猎鹰受损 |
| 41–51 秒 | 云层上方再次交锋，弹射和爆炸 |
| 51–60 秒 | 左舷窗边重新出现护航机，敬礼后返航 |

## 从工程导出

在本目录运行。制作环境为 Apple M4、macOS、Blender 5.2.1 LTS、Xcode 命令行工具、Python 3.9.6、NumPy 2.0.2、SciPy 1.13.1、Pillow 11.3.0、imageio-ffmpeg 0.6.0 和 FFmpeg 7.1。多重采样用到 Apple GPU 的 Metal 支持。合成字幕时使用本机冬青黑体和 Avenir Next Condensed。字体文件未随工程分发。

修改完三维场景并保存副本后，可以从该副本重新导出。以下命令默认使用交付的工程。缓存写入临时目录，另存为新版 MP4。若改动时间或添加模型，请同时检查导出脚本中的物体分组和电影时间线。渲染器使用静态网格和逐帧刚体变换，不会读取任意 Blender 材质节点或形变修改器。

```sh
export BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
CACHE="$(mktemp -d)"
bash source/prepare.sh "$CACHE" Last-Escort.blend
bash source/render.sh "$CACHE" Last-Escort-v2.mp4
```

`film.json` 统一记录剪辑点、对白、音效事件和帧率，影片从 0 计帧，Blender 帧号需要加 1。造型与场景脚本在 `source/geometry.py`、`aircraft.py`、`cabin.py` 和 `valley.py`。运镜见 `flight.py`，特效见 `effects.py`，合成与调色见 `film.metal`。如果希望从脚本重新生成三维场景，可以在导出前运行以下命令，并把 prepare.sh 的第二个参数改为生成的新工程。

```sh
"$BLENDER" -b --factory-startup --python-exit-code 1 -P source/build.py -- "$CACHE/flight-v2.blend"
```

如需打包新剪辑，先确保新电影已生成，再在当前目录运行以下命令。

```sh
"$BLENDER" -b --disable-autoexec "$CACHE/flight-v2.blend" --python-exit-code 1 -P source/package.py -- Last-Escort-v2.mp4 Last-Escort-v2.blend
"$BLENDER" -b --disable-autoexec Last-Escort-v2.blend --python-exit-code 1 -P source/check.py
```

## 音频与外部素材

- `sound/dialogue.wav` 是英文合成对白干声。`radio.wav` 包含无线电处理。`effects.wav` 与 `score.wav` 为原创程序合成音效和配乐。`mix.wav` 是立体声混音。使用已有干声即可重建声音，运行 `python3 source/audio.py` 会替换本目录的分轨和混音，请在副本中操作。
- 合成对白使用 [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) 的 [ONNX 版](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX)，模型卡标注 Apache-2.0，音色为 bm_george 和 am_fenrir。权重未打包。可选的 `source/radio.py` 通过 ONNX Runtime 1.19.2 读入模型目录中的 `model_quantized.onnx`、`bm_george.bin`、`am_fenrir.bin` 和来自 kokoro-onnx 0.4.9 配置文件的 `vocab.json`。该脚本会重新合成并替换干声。
- 天空使用 Sergej Majboroda 与 Jarod Guest 的 [Industrial Sunset (Pure Sky)](https://polyhaven.com/a/industrial_sunset_puresky)，岩壁使用 Rob Tuytel 的 [Aerial Rocks 02](https://polyhaven.com/a/aerial_rocks_02)。两份资产按 [Poly Haven CC0](https://polyhaven.com/license) 提供。
- 导演流程与技术复核参考 Carry Motion Film。随附相关 [MIT 许可](LICENSE-JUNERDD.txt)。

## 成片复核

两版均已分别用 FFmpeg 和 macOS AVFoundation 完整解码。两版都是 1,440 帧，时间戳最大误差 0 ms，音视频头尾对齐。将 AAC 解码结果与混音 WAV 比较，16 个事件窗口均未检测到偏移。集成响度为 −13.65 LUFS，真峰值为 −2.72 dBTP。

已分段试听编码后的全程音轨，抽查了 29 个镜头的切点、九处对白字幕、命中与爆炸的连续帧以及片尾。没有进行全片实时连续观看。重新打开工程后核对了镜头标记、纹理和声音，并从第二个场景回读了两个镜头。
