// ocr-review-2026 · 本项目全部 gen 场景集中注册，registry.ts 只做一次展开。
import type { GenSceneComponent } from "../types";
import Scene01 from "./Scene01";
import Scene02 from "./Scene02";
import Scene03 from "./Scene03";
import Scene04 from "./Scene04";
import Scene05 from "./Scene05";
import Scene06 from "./Scene06";
import Scene07 from "./Scene07";
import Scene08 from "./Scene08";
import Scene09 from "./Scene09";
import Scene10 from "./Scene10";
import Scene11 from "./Scene11";
import Scene12 from "./Scene12";

export const OCR_REVIEW_SCENES: Record<string, GenSceneComponent> = {
  "gen:ocr-review-2026:01": Scene01,
  "gen:ocr-review-2026:02": Scene02,
  "gen:ocr-review-2026:03": Scene03,
  "gen:ocr-review-2026:04": Scene04,
  "gen:ocr-review-2026:05": Scene05,
  "gen:ocr-review-2026:06": Scene06,
  "gen:ocr-review-2026:07": Scene07,
  "gen:ocr-review-2026:08": Scene08,
  "gen:ocr-review-2026:09": Scene09,
  "gen:ocr-review-2026:10": Scene10,
  "gen:ocr-review-2026:11": Scene11,
  "gen:ocr-review-2026:12": Scene12,
};
