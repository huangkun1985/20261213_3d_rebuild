from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.subset import Subsetter,Options
folder=Path(__file__).parent
f=TTFont('video/cut/SourceHanSansHC-VF.otf')
opts=Options()
opts.name_IDs=['*']
subset=Subsetter(options=opts)
subset.populate(text=''.join((folder/p).read_text('utf-8') for p in ['index.html','gallery.js','gallery.css'])+'0123456789')
subset.subset(f)
for rec in f['name'].names:
 s={1:'Noon HK',2:'Regular',4:'Noon HK',6:'NoonHK',16:'Noon HK',17:'Regular',25:'NoonHK'}.get(rec.nameID)
 if s:rec.string=s.encode(rec.getEncoding())
f.save(folder/'room.otf')
(folder/'credits.txt').write_text('午光 · 太子唐樓\n\n室內模型與插圖為 3D 設計模擬。\n材質　Poly Haven（CC0）\n字體　思源黑體香港版，展示頁使用字元子集 Noon HK。\n\n'+Path('assets/sfx/CREDITS.md').read_text('utf-8')+'\n\n'+Path('film/night/ASMR.md').read_text('utf-8').split('## 聲音來源')[-1].replace('[專案音效來源](../../assets/sfx/CREDITS.md)','上列室內音效')+'\n\n'+Path('video/cut/OFL.txt').read_text('utf-8'),encoding='utf8')
