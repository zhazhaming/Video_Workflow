import warnings, pandas as pd, numpy as np, re
warnings.filterwarnings('ignore')
p = r'D:\medownload\作品列表导出 (2).xlsx'
df = pd.read_excel(p)
cols = ['播放量','完播率','5s完播率','2s跳出率','平均播放时长','点赞量','分享量','评论量','收藏量','主页访问量','粉丝增量']
for c in cols:
    df[c] = pd.to_numeric(df[c], errors='coerce')

recent = df[df['发布时间'] >= '2026-01-01'].copy()
print('recent count', len(recent), 'span', recent['发布时间'].min(), recent['发布时间'].max())
print('total plays', recent['播放量'].sum(), 'median', recent['播放量'].median())
print('plays quantiles', recent['播放量'].quantile([0,.25,.5,.75,.9,1]).to_dict())
print('total followers gained', recent['粉丝增量'].sum(), 'total likes', recent['点赞量'].sum(), 'saves', recent['收藏量'].sum())
print('avg completion %.4f  avg 5s %.4f  avg 2s jump %.4f' % (recent['完播率'].mean(), recent['5s完播率'].mean(), recent['2s跳出率'].mean()))
print('homepage visits total', recent['主页访问量'].sum(), 'per 1k plays %.2f' % (recent['主页访问量'].sum()/recent['播放量'].sum()*1000))
print('followers per 1k plays %.2f' % (recent['粉丝增量'].sum()/recent['播放量'].sum()*1000))
print('save rate %.4f  like rate %.4f  comment rate %.5f' % (recent['收藏量'].sum()/recent['播放量'].sum(), recent['点赞量'].sum()/recent['播放量'].sum(), recent['评论量'].sum()/recent['播放量'].sum()))

pillars = {
 'AI工具/开源': [2,4,5,7,8,9,10,14,16,19,21,22,28,29,30,32],
 '公司/商业拆解': [0,1,3,6,11,15,20,23,27],
 '市场/宏观': [12,13,17,18,24,25,31,33],
 '泛科普': [26,34,35],
}
for name, idxs in pillars.items():
    d = df.loc[idxs]
    print(f'{name}: n={len(d)} plays_total={d["播放量"].sum():.0f} median={d["播放量"].median():.0f} '
          f'compl={d["完播率"].mean():.3f} 5s={d["5s完播率"].mean():.3f} 2sjump={d["2s跳出率"].mean():.3f} '
          f'saves={d["收藏量"].sum():.0f} save/1k={d["收藏量"].sum()/d["播放量"].sum()*1000:.1f} '
          f'comments={d["评论量"].sum():.0f} home={d["主页访问量"].sum():.0f} fans={d["粉丝增量"].sum():.0f}')

# hashtag frequency
tags = {}
for t in recent['作品名称']:
    for m in re.findall(r'#([^\s#]+)', str(t)):
        tags[m.strip()] = tags.get(m.strip(), 0) + 1
print('tags', sorted(tags.items(), key=lambda x: -x[1])[:25])

# top/bottom by plays
print('\nTOP5 plays')
for i,r in recent.nlargest(5,'播放量').iterrows():
    print(int(r['播放量']), f"compl={r['完播率']:.3f}", f"5s={r['5s完播率']:.3f}", f"save={r['收藏量']:.0f}", f"home={r['主页访问量']:.0f}", str(r['作品名称']).split('\n')[0][:60])
print('\nTOP5 completion (plays>500)')
for i,r in recent[recent['播放量']>500].nlargest(5,'完播率').iterrows():
    print(f"compl={r['完播率']:.3f}", int(r['播放量']), f"cmt={r['评论量']:.0f}", f"home={r['主页访问量']:.0f}", str(r['作品名称']).split('\n')[0][:60])
print('\nTOP5 saves')
for i,r in recent.nlargest(5,'收藏量').iterrows():
    print(int(r['收藏量']), int(r['播放量']), f"save/1k={r['收藏量']/r['播放量']*1000:.0f}", str(r['作品名称']).split('\n')[0][:60])
print('\nBOTTOM5 plays')
for i,r in recent.nsmallest(5,'播放量').iterrows():
    print(int(r['播放量']), f"5s={r['5s完播率']:.3f}", f"2sj={r['2s跳出率']:.3f}", str(r['作品名称']).split('\n')[0][:60])

# bio length
bio = """阿扎 | AI杂货铺🛒
搜罗有意思的AI工具、玩法、新思路✨
不搞难懂术语，只分享能直接用上的干货📦
AI视频🎬 | AI绘图🎨 | AI文案📝 | AI新动向🆕
一起轻松玩AI，提升效率、挖掘灵感💡"""
print('\nbio chars with newlines', len(bio), 'without', len(bio.replace('\n','')))
