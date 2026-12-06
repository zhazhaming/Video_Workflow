# -*- coding: utf-8 -*-
import warnings, pandas as pd, re, json
warnings.filterwarnings('ignore')
df = pd.read_excel(r'D:\medownload\作品列表导出 (2).xlsx')
titles = [str(t) for t in df['作品名称']]
for kw in ['绘图', '文案', 'AI视频', '视频制作', 'ai视频', '漫剧', '公司', '财报', '股价', 'A股', '金价', '纳指']:
    hits = [t.split('\n')[0][:40] for t in titles if kw.lower() in t.lower()]
    print(kw, len(hits), hits[:3])

bios = {
'A': """阿扎｜AI工具实测 × 公司大赏
28天更了36期：9家公司、16个AI工具
不堆术语，只讲怎么用、钱从哪来
合集在主页，置顶先看
关注我，少踩坑、看懂生意""",
'A2': """阿扎｜AI工具实测 × 公司大赏
9家公司财报、16个AI工具，都亲手拆过
不堆术语：怎么用、坑在哪、钱从哪来
合集在主页，置顶先看
关注我，少踩坑、看懂生意""",
'B': """阿扎｜一家公司一条视频
用财报讲清：它怎么赚钱、还能撑多久
大疆·比亚迪·腾讯·华为·阿里，已拆9家
不荐股、不吹票，只拆生意
关注我，看懂公司，也看懂自己的行业""",
'C': """阿扎｜只测能直接用的AI工具
Agent·编程·办公·做视频，已实测16个
每条讲清：干什么、怎么上手、坑在哪
不堆术语，不吹参数
关注我，把AI变成手上的工具""",
'OLD': """阿扎 | AI杂货铺🛒
搜罗有意思的AI工具、玩法、新思路✨
不搞难懂术语，只分享能直接用上的干货📦
AI视频🎬 | AI绘图🎨 | AI文案📝 | AI新动向🆕
一起轻松玩AI，提升效率、挖掘灵感💡""",
}
for k, v in bios.items():
    lines = v.split('\n')
    print(k, 'lines', len(lines), 'chars_no_nl', len(v.replace('\n','')), 'chars_with_nl', len(v), [len(x) for x in lines])
