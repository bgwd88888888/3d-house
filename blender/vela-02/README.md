# VELA 02 · 游隼

双座倾转涵道飞行器的概念模型。停机时机长约 8.91 米，翼展约 10.73 米。以机鼻朝 −X、Z 轴朝上为建模坐标，长度单位为米。动作按镜头表现设计，未做空气动力学仿真。

## 查看

- 在 Blender 5.2.1 打开 `vela-02.blend`，从第 1 帧按空格播放。五台摄影机通过时间线标记自动切换。工程内打包了环境贴图、合成音效及建模脚本。视口预览使用实体着色，最终光照和叶轮运动模糊请看成片。
- `vela-02.mp4` 为 12 秒横屏动画，1920 × 1080，24 fps，H.264 + 48 kHz 立体声 AAC。`renders/hero.png` 是用 Cycles 单独渲染的 4K 静帧。
- `vela-02.glb` 只包含机体和一段飞行动画，含位移、姿态、倾转、叶轮、收轮和舱门。播放时要跟随根节点，固定机位下飞机会飞出画面。场景、声音、灯光强度动画和摄影机保留在 Blender 工程中。
- 在大纲视图展开 `VELA 02   /   PEREGRINE`，隐藏 `01   /   glazing` 可以查看双座舱。选中机体根节点 `PEREGRINE   •   flight` 可调整飞行路径。每个 `Vector` 控制涵道倾角，子节点 `Impeller` 控制自转。

## 时间线

起飞镜头保留停机坪作高度参照。切到空中跟拍后，四个橙色进气环依次转向前方，尾追镜头展示转入前飞后的姿态。

| Blender 帧 | 镜头 | 动作和声音 |
| --- | --- | --- |
| 1–42 | 停机坪斜俯视 | 接通电源，依次点亮机灯、尾灯和橙色灯环 |
| 43–78 | 左前涵道特写 | 13 片扭转叶片加速，电机音高上升 |
| 79–146 | 低机位侧拍 | 垂直离地，三组轮架折入机腹，锁止声后舱门合上 |
| 147–219 | 迎面跟拍 | 前后涵道相隔 3 帧开始倾转，最终倾转 79° |
| 220–288 | 尾部追拍 | 飞行器侧倾转向，越过云层，声源拉远 |

`film.json` 中的事件从 0 开始计数，Blender 帧号要加 1。修改时长时也要同步检查摄影机、舱门和声音的时间点。

## 本地重建

在本目录执行。打开现有工程和播放视频均无需运行脚本。完整重建用到相邻 `../vela-01/source/` 的 `geometry.py` 和 `finishes.py`。这两个文件的副本也保存在工程的文本数据块中。若已手动编辑工程，请另选 `--out` 目录以保留改动。

```sh
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
python3 source/foley.py
"$BLENDER" -b --factory-startup --python-exit-code 1 -P source/build.py -- --save
"$BLENDER" -b --disable-autoexec vela-02.blend --python-exit-code 1 -P source/hero.py
FRAMES="$(mktemp -d)"
"$BLENDER" -b --disable-autoexec vela-02.blend -o "$FRAMES/v02-####" -F PNG -s 1 -e 288 -a
FFMPEG="$(python3 -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())')"
"$FFMPEG" -n -framerate 24 -start_number 1 -i "$FRAMES/v02-%04d.png" \
  -i sound/flight.wav -map 0:v:0 -map 1:a:0 -t 12 \
  -vf "scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p" \
  -c:v libx264 -preset slow -crf 14 -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:a aac -ar 48000 -b:a 256k -movflags +faststart vela-02.mp4
```

合成音效使用 Python 3.9 和 NumPy 2.0.2。编码使用 imageio-ffmpeg 0.6.0 提供的 FFmpeg 7.1。编码命令保留已有 MP4，再次导出时请选择新文件名。场景使用 Blender 自带的 `studio.exr` 环境反射贴图，由 Greg Zaal / Poly Haven 提供，采用 CC0 许可。其余机体、山体、云层、停机坪和音效均在本地生成。
