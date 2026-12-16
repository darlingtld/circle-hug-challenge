# 课堂分段背景音乐放置指南

将本地准备好的 **9 首无前奏商用歌曲**放进本目录（`music/`），打开 `circle-hug-console.html` 即可按站点自动识别加载；也可以不放目录，直接点课件右上角 **`⚙️ → 🎵 音乐管理`**，把本地音频一次性拖进浏览器导入。

| 约定文件名 | 歌曲 | 对应课堂站点（9 站一关一曲、零重复） |
| --- | --- | --- |
| `s0-jingle-bells.mp3` | 《Jingle Bells》欢快英文圣诞儿歌 | 第 1 站 · 热身导入 · 认识小贴纸（0-5m） |
| `s1-waka-waka.mp3` | Shakira《Waka Waka》(2010 世界杯主题曲) | 第 2 站 · 第一关 · 按人数抱一抱（5-13m） |
| `s2-try-everything.mp3` | Shakira《Try Everything》(疯狂动物城主题曲) | 第 3 站 · 第二关 · 一样图案抱一抱（13-18m） |
| `s3-chong-er-fei.mp3` | 《虫儿飞》童声合唱舒缓版 | 第 4 站 · 中场休息 1 · 吹雪花喘口气（18-19m） |
| `s4-dai-dai.mp3` | Shakira & Burna Boy《Dai Dai》(2026 世界杯主题曲) | 第 5 站 · 第三关 · 图案找朋友（19-24m） |
| `s5-do-re-mi.mp3` | 《Do-Re-Mi》音乐之声经典英文合唱版 | 第 6 站 · 第四关 · 一样数字抱一抱（24-29m） |
| `s6-tian-wai-lai-wu.mp3` | 薛之谦《天外来物》官方音源 | 第 7 站 · 中场休息 2 · 吹雪花喝口水（29-30m） |
| `s7-let-it-go.mp3` | 《Let It Go》(冰雪奇缘主题曲) | 第 8 站 · 第五关 · 数字找朋友（30-35m） |
| `s8-na-tian-lu-shang.mp3` | 薛之谦《在那天回不去的路上》Official MV | 第 9 站 · 放松总结 · 解冻冰雪城堡（35-40m） |

## 前奏裁切记录

九首均已裁掉前奏，按下「开始走圈」即进主体；原始完整版保留为同目录 `*.orig.mp3`（同样被 `.gitignore` 忽略），想换裁切点随时可从原文件重裁。

| 文件 | 裁掉前奏 | 切入点与首句歌词 |
| --- | --- | --- |
| `s0-jingle-bells.mp3` | 9.25s | 主歌第一句进（"Dashing through the snow…"） |
| `s1-waka-waka.mp3` | 19.1s | 鼓 fill 收尾、第一句 "Tsamina mina" 进 |
| `s2-try-everything.mp3` | 15.05s | 主歌第一句进（"I messed up tonight…"） |
| `s3-chong-er-fei.mp3` | 9.45s | 童声合唱第一句进（"黑黑的天空低垂…"） |
| `s4-dai-dai.mp3` | 11.55s | 裁掉开头 "Shakira, we are ready!" 助威口号与过渡重击，从主歌伴奏第一拍无缝切入 |
| `s5-do-re-mi.mp3` | 1.85s | 跳过管弦前奏与念白，直接从音阶唱名进（"So do, la, fa, mi…"） |
| `s6-tian-wai-lai-wu.mp3` | 33.65s | 钢琴前奏收尾、人声第一句进（"你像天外来物一样…"） |
| `s7-let-it-go.mp3` | 12.7s | 主歌人声进（"The snow glows white…"） |
| `s8-na-tian-lu-shang.mp3` | 46.9s | 钢琴前奏收尾、人声第一句进 |

每首另加 0.12s–0.15s 淡入与结尾 0.4s 淡出，循环接缝不炸音。

> 说明：为避免公开 GitHub 仓库触发商用音乐版权风险，`.gitignore` 已自动忽略 `music/*.mp3`、`*.m4a`、`*.wav` 等音频文件。未放置本地音频时，课件会自动为每一站播放风格各异的专属内置节拍兜底（如 Jingle Bells 铃铛音型、Do-Re-Mi 上行音阶），绝不冷场。
