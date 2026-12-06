import warnings, pandas as pd
warnings.filterwarnings('ignore')
p = r'D:\medownload\作品列表导出 (2).xlsx'
df = pd.read_excel(p)
def num(x):
    try:
        return float(x)
    except Exception:
        return float('nan')
for i, r in df.iterrows():
    print(f'--- {i} | {r["发布时间"]} | {r["体裁"]} | play={num(r["播放量"]):.0f} | 完播={num(r["完播率"]):.4f} | 5s={num(r["5s完播率"]):.4f} | 2s跳={num(r["2s跳出率"]):.4f} | avg={num(r["平均播放时长"]):.2f} | 赞={num(r["点赞量"]):.0f} 藏={num(r["收藏量"]):.0f} 评={num(r["评论量"]):.0f} 分享={num(r["分享量"]):.0f} | 主页={num(r["主页访问量"]):.0f} 粉={num(r["粉丝增量"]):.0f}')
    print(str(r['作品名称']).replace('\n', ' / '))
