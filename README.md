# Gemini Evolution: 1.0 to Periodic Table (`gemini-evolution-film`)

一支约 **1 分 59 秒（119 秒）**的纯代码动态图形与数据艺术短片（`1920×1080`，120 BPM，默认 `30fps`，支持 `--fps 60`）。

全片零外部图片、视频、字体或音频素材——所有画面均由原生 **HTML5 Canvas 2D** 确定性纯函数逐帧绘制，全部配乐与音效均由纯 JS 离线 DSP 合成器实时/离线生成。

![Contact Sheet](out/contact-sheet.png)

## 亮点特性

- **100% 确定性渲染管线**：严禁 `Math.random()` / `Date.now()`，所有粒子、网格与纹理均由固定种子 PRNG（`src/kit/prng.mjs`）驱动，支持 SHA-256 逐比特确定性校验（`npm run check`）。
- **18 段完整叙事与三阶段色彩弧线**：
  - **Intro（5s）**：深空网格 × 羊皮纸质感，《大模型炼金术编年史》开篇。
  - **第 1–5 幕（拓荒蓝图期）**：Gemini 1.0 原生多模态与场记板剪刀手、1.5 Pro 百万字大海捞针、1.5 Flash 按需动脑降价与披萨加胶水梗、Project Astra / 2.0 Flash 实时通话找眼镜、Deep Research 自动翻 48 页写研报。
  - **第 6–10 幕（爆发、波普与入冬低谷）**：2.5 Pro 登顶与一句话弹球游戏、Veo 3 音画同步与数学奥赛金牌、Nano Banana 四宫格手办与 AI 控屏拖走整幕、Gemini 3 四分裂组队干活、3.5/3.8 自动快进视频与随后被 GPT-6.1sol / Claude Opus 5.5 抢走风头的冬日低谷。
  - **第 11–16 幕 + Outro（元素周期表翻盘与“极其猫”封神）**：撞碎版本号翻牌器、18 号氩（Argon）超长输出与服役两月光荣退休、6 号碳（Carbon）3D 金刚石晶格深度思考、1 号氢（Hydrogen）毫秒闪电战、10 号霓虹（Neon）骑车鹈鹕与高颜值网页、四大元素合体 + 0.39 秒 Gemini 4 Live 暖金“极其猫”徽章，以及 90 格完整 18×7 元素周期表展墙尾声。
- **5 种 120 BPM 编排转场**：双离屏画布 `0.50s`（1 拍）丝滑合成（斜切流光推镜、光谱光圈星门、拖屏无缝叠化、暗场/金光破局、拉远回望叠化）。
- **单一事实来源离线 DSP 配乐**：`audio/synth.mjs` 纯 JS 合成全长 119 秒 48kHz 立体声原创主题旋律与关键音效，同时供浏览器交互预览与 FFmpeg 成片压制使用，零音画漂移。

## 目录结构

```text
├── index.html             # 浏览器交互预览页
├── src/
│   ├── beat/timeline.mjs  # 120 BPM 时间轴与缓动曲线
│   ├── kit/               # 确定性 PRNG、安全区排版、fitText、几何矢量图标与 UI 套件
│   ├── rig/spark.mjs      # 参数化双子轨道四芒星主角与贯穿基准线
│   ├── main/renderer.mjs  # 总调度器与 5 种双画布编排转场
│   ├── preview/app.mjs    # 预览控制器（播放/拖拽/逐帧/跳转/AudioBuffer 同步）
│   └── scenes/            # intro.mjs, scene01.mjs ~ scene16.mjs, outro.mjs
├── audio/                 # 纯 JS 离线 DSP 合成器与 WAV 导出器
├── briefs/                # 各幕视觉构图与配乐简报
├── tools/                 # server / shot / sheet / check / render / encode
└── out/
    ├── gemini-history.mp4 # 1920x1080 H.264 + AAC 成品视频
    └── contact-sheet.png  # 全片 54 帧三节拍接触表
```

## 快速开始

需要 Node.js 20+ 与本机 Chrome / Edge（渲染脚本会自动探测浏览器路径，并内置 `ffmpeg-static`）。

```bash
# 安装依赖
npm install

# 启动本地浏览器交互预览（带实时同步配乐与逐帧控制）
npm run dev

# 运行确定性像素哈希校验
npm run check

# 重新生成 54 帧三节拍接触表 (out/contact-sheet.png)
npm run sheet

# 渲染默认 30fps 1080p 成片 (out/gemini-history.mp4)
npm run render

# 渲染 60fps 高帧率版本
node tools/render.mjs --fps 60 --workers 6 --out out/gemini-history-60fps.mp4
```
