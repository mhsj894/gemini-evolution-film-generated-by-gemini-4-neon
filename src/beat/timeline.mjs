/**
 * Master beat-locked timeline & deterministic easing curves.
 * 120 BPM -> 1 beat = 0.5s, 1 bar (4/4) = 2.0s. Total duration = 119.0s (59.5 bars).
 */

export const FPS_DEFAULT = 30;
export const BPM = 120;
export const BEAT_SEC = 0.5;
export const BAR_SEC = 2.0;
export const TOTAL_DURATION = 119.0;
export const TOTAL_BARS = 59.5;

export function clamp(v, min = 0, max = 1) {
  return v < min ? min : (v > max ? max : v);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function invLerp(a, b, v) {
  if (a === b) return 0;
  return clamp((v - a) / (b - a), 0, 1);
}

export function smoothstep(edge0, edge1, x) {
  const t = invLerp(edge0, edge1, x);
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t) {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInCubic(t) {
  const x = clamp(t, 0, 1);
  return x * x * x;
}

export function easeInOutCubic(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutBack(t, s = 1.70158) {
  const x = clamp(t, 0, 1) - 1;
  return 1 + (s + 1) * x * x * x + s * x * x;
}

export function easeOutExpo(t) {
  const x = clamp(t, 0, 1);
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

export function easeInOutQuart(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}

export function easeOutElastic(t) {
  const x = clamp(t, 0, 1);
  if (x === 0 || x === 1) return x;
  const c4 = (2 * Math.PI) / 3;
  return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * c4) + 1;
}

export function spring(t, stiffness = 12, damping = 4.5) {
  const x = Math.max(0, t);
  if (x === 0) return 0;
  return 1 - Math.exp(-damping * x) * (Math.cos(stiffness * x) + (damping / stiffness) * Math.sin(stiffness * x));
}

const SCENE_SPECS = [
  {
    era: '2023.12 · Gemini 1.0',
    title: '天生听看读全能，与“剪刀石头布”翻车',
    label: '01 · Gemini 1.0',
    phase: 1,
    accent: '#4285F4',
    subtitle: '当对手还在东拼西凑外挂功能时，Gemini 1.0 天生就能同时听、看、读。',
  },
  {
    era: '2024.02 · Gemini 1.5 Pro',
    title: '超长记忆力：一口气看完电影“大海捞针”',
    label: '02 · 1.5 Pro',
    phase: 1,
    accent: '#34A853',
    subtitle: '超强记忆力登场：一口气读完整部电影与海量资料，关键细节一个不漏。',
  },
  {
    era: '2024.05 · Gemini 1.5 Flash',
    title: '按需动脑降价九成，与发布会狂喊 AI 梗',
    label: '03 · 1.5 Flash',
    phase: 1,
    accent: '#FBBC05',
    subtitle: '会挑重点按需动脑，速度飞快且价格直降九成，发布会狂喊 AI 梗爆红全网。',
  },
  {
    era: '2024.05–12 · Project Astra & 2.0 Flash',
    title: '实时视频通话，一眼记住眼镜放哪了',
    label: '04 · Astra & 2.0',
    phase: 1,
    accent: '#4285F4',
    subtitle: '戴上智能眼镜就能像真人一样实时视频聊天，连眼镜放哪了都记得一清二楚。',
  },
  {
    era: '2024.12–2025.02 · 2.0 Thinking & Deep Research',
    title: '先思考打草稿，再自动翻网页写报告',
    label: '05 · Deep Research',
    phase: 1,
    accent: '#EA4335',
    subtitle: '学会动笔前先打草稿推敲，还会自己翻遍上百个网页整理出带出处的报告。',
  },
  {
    era: '2025.03 · Gemini 2.5 Pro',
    title: '写代码逆袭登顶全球第一，一句话做游戏',
    label: '06 · 2.5 Pro',
    phase: 2,
    accent: '#FBBC05',
    subtitle: '写代码能力突然开窍，逆袭登顶全球第一，一句话就能直接做出完整小游戏。',
  },
  {
    era: '2025.05–06 · Veo 3 & 2.5 Deep Think',
    title: '告别无声 AI 视频，画面声音一次生成',
    label: '07 · Veo 3',
    phase: 2,
    accent: '#00D4FF',
    subtitle: '告别只能无声播放的 AI 视频：Veo 3 第一次让画面、对白和环境音效同步生成。',
  },
  {
    era: '2025.08–10 · Nano Banana & Computer Use',
    title: '怎么改图都不走样的香蕉手办，还能自己点鼠标',
    label: '08 · Nano Banana',
    phase: 2,
    accent: '#FFE047',
    subtitle: 'Nano Banana 怎么改造型都不走样引爆手办热潮，紧接着 AI 还能自己看屏点鼠标。',
  },
  {
    era: '2025.11 · Gemini 3 & Antigravity',
    title: 'AI 组队自己干活：写代码、测试、修 Bug 全包',
    label: '09 · Gemini 3',
    phase: 2,
    accent: '#2DFF8F',
    subtitle: 'Gemini 3 开启 AI 组队干活时代：写代码、跑测试、修 Bug 全流程自己包办。',
  },
  {
    era: '2026.05–09 · Gemini 3.5 / 3.8 与入冬低谷',
    title: '自动快进找视频画面，与随后的沉寂低谷',
    label: '10 · 3.5/3.8 低谷',
    phase: 2,
    accent: '#8B9BB4',
    subtitle: '学会在长视频里自动快进找画面后，双子星却突然沉寂，经历长达数月的低谷。',
  },
  {
    era: '2026.10 · 绝境翻盘：版本号终结',
    title: '不卷版本号了！掀翻牌桌拿出元素周期表',
    label: '11 · 周期表开启',
    phase: 3,
    accent: '#FFB830',
    subtitle: '被 GPT-6.1sol 和 Claude Opus 5.5 夹击至角落后，它直接掀翻牌桌拿出元素周期表。',
  },
  {
    era: '2026.10 · Gemini 4 Argon · 18 Ar',
    title: '18 号元素 氩：超长一口气写完，可惜只上线两月',
    label: '12 · 18 Ar Argon',
    phase: 3,
    accent: '#7B61FF',
    subtitle: '18 号元素“氩”专治写到一半偷懒省略，能一口气完整写完超长内容，可惜只上线两月。',
  },
  {
    era: '2026.11 · Gemini 4 Carbon · 6 C',
    title: '6 号元素 碳：像金刚石一样硬核的深度思考',
    label: '13 · 6 C Carbon',
    phase: 3,
    accent: '#E8F4FF',
    subtitle: '6 号元素“碳”像金刚石一样硬核缜密，反复推演核对，专攻最难的数学和科研题。',
  },
  {
    era: '2026.11 · Gemini 4 Hydrogen · 1 H',
    title: '1 号元素 氢：宇宙最轻，反应快到按毫秒算',
    label: '14 · 1 H Hydrogen',
    phase: 3,
    accent: '#FF2A85',
    subtitle: '1 号元素“氢”是宇宙最轻的元素，反应快到按毫秒算，眨眼就办完上百件小任务。',
  },
  {
    era: '2026.11 · Gemini 4 Neon · 10 Ne',
    title: '10 号元素 霓虹：高颜值设计与创意编程大师',
    label: '15 · 10 Ne Neon',
    phase: 3,
    accent: '#FF4D1A',
    subtitle: '10 号元素“霓虹”主打高颜值设计与创意编程，一笔画出骑车鹈鹕，瞬间展开精致网页。',
  },
  {
    era: '2026.12 · 智能管家 × Gemini 4 Live',
    title: '四大元素合体 + 0.39 秒极速对话，喜提“极其猫”',
    label: '16 · 极其猫加冕',
    phase: 3,
    accent: '#FFB830',
    subtitle: '四大元素合体分工，加上 0.39 秒极速看屏对话，全网直接封神昵称——“极其猫”！',
  },
];

export const SCENES = [
  {
    id: 'intro',
    index: 0,
    label: 'Intro · 序章',
    era: '序幕',
    title: '大模型炼金术编年史',
    startSec: 0,
    endSec: 5,
    startBar: 0,
    bars: 2.5,
    phase: 1,
    accent: '#4285F4',
    subtitle: '',
  },
  ...SCENE_SPECS.map((spec, idx) => {
    const i = idx + 1;
    const numStr = String(i).padStart(2, '0');
    return {
      id: `scene${numStr}`,
      index: i,
      label: spec.label,
      era: spec.era,
      title: spec.title,
      startSec: 5 + (i - 1) * 6,
      endSec: 5 + i * 6,
      startBar: 2.5 + (i - 1) * 3,
      bars: 3,
      phase: spec.phase,
      accent: spec.accent,
      subtitle: spec.subtitle,
    };
  }),
  {
    id: 'outro',
    index: 17,
    label: 'Outro · 元素周期表',
    era: '尾声',
    title: 'Periodic Table of Intelligence',
    startSec: 101,
    endSec: 119,
    startBar: 50.5,
    bars: 9,
    phase: 3,
    accent: '#FFB830',
    subtitle: '',
  },
];

export function getTimelineState(rawT) {
  const t = clamp(Number.isFinite(rawT) ? rawT : 0, 0, TOTAL_DURATION);
  const beat = t / BEAT_SEC;
  const bar = t / BAR_SEC;
  const beatFloor = Math.floor(beat);
  const barFloor = Math.floor(bar);
  const beatInBar = beatFloor % 4;
  const beatFrac = beat - beatFloor;
  const barFrac = bar - barFloor;

  let sceneIndex = 0;
  if (t >= 101) {
    sceneIndex = 17;
  } else if (t >= 5) {
    sceneIndex = Math.min(16, 1 + Math.floor((t - 5) / 6));
  }

  const scene = SCENES[sceneIndex];
  const nextScene = sceneIndex < SCENES.length - 1 ? SCENES[sceneIndex + 1] : null;
  const duration = Math.max(0.001, scene.endSec - scene.startSec);
  const localT = clamp(t - scene.startSec, 0, duration);
  const localBar = localT / BAR_SEC;
  const localProgress = clamp(localT / duration, 0, 1);

  const beatPulse = Math.exp(-beatFrac * 5.2);

  let transitionZoom = 1.0;
  let transitionFlash = 0;
  if (sceneIndex > 0 && localT < 0.50) {
    const p = clamp(localT / 0.50, 0, 1);
    const bell = Math.sin(p * Math.PI);
    transitionZoom = 1.0 + 0.01 * bell * bell;
  }
  if (sceneIndex > 0 && localT < 0.28) {
    const p = clamp(localT / 0.28, 0, 1);
    const bell = Math.sin(p * Math.PI);
    transitionFlash = 0.25 * bell * bell;
  }

  return {
    t,
    beat,
    bar,
    beatInBar,
    beatFrac,
    barFrac,
    scene,
    sceneIndex,
    localT,
    localBar,
    localProgress,
    beatPulse,
    transitionZoom,
    transitionFlash,
    nextScene,
  };
}
