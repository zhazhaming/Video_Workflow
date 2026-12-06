// 运镜与入场转场：包裹层组件，作用于本镜内容的 transform / 首帧动效。
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FPS } from "./timeline";
import { clamp } from "./atmosphere";
import type { RenderShot } from "./types";

// ---------- 运镜 ----------

export const CAMERA_KINDS = [
  "push",
  "pull",
  "pan_left",
  "pan_right",
  "tilt_up",
  "tilt_down",
  "diag_in",
  "diag_out",
  "dolly_zoom",
  "handheld",
  "orbit",
  "parallax",
  "punch",
  "tracking",
  "still",
] as const;

/** 8+ 种运镜在镜内进度 p（0~1）下的 transform。amp 为幅度倍率。 */
export function cameraTransform(camera: string, p: number, amp: number, frame: number) {
  // 平台安全画幅要求运镜强度不超过 1.1；渲染端兜底，避免旧 plan 把主体推出裁切区。
  const a = clamp(amp, 0.4, 1.1);
  const e = p * p * (3 - 2 * p); // smoothstep
  switch (camera) {
    case "push":
      return `scale(${1 + 0.11 * e * a})`;
    case "pull":
      return `scale(${1.11 - 0.11 * e * a})`;
    case "pan_left":
      return `scale(${1 + 0.06 * a}) translateX(${e * 34 * a}px)`;
    case "pan_right":
      return `scale(${1 + 0.06 * a}) translateX(${-e * 34 * a}px)`;
    case "tilt_up":
      return `scale(${1 + 0.06 * a}) translateY(${e * 30 * a}px)`;
    case "tilt_down":
      return `scale(${1 + 0.06 * a}) translateY(${-e * 30 * a}px)`;
    case "diag_in":
      return `scale(${1 + 0.1 * e * a}) translate(${e * 26 * a}px, ${-e * 22 * a}px)`;
    case "diag_out":
      return `scale(${1.1 - 0.1 * e * a}) translate(${-e * 22 * a}px, ${e * 20 * a}px)`;
    case "dolly_zoom":
      return `scale(${1 + 0.14 * e * a}) translateY(${e * 8 * a}px)`;
    case "handheld": {
      const w = Math.sin(frame * 0.11) * 5 + Math.sin(frame * 0.23 + 1.3) * 3;
      const h = Math.cos(frame * 0.09) * 4 + Math.sin(frame * 0.19) * 2.4;
      return `scale(${1 + 0.045 * a}) translate(${w * a}px, ${h * a}px)`;
    }
    // ---- motion-lab 新增：orbit / parallax / punch / tracking（借鉴镜头模板）----
    case "orbit": {
      // 轻微环绕：旋转 ±1.2° + 横向漂移，像镜头绕主体走半步
      const rot = Math.sin(p * Math.PI) * 1.2 * a;
      const x = Math.sin(p * Math.PI * 2) * 10 * a;
      return `scale(${1 + 0.075 * e * a}) rotate(${rot}deg) translateX(${x}px)`;
    }
    case "parallax": {
      // 纵深感：预放大留边 + 横移与纵向反相漂移
      const x = e * 26 * a + Math.sin(p * Math.PI * 2) * 5 * a;
      const y = -e * 14 * a;
      return `scale(${1.08 + 0.02 * e * a}) translate(${x}px, ${y}px)`;
    }
    case "punch": {
      // 卡 112.3 BPM（30fps 下 16 帧一拍）的冲击推近，拍内指数回落
      const beat = 16;
      const age = ((frame % beat) + beat) % beat;
      const hit = 1 + 0.065 * a * Math.pow(1 - age / beat, 2.2);
      return `scale(${hit}) translateY(${-e * 6 * a}px)`;
    }
    case "tracking": {
      // 跟拍：从右下向左上收，带微弱滚转，适合“跟在对象后面跑”
      const k = 0.5 - e;
      return `scale(${1 + 0.06 * a}) translate(${k * 42 * a}px, ${k * 24 * a}px) rotate(${k * 0.9 * a}deg)`;
    }
    default:
      return "none";
  }
}

/** 本句（行）生效的运镜名：cameraPerLine 优先，缺省用整镜 camera，再缺省按下标轮换。 */
export function cameraForLine(shot: RenderShot, lineIndex: number, sceneIndex: number): string {
  const per = shot.cameraPerLine;
  if (per && per.length > lineIndex && per[lineIndex]) return per[lineIndex];
  if (shot.camera) return shot.camera;
  const cycle = CAMERA_KINDS;
  return cycle[(sceneIndex * 3 + lineIndex * 2) % (cycle.length - 1)];
}

export const CameraWrap: React.FC<{
  camera: string;
  progress: number; // 镜内 0~1
  intensity: number;
  children: React.ReactNode;
}> = ({ camera, progress, intensity, children }) => {
  const frame = useCurrentFrame();
  const transform = cameraTransform(camera, progress, intensity, frame);
  return <AbsoluteFill style={{ transform, transformOrigin: "50% 50%" }}>{children}</AbsoluteFill>;
};

// ---------- 入场转场（前镜重叠帧内的入场动效）----------

export const TransitionIn: React.FC<{
  kind: string;
  frames: number; // 重叠帧数
  children: React.ReactNode;
}> = ({ kind, frames, children }) => {
  const frame = useCurrentFrame();
  const f = clamp(frame / Math.max(1, frames), 0, 1);
  const e = f * f * (3 - 2 * f);

  const base: React.CSSProperties = { transformOrigin: "50% 50%" };
  switch (kind) {
    case "cut":
      return <AbsoluteFill style={base}>{children}</AbsoluteFill>;
    case "dissolve":
      return <AbsoluteFill style={{ ...base, opacity: e }}>{children}</AbsoluteFill>;
    case "whip":
      return (
        <AbsoluteFill
          style={{
            ...base,
            // 强转场必须“实底覆盖”：靠位移/模糊完成，不能半透明叠在上一镜上，
            // 否则旧镜文字会和新镜一起显影（双标题、双坐标轴）。
            opacity: 1,
            transform: `translateX(${(1 - e) * 140}px)`,
            filter: `blur(${(1 - e) * 9}px)`,
          }}
        >
          {children}
        </AbsoluteFill>
      );
    case "zoom":
      return (
        <AbsoluteFill
          style={{
            ...base,
            opacity: 1,
            transform: `scale(${1 + (1 - e) * 0.22})`,
            filter: `blur(${(1 - e) * 5}px)`,
          }}
        >
          {children}
        </AbsoluteFill>
      );
    case "slide":
      return (
        <AbsoluteFill
          style={{
            ...base,
            opacity: 1,
            transform: `translateY(${(1 - e) * 130}px)`,
          }}
        >
          {children}
        </AbsoluteFill>
      );
    case "glitch": {
      const jitter = (1 - f) * 26;
      const jx = frame % 2 === 0 ? jitter : -jitter;
      return (
        <AbsoluteFill style={{ ...base, opacity: 1 }}>
          <AbsoluteFill style={{ transform: `translateX(${jx}px)`, opacity: 0.55, mixBlendMode: "screen" }}>
            {children}
          </AbsoluteFill>
          <AbsoluteFill style={{ transform: `translateX(${-jx}px)`, filter: "hue-rotate(38deg)", opacity: 0.45 }}>
            {children}
          </AbsoluteFill>
        </AbsoluteFill>
      );
    }
    case "flash": {
      // 新镜直接切入 + 首几帧白闪盖在画面上
      const flash = Math.max(0, 1 - frame / Math.max(2, frames * 0.8));
      return (
        <AbsoluteFill style={base}>
          {children}
          {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
        </AbsoluteFill>
      );
    }
    // ---- motion-lab 新增转场：借鉴 gl-transitions / remotion-transitions 模板 ----
    case "whip_pan": {
      // 甩镜：240px 位移 + 8° 斜切 + 14px 方向模糊，首帧叠一道速度光带
      const k = 1 - e;
      return (
        <AbsoluteFill
          style={{
            ...base,
            opacity: 1,
            transform: `translateX(${k * 240}px) skewX(${-k * 8}deg)`,
            filter: `blur(${k * 14}px)`,
          }}
        >
          {children}
          <AbsoluteFill
            style={{
              background: `linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,${0.55 * k}) 50%, rgba(255,255,255,0) 100%)`,
              mixBlendMode: "screen",
            }}
          />
        </AbsoluteFill>
      );
    }
    case "luma_wipe": {
      // 亮度擦除：斜向柔边遮罩从左缘 20% 扫到全显（mask 软边 16%），首帧已有内容可见
      const pos = 20 + e * 105;
      const mask = `linear-gradient(105deg, #000 ${pos - 2}%, #000 ${pos}%, transparent ${pos + 16}%, transparent 100%)`;
      return (
        <AbsoluteFill
          style={{
            ...base,
            opacity: 1,
            WebkitMaskImage: mask,
            maskImage: mask,
          }}
        >
          {children}
        </AbsoluteFill>
      );
    }
    case "mask_reveal": {
      // 圆形遮罩展开：从主体中心向外推开，圈外用暗角压住形成 iris 感
      const r = 12 + e * 82;
      return (
        <AbsoluteFill
          style={{
            ...base,
            opacity: 1,
            clipPath: `circle(${r}% at 50% 43%)`,
            transform: `scale(${1.02 - 0.02 * e})`,
          }}
        >
          {children}
          <AbsoluteFill
            style={{
              background: `radial-gradient(circle at 50% 43%, transparent ${r}%, rgba(18,26,32,0.16) ${r + 1}%)`,
            }}
          />
        </AbsoluteFill>
      );
    }
    case "flip_3d": {
      // 3D 翻页：perspective 1600，绕 Y 轴 88°→0°，落定前压一层暗角
      const k = 1 - e;
      return (
        <AbsoluteFill style={{ ...base, opacity: 1, perspective: "1600px" }}>
          <AbsoluteFill
            style={{
              transform: `rotateY(${k * 88}deg) translateZ(${k * 70}px)`,
              transformOrigin: "0% 50%",
              backfaceVisibility: "hidden",
              filter: `brightness(${1 - k * 0.25})`,
            }}
          >
            {children}
          </AbsoluteFill>
        </AbsoluteFill>
      );
    }
    case "zoom_blur": {
      // 光学变焦模糊：1.45→1 缩放 + 18px→0 模糊，首帧高光溢出
      const k = 1 - e;
      return (
        <AbsoluteFill
          style={{
            ...base,
            opacity: 1,
            transform: `scale(${1 + k * 0.45})`,
            filter: `blur(${k * 18}px) brightness(${1 + k * 0.25})`,
          }}
        >
          {children}
        </AbsoluteFill>
      );
    }
    case "glitch_split": {
      // RGB 三通道错位 + 扫描线 + 横向切片抖动
      const k = 1 - f;
      const j = Math.round(k * 22);
      const sliceY = `${((frame * 37) % 70) + 15}%`;
      return (
        <AbsoluteFill style={{ ...base, opacity: 1 }}>
          <AbsoluteFill style={{ transform: `translateX(${j}px)` }}>{children}</AbsoluteFill>
          <AbsoluteFill
            style={{
              transform: `translateX(${-j}px)`,
              mixBlendMode: "screen",
              opacity: 0.5,
              filter: "hue-rotate(120deg)",
            }}
          >
            {children}
          </AbsoluteFill>
          <AbsoluteFill
            style={{
              transform: `translateX(${j * 0.5}px)`,
              mixBlendMode: "multiply",
              opacity: 0.35,
              filter: "hue-rotate(-90deg)",
            }}
          >
            {children}
          </AbsoluteFill>
          <AbsoluteFill
            style={{
              background: `repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 1px, transparent 1px, transparent 5px)`,
              opacity: k * 0.85,
            }}
          />
          <AbsoluteFill
            style={{
              top: sliceY,
              height: 26,
              background: "rgba(255,255,255,0.16)",
              mixBlendMode: "overlay",
              opacity: k,
            }}
          />
        </AbsoluteFill>
      );
    }
    case "blur_slide": {
      // 纵向模糊推移：140px 上移 + 16px 模糊，适合章节切换
      const k = 1 - e;
      return (
        <AbsoluteFill
          style={{
            ...base,
            opacity: 1,
            transform: `translateY(${k * 140}px)`,
            filter: `blur(${k * 16}px)`,
          }}
        >
          {children}
        </AbsoluteFill>
      );
    }
    case "light_leak": {
      // 漏光转场：暖色径向光从右上扫入 + 斜向高光带，首帧最亮
      const k = 1 - e;
      return (
        <AbsoluteFill style={{ ...base, opacity: 1 }}>
          {children}
          <AbsoluteFill
            style={{
              background: `radial-gradient(120% 80% at 110% 0%, rgba(255,176,72,${0.85 * k}) 0%, rgba(255,96,32,${0.42 * k}) 38%, transparent 74%)`,
              mixBlendMode: "screen",
            }}
          />
          <AbsoluteFill
            style={{
              background: `linear-gradient(115deg, transparent 24%, rgba(255,214,150,${0.75 * k}) 50%, transparent 76%)`,
              mixBlendMode: "screen",
            }}
          />
        </AbsoluteFill>
      );
    }
    default:
      return <AbsoluteFill style={{ ...base, opacity: e }}>{children}</AbsoluteFill>;
  }
};

// 镜头渐入（首镜从片头下浮现用）
export const fadeIn = (frame: number, frames: number) =>
  clamp(frame / Math.max(1, frames), 0, 1);

export const frameToSec = (f: number) => f / FPS;
