// Studio 预览用样例（真实渲染由 --props 覆盖）。
import type { EdProps } from "./types";
import { ED } from "./theme";

export const SAMPLE_ED: EdProps = {
  title: "NOIR EDITORIAL",
  accent: ED.red,
  composition: "EditorialVideo",
  shots: [
    {
      id: "s1",
      asset: "split-columns",
      image: "pic/projects/co-20261125-1/bg02-car.jpg",
      kicker: "封面 / COVER STORY",
      title: "电动\n时代",
      title2: "一家公司，改写一条产业链",
      number: "01",
      caption: "01 / 03",
      meta: ["BYD", "2026", "SHENZHEN"],
      durationSec: 4,
      theme: "dark",
    },
    {
      id: "s2",
      asset: "photo-fill",
      image: "pic/projects/co-20261125-1/bg01-hq-showcase.jpg",
      kicker: "品牌 / BRAND",
      title: "BYD",
      title2: "从电池到整车，垂直整合二十年。",
      number: "02",
      caption: "02 / 03",
      meta: ["1995—2026", "VERTICAL INTEGRATION"],
      durationSec: 4,
      theme: "light",
    },
    {
      id: "s3",
      asset: "duotone-number",
      image: "pic/projects/co-20261125-1/bg02-car.jpg",
      kicker: "数据 / NUMBERS",
      title: "一年卖出",
      number: "427",
      unit: "万辆",
      caption: "03 / 03",
      meta: ["新能源第一", "2026"],
      durationSec: 4,
      theme: "dark",
    },
  ],
  bgm: { src: "bgm/co-20261125-1_soft_loud.mp3", volume: 0.35 },
};
