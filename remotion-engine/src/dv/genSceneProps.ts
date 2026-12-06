import type { GenSceneLine, GenSceneMark, GenSceneProps } from "../gen/types";
import type { RenderShot } from "./types";

export type GenSceneLayout = NonNullable<GenSceneProps["layout"]>;

/** DataVideo 与 4:3 宿主共用的 gen 场景 props，保证台词/安全区合同不漂移。 */
export function buildGenSceneProps(args: {
  shot: RenderShot;
  p: number;
  accent: string;
  seed: number;
  speed?: number;
  marks: GenSceneMark[];
  lines: GenSceneLine[];
  layout: GenSceneLayout;
}): GenSceneProps {
  const palette = args.shot.scene?.palette ?? args.shot.colors;
  return {
    p: Math.min(1, Math.max(0, args.p)),
    c1: palette[0] ?? "#141b3a",
    c2: palette[1] ?? "#2a3a6a",
    accent: args.shot.scene?.accent ?? args.accent,
    speed: Math.min(2, Math.max(0.5, args.speed ?? args.shot.scene?.speed ?? 1)),
    seed: args.seed,
    marks: args.marks,
    lines: args.lines,
    layout: args.layout,
  };
}
