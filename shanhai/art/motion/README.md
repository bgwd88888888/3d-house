# 剑客动作库

[生成器](performances.py) 从 17 个 BVH 文件中取出动作，按支撑脚和剑刃到达目标的时刻重新对齐，输出 21 条轨道。两套行装和照影剑灵都读取 [swordwork.res](../../game/assets/characters/swordwork.res)。游戏运行时使用本地资源，不需要联网或安装 Python。

## 素材与署名

- [CMU Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/)，经 Bruce Hahne 转换为 [BVH](https://github.com/una-dinosauria/cmu-mocap)，参见[使用说明](https://github.com/una-dinosauria/cmu-mocap/blob/master/READMEFIRST.txt)。The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
- [The 100STYLE Dataset](https://www.ianxmason.com/100style/) 由 Ian Mason 发布，[数据存档](https://zenodo.org/records/8127870)署名 Ian Mason、Sebastian Starke 和 Taku Komura，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。
- [Bandai Namco Research Motiondataset 1](https://github.com/BandaiNamcoResearchInc/Bandai-Namco-Research-Motiondataset/tree/master/dataset/Bandai-Namco-Research-Motiondataset-1) 由 Bandai Namco Research Inc. 采集，采用 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)。参见 Makito Kobayashi 等人的[数据集说明](https://arxiv.org/abs/2306.08861)。

本项目对片段进行了剪裁、朝向及比例适配、镜像、平滑、混合和变速，并把动作转换成关节方向、相对位移和落脚轨迹。下表中各项保留对应上游的署名及许可。混合动作库包含非商用素材，本版供个人非商用试玩。原始 BVH 不随游戏分发。

## 片段清单

| 来源 | 文件名，省略 .bvh | 动作 |
| --- | --- | --- |
| CMU | `02_07`、`02_08` | 双手抬剑、横斩与回锋 |
| CMU | `12_04` | 太极手势用于行礼，另一段上身重心转移用于御剑 |
| CMU | `127_05`、`127_07`、`127_15` | 急停、跑步、弧线转弯 |
| CMU | `127_13`、`128_04`、`127_25` | 侧闪、俯身闪避、跳越 |
| 100STYLE | `Neutral_ID`、`Neutral_SR`、`Neutral_BR` | 待机、横移、后退 |
| Bandai Namco Research 1 | `dataset-1_walk_feminine_001`、`dataset-1_walk_normal_001` | 混合步态用于慢行 |
| Bandai Namco Research 1 | `dataset-1_bow_feminine_001` | 对礼时俯身、转肩和抬头 |
| Bandai Namco Research 1 | `dataset-1_slash_normal_001`、`dataset-1_slash_normal_002` | 竖劈、归宗起剑 |

步频由实际速度和步幅计算。腿部逆向运动学会修正角色比例和支撑脚落点。连击与格挡使用战斗时钟。格挡和对礼时，左手通过两段逆向运动学跟随剑柄，返身出剑时过渡到挥剑动作。御剑起落时，剑身会逐渐摆平并避开地面。手指、视线、御剑脚位、旋身和衣料动态由游戏实时控制。

## 重建

按上表准备文件。CMU 的编号目录用三位数字，例如 `data/002/02_08.bvh`。100STYLE 需要压缩包内的 `100STYLE/Neutral/`。Bandai Namco Research 使用第一套数据的 `data/` 目录。将所选文件直接放在一个目录中，不改文件名。

在仓库根目录运行下列命令。使用 Python 3、NumPy、SciPy 和本项目的 Godot 4.8 启动脚本。修改动作时可在 [performances.py](performances.py) 内查看每个源帧对应的归一化时间。

```sh
captures="$PWD/out/shanhai-tools/mocap"
python3 -B shanhai/art/motion/performances.py "$captures" "$captures/acts.json"
./shanhai/build/godot --headless --script ../art/motion/bake.gd -- "$captures/acts.json"
./shanhai/build/godot --headless --script ../tests/performance.gd
./shanhai/build/godot --headless --script ../tests/footing.gd
```
