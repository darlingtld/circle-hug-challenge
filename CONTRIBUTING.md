# 参与贡献

欢迎老师、家长和开发者一起把这套幼儿园互动课件做得更好用。不管是修掉某台教室投影仪上的排版问题，还是补充新主题贴纸、替换语音口令、分享真实带班经验，都很欢迎提 Issue 或 Pull Request。

## 本地运行

项目没有构建框架依赖，直接起一个静态文件服务就能预览全部页面和视频：

```bash
git clone https://github.com/darlingtld/circle-hug-challenge.git
cd circle-hug-challenge
python3 -m http.server 8080
```

在浏览器打开 `http://localhost:8080/` 查看总入口，或直接访问 `http://localhost:8080/circle-hug-console.html` 调试教室大屏控场台。

## 资源重新打包与视频渲染

项目里的 3 个维护脚本全部位于 `assets/` 目录，运行前需要本机安装 Node.js 18+ 与 `ffmpeg`（重渲染视频还需要本机 Google Chrome，或通过 `CHROME_BIN` 指定可执行文件路径）。

| 场景 | 命令 | 说明 |
| --- | --- | --- |
| 重新打包离线控场台 | `node assets/build-media.mjs --bundle` | 修改 `assets/cue-*.mp3` 或 `assets/scene-*.jpg` 后，把音频与插画重新以 Base64 内嵌进 `circle-hug-console.html` |
| 重新生成无版权马林巴 BGM | `node assets/build-media.mjs` | 合成 112 BPM 巡逻节拍音轨 `assets/bgm-patrol.mp3`，供教学动画混音使用 |
| 重渲染教学动画与走圈循环 | `node assets/render-videos.mjs [clip-id]` | 从 `assets/video-stage.html` 确定性渲染全部 11 支视频，或只传单个片段名（如 `01-warmup`、`walk-01-penguin`） |
| 从四张大图抠出 24 枚贴纸 | `node assets/extract-stickers.mjs <sheet-dir>` | 目录下需放 `red-tree.jpg`、`yellow-stocking.jpg`、`blue-bell.jpg`、`green-snowflake.jpg` |

## 提 PR 前的自查清单

1. **大屏可读性与防遮挡**：在 `1280×720` 与 `1920×1080` 两个常见教室分辨率下切一遍 9 个站点，确认字号清晰、按钮不叠字、视频画布无文字遮挡。
2. **全离线可用**：直接用 `file://` 双击打开 `circle-hug-console.html`，确认无外链资源报错，缺失 `music/*.mp3` 时各站内置节拍仍能正常发声。
3. **不带入本地隐私与侵权音频**：脚本里不要写死个人目录路径，PR 中也不要新增未授权的商业音乐或有版权争议的第三方素材。
4. **文档同步**：改动快捷键、站点流程或目录结构时，顺手把 `README.md`、`index.html` 与 `lesson-guide.md` 同步更新。

## 版权提醒

本仓库的代码与原创教学资源按 [MIT License](./LICENSE) 开源。提交的代码与素材需由你自己创作或拥有合法分发权。如果你只打算在自己班里换本地音乐，直接在控场台右上角 `⚙️ → 🎵 音乐管理` 拖拽导入即可，不需要把音频提交到公共仓库。
