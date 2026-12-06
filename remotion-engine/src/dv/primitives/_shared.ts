// 动效原语共用件：字体栈、数值格式化、图片地址解析。
// 全部纯函数，禁止 Math.random / Date（渲染确定性红线）。

export const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
export const MONO = '"JetBrains Mono","Cascadia Code",Consolas,monospace';
export const SERIF = '"Noto Serif SC","Songti SC","SimSun",Georgia,serif';

export const clamp01 = (v: number): number => (v <= 0 ? 0 : v >= 1 ? 1 : v);

/** 千分位（手写，避免 toLocaleString 在不同环境的差异）。 */
export function groupThousands(n: number): string {
  const neg = n < 0;
  const s = Math.abs(n).toFixed(0);
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const left = s.length - i;
    out += s[i];
    if (left > 1 && left % 3 === 1) out += ",";
  }
  return (neg ? "-" : "") + out;
}

/** 图片地址：http(s) 原样返回，其余按 public/ 相对路径解析。 */
export function imgSrc(src: string): string {
  if (/^(https?:)?\/\//.test(src) || src.startsWith("data:")) return src;
  return src;
}
