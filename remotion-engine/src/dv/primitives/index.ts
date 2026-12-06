// 动效原语库入口。
// 设计约定（三条，所有原语共用）：
//   1. 全部由 p（0~1 进度）驱动，不读 useCurrentFrame —— 这样既能被 DataVideo 的时间轴调用，
//      也能被 gen 场景以 GenSceneProps.p 调用，还是纯函数、可做单帧对比。
//   2. 全部确定性：禁止 Math.random / Date / 网络（渲染红线）。
//   3. 缓动一律走 dv/ease.ts，不直接写 CSS transition。
//
// 用法（场景里）：
//   <CountUp p={p} to={60875} suffix=" 星" size={150} />
//   <PathGrow p={p} points={[[80,600],[420,600],[420,980]]} width={1080} height={1920} />

export { CountUp } from "./CountUp";
export { PathGrow } from "./PathGrow";
export { MaskReveal } from "./MaskReveal";
export { WordCascade } from "./WordCascade";
export { LayerParallax } from "./LayerParallax";
export type { ParallaxLayer } from "./LayerParallax";
export { SoftDepth } from "./SoftDepth";
export { FONT, MONO, SERIF, clamp01, groupThousands, imgSrc } from "./_shared";
