# 冰雪动物城 · 圈圈抱抱大挑战

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Live Demo](https://img.shields.io/badge/GitHub%20Pages-在线直连-2ea44f)](https://darlingtld.github.io/circle-hug-challenge/)
[![Zero Dependencies](https://img.shields.io/badge/依赖-零框架纯%20HTML5-0284c7)](./circle-hug-console.html)
[![Offline Ready](https://img.shields.io/badge/离线运行-双击即用-f59e0b)](./circle-hug-console.html)

开源的幼儿园小班互动教学课件与教室大屏控场台，面向 **24 名 3–4 岁幼儿** 的 40 分钟益智运动课。

整套项目没有前端构建依赖，打开浏览器就能上课。仓库内包含 9 站线性绘本玩具盒大屏台、7 支 24 秒 1080p 教学动画、4 支顺时针动物走圈循环短片、24 枚圣诞实图透明贴纸（红圣诞树 / 黄圣诞袜 / 蓝圣诞铃铛 / 绿圣诞雪花 × 数字 1–6）、A4 胸贴打印页和 40 分钟逐站带班手册。

## 在线体验与快速开始

### 方式一：直接用 GitHub Pages 上课（免 U 盘、免安装）

- **课程总入口**：https://darlingtld.github.io/circle-hug-challenge/
- **教室大屏互动控场台**：https://darlingtld.github.io/circle-hug-challenge/circle-hug-console.html
- **A4 胸贴与口袋速查卡打印页**：https://darlingtld.github.io/circle-hug-challenge/sticker-cards.html
- **40 分钟逐站带班手册**：[`lesson-guide.md`](./lesson-guide.md)

### 方式二：全离线带进无网教室

在 GitHub 点击 `Code → Download ZIP` 解压，或者直接克隆仓库后双击 `circle-hug-console.html` 即可离线运行。17 条童声口令与两张全屏庆典插画已经以 Base64 内嵌在单文件 HTML 里，断网也不会丢音效。

### 方式三：本地开发预览

```bash
git clone https://github.com/darlingtld/circle-hug-challenge.git
cd circle-hug-challenge
python3 -m http.server 8080
```

浏览器打开 `http://localhost:8080/` 即可查看入口页、视频与控场台。

## 核心特点

- **单手一键顺推整堂课**：底部主脉冲按钮与 `Enter` / `Space` 串联「开始走圈 → 急停滚骰揭晓 → 抱好出太阳 → 下一轮」，老师不用低头找菜单。
- **零文字遮挡的 11 支教学视频**：7 支 24 秒 1080p 示范短片与 4 支 8 秒 720p 顺时针动物走圈循环均由 `assets/video-stage.html` 确定性渲染，画布无遮挡，4 岁幼儿看画面就能跟着走。
- **全班 24 人同步行动**：图案配对与数字配对关一次亮出全班配对方案，并播放对应 1 对 1 童声口令，没有孩子干等。
- **自带 Web Audio 兜底节拍**：就算不带外部 MP3，每一站也会用内置 Web Audio 合成专属风格节拍（如 Jingle Bells 铃铛音型、Do-Re-Mi 上行音阶），随时拖入自定义音频就能覆盖。

## 界面预览

| 聚光灯魔法骰子（停走自动快滚揭晓） | 第一关 · 具象计数小朋友 + 单手出太阳 |
| :---: | :---: |
| ![魔法骰子](./assets/previews/01-magic-dice.jpg) | ![按人数抱一抱](./assets/previews/02-count-buddies.jpg) |
| **第三关 · 全班 24 人同步配对（红心桥 + 1对1语音）** | **第九站 · 5 颗星全亮解冻冰雪城堡** |
| ![图案找朋友](./assets/previews/03-pattern-pairs.jpg) | ![城堡解冻庆典](./assets/previews/04-castle-thaw.jpg) |

## 4 款圣诞实图胸贴（× 数字 1–6，共 24 枚）

| 红圣诞树（1–6） | 黄圣诞袜（1–6） | 蓝圣诞铃铛（1–6） | 绿圣诞雪花（1–6） |
| :---: | :---: | :---: | :---: |
| <img src="./assets/stickers/red-tree-plain.png" width="84" alt="红圣诞树" /> | <img src="./assets/stickers/yellow-stocking-plain.png" width="84" alt="黄圣诞袜" /> | <img src="./assets/stickers/blue-bell-plain.png" width="84" alt="蓝圣诞铃铛" /> | <img src="./assets/stickers/green-snowflake-plain.png" width="84" alt="绿圣诞雪花" /> |

**人数浮动规则**：24 人发满 `1–6`。20 人收起四色 6 号（`1–5`）。16 人收起四色 5、6 号（`1–4`）。实到奇数时，由 1 位老师佩戴 `sticker-cards.html` 里的百搭队长牌补位，保证零落单。

## 40 分钟 9 站线性课堂流程

| 站点 | 环节与时长 | 动物走法 & 循环视频 | 分段 BGM（9 站一关一曲、零重复） | 核心机制与示范短片 |
| :---: | --- | --- | --- | --- |
| 1 | **热身 · 认识小贴纸**（0–5m） | 🐧 小企鹅摇摆走（`walk-01`） | *Jingle Bells* | 先认 4 款纯图案 → 再按 C5–A5 音阶认数字 1–6 → 练 `R` 变身小雪人（`01-warmup.mp4`） |
| 2 | **第一关 · 按人数抱一抱**（5–13m） | 🐰 小兔子轻轻跳（`walk-02`） | *Waka Waka* | 前 2 轮 `2–4 人`、第 3 轮起解锁 `2–6 人`，大数字配等量弹跳计数小朋友头像（`02-count-hug.mp4`） |
| 3 | **第二关 · 一样图案抱一抱**（13–18m） | 🦊 小狐狸踮脚走（`walk-03`） | *Try Everything* | 第 1 轮直亮 4 座圣诞徽章岛，第 2 轮起叠花式抱姿骰子（`03a-color-same.mp4`） |
| 4 | **🧊 中场休息 1**（18–19m） | 吹雪花呼吸环 | 《虫儿飞》童声舒缓曲 | 60 秒 8s 同步 SVG 呼吸进度环，可一键跳过 |
| 5 | **第三关 · 图案找朋友**（19–24m） | 🦊 小狐狸踮脚走（`walk-03`） | *Dai Dai* | 全班 24 人同时配对（3 套双组方案洗牌轮换 + 1 对 1 同步播报，`03b-color-pair.mp4`） |
| 6 | **第四关 · 一样数字抱一抱**（24–29m） | 🐻 小熊拍肚大步走（`walk-04`） | *Do-Re-Mi* | 第 1 轮直亮 1–6 六座数字岛，第 2 轮起叠花式抱姿骰子（`04a-num-same.mp4`） |
| 7 | **🧊 中场休息 2**（29–30m） | 吹雪花呼吸环 | 薛之谦《天外来物》 | 60 秒喝水揉膝盖，准备冲刺最后一关 |
| 8 | **第五关 · 数字找朋友**（30–35m） | 🐻 小熊拍肚大步走（`walk-04`） | *Let It Go* | 全班 3 列同步配对（`1↔2/3↔4/5↔6` 等 3 套方案 + 精确语音，`04b-num-pair.mp4`） |
| 9 | **🏰 放松 · 解冻冰雪城堡**（35–40m） | 深呼吸吹雪花 | 薛之谦《在那天回不去的路上》 | 呼吸平复心率 → 点亮第 5 颗星全屏烟花礼花大合影（`05-cooldown.mp4`） |

## 课前 3 分钟准备

1. **打印胸贴**：打开 `sticker-cards.html` 按 A4 彩色打印并裁切 24 张胸贴（另含 2 张老师百搭牌与口袋速查卡）。
2. **确认音乐**：`music/` 目录已自带 9 首裁去前奏的 MP3 与 `*.orig.mp3` 备份，克隆即可直接播。想换自己班里常听的曲子，点课件右上角 `⚙️ → 🎵 音乐管理` 拖拽导入就能即时覆盖。就算删空 `music/`，各站内置节拍兜底也会自动顶上。
3. **全屏打开控场台**：用 Chrome 或 Safari 全屏打开 `circle-hug-console.html`，按底部脉冲主按钮（`▶ 开始走圈 → ⏹ 停！揭晓 → ☀️ 抱好啦！出太阳 → ▶ 下一轮走圈`）或键盘快捷键顺推整堂课。

## 快捷键速查

| 按键 | 功能 | 按键 | 功能 |
| :---: | --- | :---: | --- |
| `Enter` | 沿当前站点推荐主流程一步顺推 | `S` | 触发「☀️ 抱好啦！出太阳」撒花并点亮城堡星 |
| `Space` | 开始走圈 / 急停自动滚骰揭晓 | `R` | 触发「❄️ 变身小雪人」全屏急停召回 |
| `P` | 播放或暂停本段 24 秒示范动画 | `B` | 打开 60 秒「坐下吹雪花」微休浮层 |
| `F` / `Esc` | 动画全屏影院放大 / 关闭当前浮层 | `T` | 显示或隐藏老师话术小抄浮层 |
| `M` | 提前打开聚光灯魔法骰子 | `V` / `←` `→` | 一键静音 / 切换 9 大课堂站点 |

## 二次开发与重新打包

项目不依赖 npm 第三方包，维护脚本只用到 Node.js 18+、`ffmpeg` 和本机 Chrome（重渲染视频时通过 CDP 截取 Canvas 帧，可用 `CHROME_BIN` 指定浏览器路径）。

```bash
# 修改 assets/cue-*.mp3 或 assets/scene-*.jpg 后，重新把离线资源 Base64 内嵌进单文件控场台
node assets/build-media.mjs --bundle

# 生成 112 BPM 无版权马林巴巡逻音轨 assets/bgm-patrol.mp3
node assets/build-media.mjs

# 从 assets/video-stage.html 重新渲染全部 11 支教学/走圈视频（也可传单个 clip id，如 01-warmup）
node assets/render-videos.mjs
node assets/render-videos.mjs 01-warmup walk-01-penguin

# 从 4 张 2048x2048 原图重新抠出 24 枚透明贴纸（目录下放 red-tree.jpg 等四张图）
node assets/extract-stickers.mjs /path/to/sticker-sheets
```

## 目录结构

```text
.
├── index.html                   # GitHub Pages 课程总入口页
├── circle-hug-console.html      # 9 站绘本玩具盒大屏互动控场台（单文件离线版）
├── sticker-cards.html           # A4 打印页：24 枚圣诞胸贴 + 2 枚百搭牌 + 口袋小抄
├── lesson-guide.md              # 40 分钟小班逐站带班手册与应急锦囊
├── LICENSE                      # MIT 开源协议
├── CONTRIBUTING.md              # 参与贡献与本地开发指南
├── .github/                     # Issue 与 Pull Request 模板
├── music/
│   ├── s0..s8-*.mp3             # 9 首无前奏分段 BGM + *.orig.mp3 备份（非 MIT 授权，见下方声明）
│   └── README.md                # 9 站一关一曲无前奏 BGM 裁切点与曲目说明
├── videos/
│   ├── 01-warmup.mp4 .. 05-cooldown.mp4     # 7 支 24s 1080p H.264 + AAC 教学短片
│   └── walk-01-penguin.mp4 .. walk-04-bear.mp4  # 4 支 8s 720p 无声顺时针走圈循环
└── assets/
    ├── video-stage.html         # 11 支课堂动画的确定性 Canvas 渲染舞台
    ├── render-videos.mjs        # 无头 Chrome + ffmpeg 视频批量渲染脚本
    ├── build-media.mjs          # 无版权节拍合成与离线 Base64 打包脚本
    ├── extract-stickers.mjs     # 贴纸边界 BFS 透明抠图脚本
    ├── postprocess-omni.mjs     # 历史两段式视频后期叠层脚本
    ├── stickers/                # 24 张带数字 + 4 张纯图案透明 RGBA 圣诞贴纸（512×512 PNG）
    ├── previews/                # README 界面预览截图
    ├── cue-*.mp3                # 17 条课堂口令与精确配对播报童声
    ├── stage-vo-*.mp3           # 14 条教学动画分镜旁白
    ├── elsa-sprite.png          # 教学动画角色立绘
    └── scene-{freeze,award}.jpg / video-bg-{snow,thawed}.jpg  # 场景与背景插画
```

## 参与贡献

很欢迎幼儿园老师、早教从业者和开发者提交改进。

- 发现教室大屏排版异常、音效卡顿或浏览器兼容问题，请通过 [Bug 反馈模板](https://github.com/darlingtld/circle-hug-challenge/issues/new?template=bug_report.md) 提交 Issue。
- 想扩展中大班版本、换成春节/动物园/海底世界主题贴纸、增加蓝牙翻页笔快捷键或新玩法，欢迎提交 [功能建议](https://github.com/darlingtld/circle-hug-challenge/issues/new?template=feature_request.md) 或直接发起 Pull Request。
- 详细开发约定与自查清单请阅读 [`CONTRIBUTING.md`](./CONTRIBUTING.md)。

## 开源协议与第三方版权声明

### 开源协议

本项目的源代码（HTML / CSS / JavaScript）、维护脚本（`assets/*.mjs`）、带班手册（`lesson-guide.md`）以及原创排版与打印模板均采用 [**MIT License**](./LICENSE) 开源，你可以自由使用、修改、二次创作与分享。

### 第三方素材与音频版权声明

- **`music/` 目录下的商业背景音乐（`s0..s8-*.mp3` 与 `*.orig.mp3`）不在 MIT 协议授权范围内**。这些音轨的版权归原作者与唱片公司所有，当前仅保留用于个人及非商业课堂演示。
- 如果你需要公开再分发本项目、部署到公共商业环境或制作衍生发行版，请自行移除 `music/*.mp3`。控场台内置了各站专属 Web Audio 合成节拍兜底，也支持通过右上角 `⚙️ → 🎵 音乐管理` 导入你拥有合法授权或无版权的本地音乐。
- 课堂故事线及视觉素材中涉及的第三方角色形象或商标元素同样归原权利方所有，不包含在本仓库的 MIT 授权范围内。如需商业分发，建议替换为自绘原创角色与贴纸。
