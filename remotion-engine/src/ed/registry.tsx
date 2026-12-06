// 素材注册表：每个镜头通过 `asset` 字段选一个组件。
import React from "react";
import type { EdAssetProps } from "./types";
import { SplitColumns } from "./assets/split-columns";
import { DuotoneNumber } from "./assets/duotone-number";
import { PhotoFill } from "./assets/photo-fill";
import { LiquidMetal } from "./assets/liquid-metal";
import { PaparazziFlash } from "./assets/paparazzi-flash";
import { IrisShutter } from "./assets/iris-shutter";
import { GlassPanel } from "./assets/glass-panel";
import { CardFlock } from "./assets/card-flock";
import { HalftoneCollage } from "./assets/halftone-collage";
import { IndexList } from "./assets/index-list";
import { ContactSheet } from "./assets/contact-sheet";
import { MarqueeSlit } from "./assets/marquee-slit";

export type EdAssetMeta = {
  id: string;
  name: string;
  cn: string;
  summary: string;
  bestFor: string;
  theme: "dark" | "light" | "red";
};

export const ED_ASSETS: Record<string, React.FC<EdAssetProps>> = {
  "split-columns": SplitColumns,
  "duotone-number": DuotoneNumber,
  "photo-fill": PhotoFill,
  "liquid-metal": LiquidMetal,
  "paparazzi-flash": PaparazziFlash,
  "iris-shutter": IrisShutter,
  "glass-panel": GlassPanel,
  "card-flock": CardFlock,
  "halftone-collage": HalftoneCollage,
  "index-list": IndexList,
  "contact-sheet": ContactSheet,
  "marquee-slit": MarqueeSlit,
};

export const ED_ASSET_META: EdAssetMeta[] = [
  { id: "split-columns", name: "Split Columns", cn: "四分栏错峰揭示", summary: "全幅照片切 4 条竖幅错峰上升，标题逐行出遮罩。", bestFor: "开场 / 封面 / 人像", theme: "dark" },
  { id: "duotone-number", name: "Duotone Number", cn: "红黑双色调 + 超大数字", summary: "红黑双调照片 + 420px 衬线数字，细线收版面。", bestFor: "数据镜 / 结论镜", theme: "dark" },
  { id: "photo-fill", name: "Photo Fill Type", cn: "照片填字", summary: "照片填进巨型衬线标题，字内图像缓慢横移。", bestFor: "品牌名 / 章节页", theme: "light" },
  { id: "glass-panel", name: "Glass Panel", cn: "毛玻璃悬浮卡", summary: "黑白照缓推 + 毛玻璃卡落位 + 斜向高光。", bestFor: "数据卡 / 卖点", theme: "dark" },
  { id: "card-flock", name: "Card Flock", cn: "卡片群飞入", summary: "6 张照片卡错峰飞入叠成扇形 + 红色装订线。", bestFor: "合集 / 多图 / 回顾", theme: "dark" },
  { id: "index-list", name: "Index List", cn: "目录 / 索引页", summary: "序号 + 衬线条目 + 右对齐数值，压底 outline INDEX。", bestFor: "目录 / 排行榜", theme: "light" },
  { id: "halftone-collage", name: "Halftone Collage", cn: "半调网点拼贴", summary: "半调网点 + 红色套色错位 + 撕纸条 + 贴纸标题。", bestFor: "回顾 / 观点", theme: "light" },
  { id: "marquee-slit", name: "Marquee Slit", cn: "横向跑马灯 + 横缝", summary: "照片只在横缝显色，上下反向跑马灯减速。", bestFor: "口号 / 转场", theme: "dark" },
  { id: "paparazzi-flash", name: "Paparazzi Flash", cn: "三次闪光曝光", summary: "三次闪光三次换裁切，第三闪后标题盖章。", bestFor: "爆点 / 反转", theme: "dark" },
  { id: "iris-shutter", name: "Iris Shutter", cn: "快门叶片开启", summary: "8 条快门叶片错开露出照片 + 光圈环扩散。", bestFor: "章节开场 / 机械", theme: "dark" },
  { id: "liquid-metal", name: "Liquid Metal", cn: "铬银液态金属 + 拱窗", summary: "铬银/红金属色团漂移 + 拱窗照片 + 镜面字。", bestFor: "品牌 / 封面", theme: "dark" },
  { id: "contact-sheet", name: "Contact Sheet", cn: "接触印相 / 6 格选片", summary: "3×2 印相六种裁切，选中格红框。", bestFor: "选片 / 纪实", theme: "light" },
];
