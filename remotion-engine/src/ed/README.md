# Editorial Motion Library（杂志编辑风素材库）

正式素材库代码。12 个逐镜可选的动效组件，统一在 `EditorialVideo` 合成里通过 `shots[].asset` 选取。

- 合成：`EditorialVideo.tsx`（1080×1920@30fps，按 `durationSec` 顺序播放）
- 注册表：`registry.tsx`（`ED_ASSETS` id → 组件；`ED_ASSET_META` 元数据）
- 机读目录：`catalog.json`（构建工具 `backend/tools/build_editorial_props.py` 读它）
- 视觉 token：`theme.ts`（`ED` 色板/字体/缓动）
- 共用画面件：`helpers.tsx`（Stage/EdImage/MaskLines/Hairline/CropMarks/Rule/PageNo）
- 素材：`assets/<id>.tsx`

## 新增一个素材

1. 在 `assets/<id>.tsx` 写 `export const Xxx: React.FC<EdAssetProps>`；
   用 `shotProgress(frame,start,duration)` 算 `p`，用 `theme.ts` 的 token 与 `helpers.tsx` 的组件。
2. 在 `registry.tsx` 的 `ED_ASSETS` 与 `ED_ASSET_META` 加一行。
3. 在 `catalog.json` 加一条（id/name/cn/summary/bestFor/theme/component/preview/props）。
4. 生成预览 props：`python -X utf8 motion-lab/advanced/build.py`，渲染 4s 预览；
5. `cd remotion-engine && npx tsc --noEmit` 必须 0 错误。

## 契约

- `EdAssetProps = { shot, frame, start, duration, theme, accent }`；`frame` 是全片绝对帧。
- 每镜只做一个主手法；IN 0–0.35p、HOLD 0.35–0.8p 真静止、OUT 0.8–1p。
- 不用 `Math.random`（确定性渲染）；不引外部字体/依赖；文字留在安全区 x 72–1008 / y 120–1800。
- 组件只负责**单镜**，不负责镜头间转场。

## 文档

- 选型/使用/产物 schema：`.agents/skills/video-style/references/editorial-motion-library.md`
- 预览画廊：`motion-lab/advanced/index.html`
- 调研与配方：`motion-lab/advanced/research.md`
